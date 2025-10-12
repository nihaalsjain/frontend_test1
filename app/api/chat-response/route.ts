import { NextResponse } from 'next/server';
import { AccessToken } from 'livekit-server-sdk';

export const revalidate = 0;

export type ChatResponseData = {
  chatResponse: string;
  voiceResponse: string;
  sourceType: string;
};

export async function POST(req: Request) {
  try {
    const { message, language, threadId } = await req.json();

    if (!message) {
      return new NextResponse('Message is required', { status: 400 });
    }

    // For now, return a mock response that indicates LiveKit-only mode
    // The actual detailed chat responses will be handled through LiveKit's chat functionality
    // and stored in the agent's last_full_response property
    
    const mockResponse: ChatResponseData = {
      chatResponse: `**Enhanced Chat Response for:** "${message}"\n\n*This is a placeholder. The actual detailed response will be available through LiveKit's real-time communication once the agent processes your voice message.*\n\n**Language:** ${language || 'en'}\n**Thread ID:** ${threadId || 'default'}\n\n---\n\n*Note: For the full diagnostic experience, please use the voice interface. The agent will provide concise voice responses while detailed information is displayed here.*`,
      voiceResponse: `Processing your message: ${message}`,
      sourceType: 'livekit_placeholder'
    };

    return NextResponse.json(mockResponse, {
      headers: { 'Cache-Control': 'no-store' },
    });

  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : 'Unknown error';
    console.error('Chat response API error:', message);
    return new NextResponse(message, { status: 500 });
  }
}
