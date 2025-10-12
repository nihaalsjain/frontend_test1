// Utility functions for enhancing chat messages with diagnostic formatting

export interface EnhancedMessage {
  id: string;
  content: string;
  isUser: boolean;
  sourceType?: 'rag' | 'web_search' | 'smalltalk' | 'error';
  timestamp: number;
  formattedContent?: string;
}

export function formatDiagnosticMessage(content: string): string {
  // Check if this is a diagnostic message that needs formatting
  if (!content.includes('Based on the following information:') && !content.includes('Category:')) {
    return content;
  }

  const lines = content.split('\n');
  const formattedLines: string[] = [];

  for (const line of lines) {
    const trimmedLine = line.trim();

    if (trimmedLine.startsWith('Category:')) {
      formattedLines.push(`🏷️ ${trimmedLine}`);
    } else if (trimmedLine.startsWith('Potential Causes:')) {
      formattedLines.push(`\n🔍 ${trimmedLine}`);
    } else if (trimmedLine.startsWith('Diagnostic Steps:')) {
      formattedLines.push(`\n🔧 ${trimmedLine}`);
    } else if (trimmedLine.startsWith('Possible Solutions:')) {
      formattedLines.push(`\n✅ ${trimmedLine}`);
    } else if (trimmedLine.startsWith('🕸️ Web Sources:')) {
      formattedLines.push(`\n${trimmedLine}`);
    } else if (trimmedLine.startsWith('📺 YouTube Diagnostic Videos:')) {
      formattedLines.push(`\n${trimmedLine}`);
    } else if (trimmedLine.startsWith('- ')) {
      formattedLines.push(`  • ${trimmedLine.substring(2)}`);
    } else if (trimmedLine.includes('http')) {
      formattedLines.push(`  🔗 ${trimmedLine}`);
    } else if (trimmedLine) {
      formattedLines.push(trimmedLine);
    } else {
      formattedLines.push('');
    }
  }

  return formattedLines.join('\n');
}

export function processEnhancedMessage(message: EnhancedMessage): EnhancedMessage {
  return {
    ...message,
    formattedContent: formatDiagnosticMessage(message.content),
  };
}

export async function sendEnhancedChatMessage(
  message: string,
  language: string = 'en'
): Promise<{ chatResponse: string; voiceResponse: string; sourceType: string }> {
  const response = await fetch('/api/chat-response', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      message,
      language,
      threadId: 'default',
    }),
  });

  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }

  return await response.json();
}

// CSS classes for styling diagnostic messages
export const diagnosticMessageStyles = {
  container: 'diagnostic-message bg-blue-50 border border-blue-200 rounded-lg p-4',
  category: 'font-semibold text-blue-600 text-lg mb-2',
  sectionHeader: 'font-semibold text-green-600 mt-4 mb-2',
  bulletPoint: 'ml-4 mb-1 text-sm',
  webSources: 'font-semibold text-purple-600 mt-4 mb-2',
  youtubeVideos: 'font-semibold text-red-600 mt-4 mb-2',
  link: 'text-blue-500 hover:text-blue-700 underline text-sm ml-4 mb-1',
  sourceInfo: 'text-sm text-gray-600 font-mono mb-2',
};
