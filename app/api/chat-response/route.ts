import { NextResponse } from 'next/server';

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

    // TODO: Replace this with actual backend integration
    // Call your Python backend's diagnostic agent
    const backendResponse = await fetch('http://localhost:8000/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message,
        language: language || 'en',
        thread_id: threadId || 'default',
      }),
    });

    if (!backendResponse.ok) {
      throw new Error(`Backend error: ${backendResponse.status}`);
    }

    const result = await backendResponse.json();

    return NextResponse.json(
      {
        chatResponse: result.chat_response,
        voiceResponse: result.voice_response,
        sourceType: result.source_type,
      } satisfies ChatResponseData,
      {
        headers: { 'Cache-Control': 'no-store' },
      }
    );
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : 'Unknown error';
    console.error('Chat response API error:', message);
    return new NextResponse(message, { status: 500 });
  }
}
