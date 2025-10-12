'use client';

import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  type AgentState,
  type ReceivedChatMessage,
  useRoomContext,
  useVoiceAssistant,
} from '@livekit/components-react';
import { toastAlert } from '@/components/alert-toast';
import { AgentControlBar } from '@/components/livekit/agent-control-bar/agent-control-bar';
import { ChatEntry } from '@/components/livekit/chat/chat-entry';
import { ChatMessageView } from '@/components/livekit/chat/chat-message-view';
import { MediaTiles } from '@/components/livekit/media-tiles';
import WaitMusic from '@/components/wait-music';
import useChatAndTranscription from '@/hooks/useChatAndTranscription';
import { useDebugMode } from '@/hooks/useDebug';
import type { AppConfig } from '@/lib/types';
import { cn } from '@/lib/utils';
import { formatDiagnosticMessage } from '@/lib/enhanced-chat-utils';

function isAgentAvailable(agentState: AgentState) {
  return agentState == 'listening' || agentState == 'thinking' || agentState == 'speaking';
}

export interface SessionViewProps {
  appConfig: AppConfig;
  disabled: boolean;
  sessionStarted: boolean;
  /** UI language for labels/subtitles/etc. */
  language: 'en' | 'kn' | 'hi';
}

/** Full props including native <main> attributes */
export type SessionViewComponentProps = React.ComponentProps<'main'> & SessionViewProps;

