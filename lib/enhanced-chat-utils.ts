// Utility functions for enhancing chat messages with diagnostic formatting

export interface EnhancedMessage {
  id: string;
  content: string;
  isUser: boolean;
  sourceType?: 'rag' | 'web_search' | 'smalltalk' | 'error' | 'no_info' | 'rag_fallback';
  timestamp: number;
  formattedContent?: string;
}

export function formatDiagnosticMessage(content: string, sourceType?: string): string {
  // Enhanced formatting based on response type
  if (!content) return content;

  let formatted = content;

  // Handle markdown-style formatting for better display
  formatted = formatted
    // Convert **text** to bold
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    // Convert bullet points to proper list items
    .replace(/^• (.+)$/gm, '<li>$1</li>')
    .replace(/^- (.+)$/gm, '<li>$1</li>')
    // Convert numbered lists
    .replace(/^(\d+)\. (.+)$/gm, '<ol><li>$2</li></ol>')
    // Convert headers
    .replace(/^## (.+)$/gm, '<h2 class="text-lg font-semibold text-blue-600 mt-4 mb-2">$1</h2>')
    .replace(/^### (.+)$/gm, '<h3 class="text-md font-semibold text-green-600 mt-3 mb-2">$1</h3>');

  // Add source-specific styling
  switch (sourceType) {
    case 'rag':
      formatted = `<div class="bg-blue-50 border-l-4 border-blue-400 p-3 mb-3">
        <div class="flex items-center mb-2">
          <span class="text-blue-600 font-semibold">📚 Knowledge Base Response</span>
        </div>
        ${formatted}
      </div>`;
      break;
    
    case 'web_search':
      formatted = `<div class="bg-green-50 border-l-4 border-green-400 p-3 mb-3">
        <div class="flex items-center mb-2">
          <span class="text-green-600 font-semibold">🌐 Web Search Results</span>
        </div>
        ${formatted}
      </div>`;
      break;
    
    case 'smalltalk':
      formatted = `<div class="bg-gray-50 border-l-4 border-gray-400 p-3 mb-3">
        <div class="flex items-center mb-2">
          <span class="text-gray-600 font-semibold">� General Response</span>
        </div>
        ${formatted}
      </div>`;
      break;
    
    case 'error':
      formatted = `<div class="bg-red-50 border-l-4 border-red-400 p-3 mb-3">
        <div class="flex items-center mb-2">
          <span class="text-red-600 font-semibold">⚠️ Error</span>
        </div>
        ${formatted}
      </div>`;
      break;
    
    default:
      formatted = `<div class="bg-white border border-gray-200 rounded p-3 mb-3">
        ${formatted}
      </div>`;
  }

  // Process links to make them clickable
  formatted = formatted.replace(
    /\[(.*?)\]\((https?:\/\/[^\s\)]+)\)/g,
    '<a href="$2" target="_blank" rel="noopener noreferrer" class="text-blue-500 hover:text-blue-700 underline">$1 ↗</a>'
  );

  // Process plain URLs
  formatted = formatted.replace(
    /(https?:\/\/[^\s<>]+)/g,
    '<a href="$1" target="_blank" rel="noopener noreferrer" class="text-blue-500 hover:text-blue-700 underline">$1 ↗</a>'
  );

  return formatted;
}

export function processEnhancedMessage(message: EnhancedMessage): EnhancedMessage {
  return {
    ...message,
    formattedContent: formatDiagnosticMessage(message.content, message.sourceType),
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
    const errorText = await response.text();
    throw new Error(`HTTP error! status: ${response.status}, message: ${errorText}`);
  }

  return await response.json();
}

// Enhanced CSS classes for styling diagnostic messages
export const diagnosticMessageStyles = {
  container: 'enhanced-message prose prose-sm max-w-none',
  ragResponse: 'bg-blue-50 border-l-4 border-blue-400 p-4 rounded-r-lg',
  webResponse: 'bg-green-50 border-l-4 border-green-400 p-4 rounded-r-lg',
  smalltalkResponse: 'bg-gray-50 border-l-4 border-gray-400 p-4 rounded-r-lg',
  errorResponse: 'bg-red-50 border-l-4 border-red-400 p-4 rounded-r-lg',
  sourceIcon: 'inline-block w-4 h-4 mr-2',
  sourceLabel: 'font-semibold text-sm mb-2 flex items-center',
  content: 'text-gray-700 leading-relaxed',
  link: 'text-blue-500 hover:text-blue-700 underline cursor-pointer',
  codeBlock: 'bg-gray-100 border rounded p-2 font-mono text-sm',
  bulletList: 'list-disc list-inside space-y-1 pl-4',
  numberedList: 'list-decimal list-inside space-y-1 pl-4',
};
