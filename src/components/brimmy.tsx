'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { brimmyQuickActions } from '@/lib/brimmy';
import { useBrimmyChat } from './use-brimmy-chat';
import { BrimmyMascot } from './brimmy-mascot';
import { Star } from './icons';
import './brimmy.css';

const topicDescriptions = ['Burgers, sides & shakes', 'Your local burger spot', 'Before you head over', 'Questions & feedback'];

function BurgerMark({ className = '' }: { className?: string }) {
  return <svg className={className} viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M8 21C8 12 15 7 24 7s16 5 16 14H8Z" />
    <path d="m17 14 1-1m7-1 1 1m6 2 1-1M7 27l6-2 7 3 8-3 7 3 6-2M8 33h32c0 5-3 8-8 8H16c-5 0-8-3-8-8Z" />
    <path d="M20 19h.01M28 19h.01m-7 16c2 2 4 2 6 0" />
  </svg>;
}

function TopicIcon({ index }: { index: number }) {
  if (index === 0) return <BurgerMark />;
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {index === 1 ? <><path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 0 1 14 0Z" /><circle cx="12" cy="10" r="2.5" /></> : index === 2 ? <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></> : <><path d="M20 11.5a8 8 0 0 1-8 8H5l-3 2v-10a9 9 0 0 1 18 0Z" /><path d="M7 10h8m-8 4h5" /></>}
  </svg>;
}

export function Brimmy({ compact = false }: { compact?: boolean }) {
  const [open, setOpen] = useState(false);
  const [nearFooter, setNearFooter] = useState(false);
  const [narrow, setNarrow] = useState(false);
  const [draft, setDraft] = useState('');
  const { messages, busy, sendMessage: enqueueMessage, resetConversation, stopResponse, finishResponse } = useBrimmyChat();
  const dialog = useRef<HTMLDialogElement>(null);
  const launcher = useRef<HTMLButtonElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const conversation = useRef<HTMLDivElement>(null);
  const latestReply = useRef<HTMLDivElement>(null);
  const welcomeHeading = useRef<HTMLHeadingElement>(null);
  const resetFocus = useRef(false);
  const replyFocus = useRef(false);
  const lastMessage = messages[messages.length - 1];
  const lastMessageId = lastMessage?.id;

  // Phones always get the compact mascot button; the full card covers content there.
  useEffect(() => {
    if (compact || typeof window.matchMedia !== 'function') return;
    const media = window.matchMedia('(min-width: 761px)');
    const sync = () => setNarrow(!media.matches);
    sync();
    media.addEventListener('change', sync);
    return () => media.removeEventListener('change', sync);
  }, [compact]);

  // Shrink to the mascot button near the footer and over full-bleed scenes that
  // opt in with [data-brimmy-quiet] (e.g. the homepage burger journey), so the
  // launcher never sits on top of their primary actions.
  useEffect(() => {
    if (compact || typeof IntersectionObserver === 'undefined') return;
    const visible = new Set<Element>();
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => entry.isIntersecting ? visible.add(entry.target) : visible.delete(entry.target));
      setNearFooter(visible.size > 0);
    });
    const watch = () => {
      observer.disconnect();
      visible.clear();
      document.querySelectorAll('#site-footer, [data-brimmy-quiet]').forEach(element => observer.observe(element));
    };
    watch();
    // Client-side navigation swaps page content without remounting Brimmy.
    const main = document.getElementById('main-content');
    let frame = 0;
    let watched = '';
    const rewatch = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const zones = document.querySelectorAll('[data-brimmy-quiet]');
        const signature = `${zones.length}:${zones[0]?.className ?? ''}`;
        if (signature !== watched) { watched = signature; watch(); }
      });
    };
    const mutations = typeof MutationObserver === 'undefined' || !main ? null : new MutationObserver(rewatch);
    mutations?.observe(main!, { childList: true, subtree: true });
    return () => { cancelAnimationFrame(frame); observer.disconnect(); mutations?.disconnect(); };
  }, [compact]);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
      launcher.current?.focus({ preventScroll: true });
    };
  }, [open]);

  useEffect(() => {
    if (open && !messages.length && resetFocus.current) {
      welcomeHeading.current?.focus({ preventScroll: true });
      resetFocus.current = false;
    }
    if (!open || !messages.length) return;
    const scroller = conversation.current;
    const reply = latestReply.current;
    if (scroller && reply) {
      const top = scroller.scrollTop + reply.getBoundingClientRect().top - scroller.getBoundingClientRect().top - 12;
      scroller.scrollTo?.({ top: Math.max(0, top), behavior: 'instant' });
      if (replyFocus.current) {
        reply.focus({ preventScroll: true });
        replyFocus.current = false;
      }
    }
  // Typing changes the text many times; only a new exchange should reposition the viewport.
  }, [lastMessageId, open]);

  function showChat() {
    if (dialog.current?.open) return;
    dialog.current?.showModal();
    setOpen(true);
  }

  function closeChat() {
    finishResponse();
    dialog.current?.close();
    setOpen(false);
  }

  function sendMessage(value: string) {
    if (enqueueMessage(value)) setDraft('');
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    sendMessage(draft);
    input.current?.focus({ preventScroll: true });
  }

  function startOver() {
    resetFocus.current = true;
    replyFocus.current = false;
    resetConversation();
    setDraft('');
    conversation.current?.scrollTo?.({ top: 0, behavior: 'instant' });
  }

  return <>
    <button ref={launcher} type="button" className="brimmy-launcher" data-compact={compact || nearFooter || narrow} aria-label="Ask Brimmy" title="Ask Brimmy" aria-expanded={open} aria-haspopup="dialog" aria-controls="brimmy-chat" onClick={showChat}>
      <span className="brimmy-launcher-copy"><strong>Ask Brimmy</strong><span className="brimmy-launcher-caption"><TopicIcon index={3} />Let’s talk burgers</span></span>
      <span className="brimmy-launcher-mark" aria-hidden="true"><BrimmyMascot /><span className="brimmy-launcher-spark"><Star /></span></span>
    </button>

    <dialog ref={dialog} id="brimmy-chat" className="brimmy-dialog" aria-labelledby="brimmy-title" aria-describedby="brimmy-subtitle" data-has-messages={Boolean(messages.length)} data-lenis-prevent
      onCancel={(event) => { event.preventDefault(); closeChat(); }}
      onClose={() => { finishResponse(); setOpen(false); }}
      onClick={(event) => {
        if (event.target !== event.currentTarget) return;
        const rect = event.currentTarget.getBoundingClientRect();
        if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) closeChat();
      }}>
      <div className="brimmy-shell">
        <header className="brimmy-header">
          <span className="brimmy-avatar"><BurgerMark /></span>
          <div className="brimmy-header-copy"><h2 id="brimmy-title">Brimmy</h2><p id="brimmy-subtitle">Your burger sidekick</p></div>
          <button type="button" className="brimmy-reset" aria-label="Start a new chat" title="Start a new chat" onClick={startOver} disabled={!messages.length}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-6M15 5l4 4M10 14l-1 1 1-5 8-8 4 4-8 8-4 1Z" /></svg><span className="brimmy-reset-label">New chat</span></button>
          <button type="button" className="brimmy-close" aria-label="Close chat" onClick={closeChat} autoFocus><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg></button>
        </header>

        <div ref={conversation} className="brimmy-conversation" data-lenis-prevent>
          <div className="brimmy-welcome" hidden={Boolean(messages.length)}>
            <div className="brimmy-welcome-intro">
              <p className="brimmy-eyebrow"><Star />Made for your cravings</p>
              <div className="brimmy-hero-copy"><h3 ref={welcomeHeading} tabIndex={-1}>GOOD TASTE.<br /><span>GREAT CHAT.</span></h3><p>Let’s find your<br />next favourite.</p></div>
              <div className="brimmy-hero-art" aria-hidden="true">
                <span className="brimmy-hero-orbit" />
                <BrimmyMascot />
                <Star className="brimmy-hero-spark" />
              </div>
            </div>
            <div className="brimmy-hello"><p><strong>What sounds good?</strong><span>Pick a topic, or ask me below.</span></p><span className="brimmy-hello-mark"><BurgerMark /></span></div>
            <p className="brimmy-topics-label">A good place to start</p>
            <div className="brimmy-topics" role="group" aria-label="Quick questions">
              {brimmyQuickActions.map((action, index) => <button type="button" key={action.prompt} disabled={busy} aria-label={action.label} onClick={() => { replyFocus.current = true; sendMessage(action.prompt); }}><span className="brimmy-topic-icon"><TopicIcon index={index} /></span><span className="brimmy-topic-copy"><strong>{action.label}</strong><span className="brimmy-topic-description">{topicDescriptions[index]}</span></span></button>)}
            </div>
          </div>

          {Boolean(messages.length) && <div className="brimmy-chat-divider"><Star /><span>Small talk. Big burgers.</span><Star /></div>}

          <div className="brimmy-messages" role="log" aria-label="Chat messages" aria-live="off">
            {messages.map((message, index) => <div key={message.id} ref={index === messages.length - 1 ? latestReply : undefined} tabIndex={message.role === 'assistant' ? -1 : undefined} className={`brimmy-message brimmy-message--${message.role}`}>
              <span className="brimmy-message-author">{message.role === 'assistant' && <span className="brimmy-message-avatar"><BurgerMark /></span>}{message.role === 'user' ? 'You' : 'Brimmy'}{message.role === 'assistant' && <span className="brimmy-message-label">Your burger sidekick</span>}</span>
              <div className="brimmy-bubble">
                <p aria-hidden={message.phase === 'typing' ? true : undefined}>{message.reply.text}{message.phase === 'typing' && <span className="brimmy-type-cursor" aria-hidden="true" />}</p>
                {message.phase === 'typing' && <span className="brimmy-sr-only" role="status" aria-label="Brimmy is typing">Brimmy is typing.</span>}
                {message.phase === 'stopped' && <span className="brimmy-stopped">Response stopped. You can ask another question.</span>}
                {message.reply.cards && <div className="brimmy-cards">{message.reply.cards.map((card) => <a key={`${card.href}-${card.title}`} className={`brimmy-card${card.image ? ' brimmy-card--food' : ' brimmy-card--place'}`} href={card.href} onClick={closeChat}>
                  {card.image ? <span className="brimmy-card-image"><img src={card.image} alt="" width="100" height="100" loading="lazy" decoding="async" /></span> : <span className="brimmy-card-pin"><TopicIcon index={1} /></span>}
                  <span className="brimmy-card-copy">{card.meta && <span className="brimmy-card-meta">{card.meta}</span>}<strong>{card.title}</strong><span>{card.detail}</span><span className="brimmy-card-cta">{card.image ? 'View on the menu' : 'Restaurant details'}</span></span>
                </a>)}</div>}
                {message.reply.links && <div className="brimmy-links">{message.reply.links.map((link) => <a key={link.href} href={link.href} onClick={closeChat}>{link.label}</a>)}</div>}
              </div>
              {message.reply.actions && <div className="brimmy-replies" role="group" aria-label="Suggested replies">{message.reply.actions.map((action) => <button type="button" key={action.prompt} disabled={busy} onClick={() => sendMessage(action.prompt)}>{action.label}</button>)}</div>}
            </div>)}
          </div>
        </div>

        <footer className="brimmy-composer">
          <div className="brimmy-sr-only" aria-live="polite" aria-atomic="true">{lastMessage?.role === 'assistant' && lastMessage.phase === 'complete' ? lastMessage.reply.text : lastMessage?.phase === 'stopped' ? 'Response stopped.' : ''}</div>
          {busy && <div className="brimmy-response-controls"><span>Writing your answer</span><button type="button" className="brimmy-stop" onClick={() => { stopResponse(); input.current?.focus({ preventScroll: true }); }} aria-label="Stop response"><span aria-hidden="true" />Stop</button></div>}
          <form onSubmit={submit}>
            <label className="brimmy-sr-only" htmlFor="brimmy-message">Your message</label>
            <input ref={input} id="brimmy-message" name="message" type="text" value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="What are you craving?" maxLength={500} autoComplete="off" enterKeyHint="send" />
            <button type="submit" disabled={busy || !draft.trim()}>Send</button>
          </form>
          <p><BurgerMark /><span>BRIM’s automated menu &amp; location guide.</span></p>
        </footer>
      </div>
    </dialog>
  </>;
}
