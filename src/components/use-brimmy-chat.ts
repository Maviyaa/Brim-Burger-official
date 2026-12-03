'use client';

import { useEffect, useRef, useState } from 'react';
import type { BrimmyReply } from '@/lib/brimmy';
import { getContextualBrimmyReply } from '@/lib/brimmy-context';

export type ChatMessage = {
  id: number;
  role: 'user' | 'assistant';
  reply: BrimmyReply;
  phase: 'typing' | 'complete' | 'stopped';
};

type PendingReply = { id: number; reply: BrimmyReply; chunks: string[]; shown: number; timer?: number };

// All answers and conversation context stay in this page's memory. No API, storage or network requests.
export function useBrimmyChat() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const transcript = useRef<ChatMessage[]>([]);
  const pending = useRef<PendingReply | null>(null);
  const nextId = useRef(0);

  function commit(next: ChatMessage[]) {
    transcript.current = next;
    setMessages(next);
  }

  function cancelTimer() {
    if (pending.current?.timer !== undefined) window.clearTimeout(pending.current.timer);
    pending.current = null;
  }

  useEffect(() => () => {
    if (pending.current?.timer !== undefined) window.clearTimeout(pending.current.timer);
    pending.current = null;
  }, []);

  function finishResponse() {
    const current = pending.current;
    if (!current) return;
    cancelTimer();
    commit(transcript.current.map(message => message.id === current.id ? { ...message, reply: current.reply, phase: 'complete' } : message));
  }

  function stopResponse() {
    const current = pending.current;
    if (!current) return;
    cancelTimer();
    commit(transcript.current.map(message => message.id === current.id ? {
      ...message,
      phase: 'stopped',
      reply: { text: message.reply.text || 'Response stopped before it was written.' },
    } : message));
  }

  function resetConversation() {
    cancelTimer();
    commit([]);
  }

  function sendMessage(value: string) {
    const text = value.trim().slice(0, 500);
    if (!text || pending.current) return false;

    const history = transcript.current.slice(-16).map(message => ({ role: message.role, content: message.reply.text }));
    const reply = getContextualBrimmyReply(text, history);
    const user: ChatMessage = { id: nextId.current++, role: 'user', reply: { text }, phase: 'complete' };
    // Show useful text immediately, then reveal whole words without breaking emoji or spacing.
    const chunks = reply.text.match(/\S+\s*|\s+/gu) ?? [];
    const firstWords = Math.min(6, chunks.length);
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const animate = !reducedMotion && firstWords < chunks.length;
    const initialText = chunks.slice(0, firstWords).join('');
    const assistant: ChatMessage = {
      id: nextId.current++, role: 'assistant',
      reply: animate ? { text: initialText } : reply,
      phase: animate ? 'typing' : 'complete',
    };
    if (!animate) {
      commit([...transcript.current.slice(-38), user, assistant]);
      return true;
    }

    const current: PendingReply = { id: assistant.id, reply, chunks, shown: firstWords };
    pending.current = current;
    commit([...transcript.current.slice(-38), user, assistant]);

    const startedAt = window.performance.now();
    const duration = Math.min(480, Math.max(160, (reply.text.length - initialText.length) * 2));
    function reveal() {
      // A reset, stop or unmount invalidates the exact pending object, including queued callbacks.
      if (pending.current !== current) return;
      // Elapsed time keeps long answers fast and catches up after a throttled/background tab.
      const elapsed = Math.max(0, window.performance.now() - startedAt);
      if (elapsed >= duration) { finishResponse(); return; }
      const shown = firstWords + Math.floor((current.chunks.length - firstWords) * elapsed / duration);
      if (shown > current.shown) {
        current.shown = shown;
        commit(transcript.current.map(message => message.id === current.id ? {
          ...message,
          reply: { text: current.chunks.slice(0, current.shown).join('') },
        } : message));
      }
      current.timer = window.setTimeout(reveal, Math.min(24, Math.max(1, duration - elapsed)));
    }
    current.timer = window.setTimeout(reveal, 24);
    return true;
  }

  const latest = messages[messages.length - 1];
  const busy = latest?.phase === 'typing';
  return { messages, busy, sendMessage, resetConversation, stopResponse, finishResponse };
}
