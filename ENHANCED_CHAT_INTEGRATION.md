# Enhanced Chat Integration Guide

This guide explains how to integrate the enhanced diagnostic chat functionality with your existing LiveKit voice assistant frontend.

## Overview

The enhanced chat system provides:

- **Voice Response**: Concise summaries for the voice assistant to speak
- **Chat Response**: Detailed diagnostic information for chat display
- **Source Type Indicators**: Shows whether information came from RAG database or web search
- **Formatted Diagnostic Reports**: Structured display of diagnostic information

## Files Created

### 1. API Endpoint

- **File**: `app/api/chat-response/route.ts`
- **Purpose**: Handles detailed chat requests to the backend diagnostic agent
- **Returns**: `{ chatResponse, voiceResponse, sourceType }`

### 2. Types

- **File**: `lib/types.ts` (updated)
- **Added**: `ChatResponseData` interface for enhanced chat responses

### 3. Utility Functions

- **File**: `lib/enhanced-chat-utils.ts`
- **Purpose**: Helper functions for formatting diagnostic messages and sending enhanced chat requests

### 4. Component Templates (need manual integration due to TypeScript config issues)

- Enhanced chat entry components for displaying detailed diagnostic information
- Hooks for managing enhanced chat state

## Integration Steps

### Step 1: Update Your Chat Message Display

Modify your existing chat entry component to handle diagnostic formatting:

```tsx
// In your ChatEntry component or similar
import { formatDiagnosticMessage } from '@/lib/enhanced-chat-utils';

// Add this function to format diagnostic messages
const renderDiagnosticContent = (content: string, sourceType?: string) => {
  const isWebSearch = sourceType === 'web_search';
  const isDiagnostic =
    content.includes('Based on the following information:') || content.includes('Category:');

  if (isWebSearch && isDiagnostic) {
    const formatted = formatDiagnosticMessage(content);
    return (
      <div className="diagnostic-message rounded-lg border border-blue-200 bg-blue-50 p-4">
        <pre className="font-sans text-sm whitespace-pre-wrap">{formatted}</pre>
        <div className="mt-2 flex items-center gap-1 text-xs text-gray-500">
          <span>🌐</span>
          <span>Web Search Results</span>
        </div>
      </div>
    );
  }

  return <span className="whitespace-pre-wrap">{content}</span>;
};
```

### Step 2: Enhance Your Message Sending Logic

Update your message sending function to use both LiveKit chat and enhanced chat:

```tsx
// In your session view or chat container component
import { sendEnhancedChatMessage } from '@/lib/enhanced-chat-utils';

const [enhancedMessages, setEnhancedMessages] = useState([]);
const [isEnhancedLoading, setIsEnhancedLoading] = useState(false);

async function handleSendMessage(message: string) {
  // Send through LiveKit for voice processing (existing functionality)
  await send(message);

  // Also send through enhanced chat API for detailed responses
  try {
    setIsEnhancedLoading(true);

    const userMessage = {
      id: \`user-\${Date.now()}\`,
      content: message,
      isUser: true,
      timestamp: Date.now()
    };
    setEnhancedMessages(prev => [...prev, userMessage]);

    const data = await sendEnhancedChatMessage(message, language);

    const assistantMessage = {
      id: \`assistant-\${Date.now()}\`,
      content: data.chatResponse, // Use detailed response for chat display
      isUser: false,
      sourceType: data.sourceType,
      timestamp: Date.now()
    };
    setEnhancedMessages(prev => [...prev, assistantMessage]);

  } catch (error) {
    console.error('Enhanced chat error:', error);
    // Add error message to enhanced chat
  } finally {
    setIsEnhancedLoading(false);
  }
}
```

### Step 3: Display Enhanced Messages

Modify your chat message view to show both LiveKit messages and enhanced messages:

```tsx
// In your ChatMessageView component
const allMessages = useMemo(() => {
  // Combine LiveKit transcription messages with enhanced chat messages
  const combined = [
    ...transcriptionMessages.map(msg => ({ ...msg, isEnhanced: false })),
    ...enhancedMessages.map(msg => ({ ...msg, isEnhanced: true }))
  ];
  return combined.sort((a, b) => a.timestamp - b.timestamp);
}, [transcriptionMessages, enhancedMessages]);

return (
  <ChatMessageView>
    {allMessages.map((message) => {
      if (message.isEnhanced) {
        return (
          <div key={message.id} className="enhanced-message">
            {renderDiagnosticContent(message.content, message.sourceType)}
          </div>
        );
      } else {
        return <ChatEntry key={message.id} entry={message} />;
      }
    })}
  </ChatMessageView>
);
```

### Step 4: Update Backend Connection

Replace the mock response in `app/api/chat-response/route.ts` with actual backend integration:

```typescript
// Replace the mock response section with:
const backendResponse = await fetch('http://your-python-backend:8000/chat', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    message,
    language: language || 'en',
    thread_id: threadId || 'default'
  })
});

const result = await backendResponse.json();

return NextResponse.json({
  chatResponse: result.chat_response,
  voiceResponse: result.voice_response,
  sourceType: result.source_type
} satisfies ChatResponseData);
```

## Expected Behavior

### For RAG Database Results:

- **Voice**: Brief summary of the found information
- **Chat**: Detailed diagnostic steps and information from PDF documents

### For Web Search Results:

- **Voice**: "I found diagnostic information for [issue]. Check the chat for detailed steps."
- **Chat**: Formatted diagnostic report with:

  ```
  Based on the following information:
  RAG ANSWER: [rag content]
  WEB SEARCH RESULTS: [web content]

  Category: [one-line description]

  Potential Causes:
  - [cause 1]
  - [cause 2]

  Diagnostic Steps:
  - [step 1]
  - [step 2]

  Possible Solutions:
  - [solution 1]
  - [solution 2]

  🕸️ Web Sources:
  - [urls]

  📺 YouTube Diagnostic Videos:
  - [video links]
  ```

## Styling

Add these CSS classes to your global styles for enhanced diagnostic message display:

```css
.diagnostic-message {
  background-color: #eff6ff;
  border: 1px solid #bfdbfe;
  border-radius: 0.5rem;
  padding: 1rem;
  font-family:
    system-ui,
    -apple-system,
    sans-serif;
}

.diagnostic-message pre {
  font-family: inherit;
  white-space: pre-wrap;
  margin: 0;
}
```

## Testing

1. Start your backend diagnostic agent
2. Send a diagnostic query (e.g., "What is P0301?")
3. Verify:
   - Voice assistant speaks a brief summary
   - Chat displays detailed diagnostic information
   - Source indicators show correctly (🌐 for web search, 📚 for RAG)

## Notes

- The voice assistant will continue to work as before (using voice_response)
- Chat will now show enhanced diagnostic information (using chat_response)
- The system gracefully falls back to regular chat if enhanced chat fails
- TypeScript configuration may need adjustment for proper type checking