export const SessionView = React.forwardRef<HTMLElement, SessionViewComponentProps>(
  ({ appConfig, disabled, sessionStarted, language, ...mainProps }, ref) => {
    const { state: agentState } = useVoiceAssistant();
    const [chatOpen, setChatOpen] = useState(false);
    const [detailedMessages, setDetailedMessages] = useState<
      Array<{
        id: string;
        content: string;
        sourceType: string;
        timestamp: number;
      }>
    >([]);
    const { messages, send } = useChatAndTranscription();
    const room = useRoomContext();

    useDebugMode({
      // FIX: NODE_ENV (not NODE_END)
      enabled: process.env.NODE_ENV !== 'production',
    });

    async function handleSendMessage(message: string) {
      // Send through LiveKit chat - the agent will process this and return both
      // a voice response (concise) and a detailed chat response through data channel
      await send(message);
    }

    // Listen for detailed chat responses from agent data messages
    useEffect(() => {
      if (!room) return;

      const handleDataReceived = (data: Uint8Array, participant?: any) => {
        try {
          const text = new TextDecoder().decode(data);
          const parsedData = JSON.parse(text);
          
          if (parsedData.type === 'detailed_chat_response') {
            const detailedMessage = {
              id: `detailed-${parsedData.timestamp}`,
              content: parsedData.content,
              sourceType: parsedData.source_type || 'default',
              timestamp: parsedData.timestamp,
            };
            setDetailedMessages(prev => [...prev, detailedMessage]);
          }
        } catch (error) {
          console.error('Error parsing data message:', error);
        }
      };

      room.on('dataReceived', handleDataReceived);

      return () => {
        room.off('dataReceived', handleDataReceived);
      };
    }, [room]);

    useEffect(() => {
      if (sessionStarted) {
        const timeout = setTimeout(() => {
          if (!isAgentAvailable(agentState)) {
            const reason =
              agentState === 'connecting'
                ? 'Agent did not join the room. '
                : 'Agent connected but did not complete initializing. ';

            toastAlert({
              title: 'Session ended',
              description: (
                <p className="w-full">
                  {reason}
                  <a
                    target="_blank"
                    rel="noopener noreferrer"
                    href="https://docs.livekit.io/agents/start/voice-ai/"
                    className="whitespace-nowrap underline"
                  >
                    See quickstart guide
                  </a>
                  .
                </p>
              ),
            });
            room.disconnect();
          }
        }, 10_000);

        return () => clearTimeout(timeout);
      }
    }, [agentState, sessionStarted, room]);

    const { supportsChatInput, supportsVideoInput, supportsScreenShare } = appConfig;
    const capabilities = { supportsChatInput, supportsVideoInput, supportsScreenShare };

    // ---- Wait-music state mapping ----
    const isThinking = agentState === 'thinking';
    const isSpeaking = agentState === 'speaking';
    const playWaitMusic = sessionStarted && isThinking;

    return (
      <main
        ref={ref}
        // you can consume `language` here for localized strings if needed
        {...mainProps}
        inert={disabled}
        className={cn(!chatOpen && 'max-h-svh overflow-hidden', mainProps.className)}
      >
        {/* Background “waiting” music; loop file in /public/audio/waiting-loop.mp3 */}
        <WaitMusic
          play={playWaitMusic}
          isSpeaking={isSpeaking}
          duck
          src="/audio/waiting-loop.mp3"
          volume={0.22}
        />

        <ChatMessageView
          className={cn(
            'mx-auto min-h-svh w-full max-w-2xl px-3 pt-32 pb-40 transition-[opacity,translate] duration-300 ease-out md:px-0 md:pt-36 md:pb-48',
            chatOpen ? 'translate-y-0 opacity-100 delay-200' : 'translate-y-20 opacity-0'
          )}
        >
          <div className="space-y-3 whitespace-pre-wrap">
            <AnimatePresence>
              {/* Regular chat messages */}
              {messages.map((message: ReceivedChatMessage) => {
                // Check if this is an agent message with detailed content
                const isAgentMessage = message.from?.identity?.includes('agent') || 
                                     message.from?.name?.includes('agent') ||
                                     !message.from; // System messages are typically from agent
                
                // For regular agent messages, use default ChatEntry (these are usually voice transcriptions)
                return (
                  <motion.div
                    key={message.id}
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 1, height: 'auto', translateY: 0.001 }}
                    transition={{ duration: 0.5, ease: 'easeOut' }}
                  >
                    <ChatEntry hideName entry={message} />
                  </motion.div>
                );
              })}
              
              {/* Detailed chat responses from data messages */}
              {detailedMessages.map((detailMessage) => {
                const formattedContent = formatDiagnosticMessage(detailMessage.content);
                
                return (
                  <motion.div
                    key={detailMessage.id}
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 1, height: 'auto', translateY: 0.001 }}
                    transition={{ duration: 0.5, ease: 'easeOut' }}
                  >
                    <div className="rounded-lg bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 p-4 border border-blue-200 dark:border-blue-700">
                      <div className="text-xs text-blue-600 dark:text-blue-400 mb-2 font-medium">
                        📋 Detailed Analysis ({detailMessage.sourceType})
                      </div>
                      <div 
                        className="prose prose-sm max-w-none dark:prose-invert"
                        dangerouslySetInnerHTML={{ __html: formattedContent }}
                      />
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        </ChatMessageView>

        <div className="bg-background fixed top-0 right-0 left-0 h-32 md:h-36">
          {/* skrim */}
          <div className="from-background absolute bottom-0 left-0 h-12 w-full translate-y-full bg-gradient-to-b to-transparent" />
        </div>

        <MediaTiles chatOpen={chatOpen} />

        <div className="bg-background fixed right-0 bottom-0 left-0 z-50 px-3 pt-2 pb-3 md:px-12 md:pb-12">
          <motion.div
            key="control-bar"
            initial={{ opacity: 0, translateY: '100%' }}
            animate={{
              opacity: sessionStarted ? 1 : 0,
              translateY: sessionStarted ? '0%' : '100%',
            }}
            transition={{ duration: 0.3, delay: sessionStarted ? 0.5 : 0, ease: 'easeOut' }}
          >
            <div className="relative z-10 mx-auto w-full max-w-2xl">
              {appConfig.isPreConnectBufferEnabled && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{
                    opacity: sessionStarted && messages.length === 0 ? 1 : 0,
                    transition: {
                      ease: 'easeIn',
                      delay: messages.length > 0 ? 0 : 0.8,
                      duration: messages.length > 0 ? 0.2 : 0.5,
                    },
                  }}
                  aria-hidden={messages.length > 0}
                  className={cn(
                    'absolute inset-x-0 -top-12 text-center',
                    sessionStarted && messages.length === 0 && 'pointer-events-none'
                  )}
                >
                  <p className="animate-text-shimmer inline-block !bg-clip-text text-sm font-semibold text-transparent">
                    {/* you can localize this using `language` */}
                    Agent is listening, ask it a question
                  </p>
                </motion.div>
              )}

              <AgentControlBar
                capabilities={capabilities}
                onChatOpenChange={setChatOpen}
                onSendMessage={handleSendMessage}
              />
            </div>
            {/* skrim */}
            <div className="from-background border-background absolute top-0 left-0 h-12 w-full -translate-y-full bg-gradient-to-t to-transparent" />
          </motion.div>
        </div>
      </main>
    );
  }
);
SessionView.displayName = 'SessionView';
