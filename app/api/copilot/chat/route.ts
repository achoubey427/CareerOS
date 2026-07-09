import { type NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { buildCareerContext } from '@/lib/services/context';
import { getSystemInstruction } from '@/lib/services/prompt';
import { aiProvider, type ChatMessage } from '@/lib/services/ai';

export const dynamic = 'force-dynamic';

/**
 * POST /api/copilot/chat
 * Accepts { sessionId: string, message: string }
 * Compiles user context, executes LLM generation, persists logs.
 */
export async function POST(request: NextRequest) {
  const supabase = createClient();
  const { data: { user }, error: authErr } = await supabase.auth.getUser();

  if (authErr || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await request.json().catch(() => ({}));
  const { sessionId, message } = body;

  if (!sessionId || !message || typeof message !== 'string' || message.trim() === '') {
    return NextResponse.json({ error: 'Invalid sessionId or message' }, { status: 400 });
  }

  const userMessage = message.trim();

  // 1. Verify session ownership
  const { data: session, error: sessionErr } = await supabase
    .from('copilot_sessions')
    .select('*')
    .eq('id', sessionId)
    .eq('user_id', user.id)
    .single();

  if (sessionErr || !session) {
    return NextResponse.json({ error: 'Session not found' }, { status: 404 });
  }

  // 2. Count existing messages to determine if this is the first interaction
  const { count, error: countErr } = await supabase
    .from('copilot_messages')
    .select('*', { count: 'exact', head: true })
    .eq('session_id', sessionId);

  const isFirstMessage = !countErr && count === 0;

  // 3. Fetch latest 20 messages for history context (ordered ascending for timeline)
  const { data: historyData = [] } = await supabase
    .from('copilot_messages')
    .select('role, content')
    .eq('session_id', sessionId)
    .order('created_at', { ascending: false })
    .limit(20);

  // We reverse historyData to be in chronological order
  const history: ChatMessage[] = (historyData || [])
    .map((msg: any) => ({
      role: msg.role as 'user' | 'model',
      content: msg.content
    }))
    .reverse();

  // 4. Save user message to database
  const { error: saveUserMsgErr } = await supabase
    .from('copilot_messages')
    .insert({
      session_id: sessionId,
      role: 'user',
      content: userMessage
    });

  if (saveUserMsgErr) {
    return NextResponse.json({ error: 'Failed to persist user message' }, { status: 500 });
  }

  // 5. Build dynamic career context
  const context = await buildCareerContext(supabase, user.id);
  const systemInstruction = getSystemInstruction(context);

  // 6. Append new user message to chat history for LLM prompt
  const historyToSend: ChatMessage[] = [
    ...history,
    { role: 'user', content: userMessage }
  ];

  // 7. Invoke LLM provider
  const startTime = Date.now();
  let aiResponse;
  try {
    aiResponse = await aiProvider.generateResponse(systemInstruction, historyToSend);
  } catch (err: any) {
    console.error('LLM Generation Error:', err);
    return NextResponse.json({ error: err.message || 'AI generation failed' }, { status: 500 });
  }
  const executionTime = Date.now() - startTime;

  // 8. Save AI response message to database
  const { error: saveAiMsgErr } = await supabase
    .from('copilot_messages')
    .insert({
      session_id: sessionId,
      role: 'model',
      content: aiResponse.content,
      model: aiResponse.model,
      provider: aiResponse.provider,
      execution_time: executionTime,
      token_usage: aiResponse.usage || null
    });

  if (saveAiMsgErr) {
    console.error('Failed to save AI response:', saveAiMsgErr);
  }

  // 9. Update session title if it's the first message
  let newTitle = '';
  if (isFirstMessage) {
    try {
      const titlePrompt = `Based on this first message, generate a short, professional, title-cased 2-4 word conversation title. Output ONLY the title text, nothing else. Message: "${userMessage}"`;
      const titleAiResponse = await aiProvider.generateResponse(
        "You generate brief titles for conversational topics.",
        [{ role: 'user', content: titlePrompt }]
      );
      newTitle = titleAiResponse.content.replace(/["']/g, '').trim();
      
      // Update DB
      await supabase
        .from('copilot_sessions')
        .update({ title: newTitle })
        .eq('id', sessionId);
    } catch (titleErr) {
      console.error('Title generation failed, skipping:', titleErr);
    }
  }

  // 10. Update session's updated_at timestamp to bring it to the top of list
  await supabase
    .from('copilot_sessions')
    .update({ updated_at: new Date().toISOString() })
    .eq('id', sessionId);

  return NextResponse.json({
    content: aiResponse.content,
    sessionTitle: newTitle || undefined
  });
}
