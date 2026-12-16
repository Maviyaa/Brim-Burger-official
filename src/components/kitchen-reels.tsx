'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { ArrowIcon } from './icons';
import styles from './kitchen-reels.module.css';

const reels = [
  { id: 'smash', name: 'The smash', description: 'Beef is pressed on a hot griddle, topped with cheese and stacked on a sauced bun.' },
  { id: 'bite', name: 'First bite', description: 'Glazed chicken and loaded sides join the burgers on a tray. A guest pulls her burger apart and takes a bite.' },
];

type MobileVideo = HTMLVideoElement & { webkitEnterFullscreen?: () => void; webkitDisplayingFullscreen?: boolean };
type Network = { saveData?: boolean; effectiveType?: string };

function playClip(video: HTMLVideoElement) {
  // A real source is attached only when the clip is about to play. This also
  // works on browsers that ignore preload="none" when a video is muted.
  if (!video.hasAttribute('src') || video.error) video.src = video.dataset.file!;
  video.muted = true;
  void video.play().catch(() => { /* The poster and manual play control remain usable. */ });
}

export function KitchenReels() {
  const rail = useRef<HTMLDivElement>(null);
  const [nearby, setNearby] = useState(false);
  const [playing, setPlaying] = useState<string | null>(null);
  const [canExpand, setCanExpand] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);
  const [position, setPosition] = useState(0);
  const autoPlayed = useRef(new Set<string>());

  useEffect(() => {
    const container = rail.current!;
    const videos = Array.from(container.querySelectorAll<MobileVideo>('video'));
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    const mobile = window.matchMedia('(max-width: 760px)');
    const connection = (navigator as Navigator & { connection?: Network }).connection;
    const visible = new Set<MobileVideo>();
    let timer: number | undefined;
    setCanExpand(Boolean(document.fullscreenEnabled || videos[0]?.webkitEnterFullscreen));

    // Native lazy loading can fetch both stills over a screen too early.
    // Load them a little before the rail, independently of media playback.
    const posters = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        setNearby(true);
        posters?.disconnect();
      }
    }, { rootMargin: '460px 0px' });
    if (posters) posters.observe(container);
    else setNearby(true);

    function update() {
      window.clearTimeout(timer);
      const foreground = !document.hidden && !document.querySelector('dialog[open]');
      for (const video of videos) {
        if (!foreground || (!visible.has(video) && !video.webkitDisplayingFullscreen && !video.parentElement?.matches(':fullscreen'))) video.pause();
      }
      const next = videos.find(video => visible.has(video));
      if (!next || !foreground || document.fullscreenElement || reduce.matches ||
          connection?.saveData || /2g|3g/.test(connection?.effectiveType ?? '')) return;
      const index = videos.indexOf(next);
      if (index !== 0 && !mobile.matches) return;
      // Avoid fetching clips when visitors scroll past on the way to locations.
      timer = window.setTimeout(() => {
        if (autoPlayed.current.has(next.id) || videos.some(video => !video.paused)) return;
        autoPlayed.current.add(next.id);
        playClip(next);
      }, 320);
    }
    function fullscreenChanged() {
      setExpanded(Boolean(document.fullscreenElement));
      update();
    }
    const observer = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver(entries => {
      for (const entry of entries) {
        const video = entry.target as MobileVideo;
        if (entry.intersectionRatio >= .52) visible.add(video);
        else visible.delete(video);
      }
      update();
    }, { rootMargin: '-76px 0px 0px', threshold: [.52] });
    videos.forEach(video => observer?.observe(video));
    const overlays = new MutationObserver(update);
    overlays.observe(document.body, { attributes: true, attributeFilter: ['open'], subtree: true });
    document.addEventListener('fullscreenchange', fullscreenChanged);
    document.addEventListener('visibilitychange', update);
    reduce.addEventListener('change', update);
    return () => {
      window.clearTimeout(timer);
      posters?.disconnect();
      observer?.disconnect();
      overlays.disconnect();
      document.removeEventListener('fullscreenchange', fullscreenChanged);
      document.removeEventListener('visibilitychange', update);
      reduce.removeEventListener('change', update);
      videos.forEach(video => video.pause());
    };
  }, []);

  function toggle(video: HTMLVideoElement) {
    autoPlayed.current.add(video.id);
    if (video.paused) {
      setFailed(null);
      playClip(video);
    } else video.pause();
  }

  function expand(video: MobileVideo) {
    if (document.fullscreenElement) { void document.exitFullscreen(); return; }
    if (video.paused) toggle(video);
    if (document.fullscreenEnabled) void video.parentElement!.requestFullscreen().catch(() => video.webkitEnterFullscreen?.());
    else video.webkitEnterFullscreen?.();
  }

  function select(index: number) {
    const list = rail.current!;
    const card = list.children[index] as HTMLElement;
    list.scrollTo({
      left: card.offsetLeft - (list.clientWidth - card.offsetWidth) / 2,
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    });
  }

  return <section id="on-the-grill" className={styles.kitchen} aria-labelledby="kitchen-heading">
    <div className={styles.inner}>
      <div className={styles.story}>
        <p className={styles.script}>Inside BRIM</p>
        <h2 id="kitchen-heading">Behind <span>the grill.</span></h2>
        <p className={styles.copy}>A hot griddle, a hard press and those crispy edges. Watch how we go from the first smash to the first bite.</p>
        <Link href="/big-bite/" prefetch={false} className={styles.build}>See the burger build <ArrowIcon/></Link>
        <svg className={styles.sketch} viewBox="0 0 130 78" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 63C28 77 68 64 64 44C60 25 37 33 44 47C57 72 102 47 122 9M101 15L123 6L126 29"/>
        </svg>
      </div>
      <div className={styles.rail} ref={rail} onScroll={event => {
        const list = event.currentTarget;
        setPosition(list.scrollLeft > (list.scrollWidth - list.clientWidth) / 2 ? 1 : 0);
      }}>
        {reels.map(clip => {
          const active = playing === clip.id;
          const base = '/videos/brim/' + clip.id;
          return <div key={clip.id} className={styles.card}>
            {nearby && <img src={base + '.webp'} width="478" height="850" decoding="async" alt="" />}
            <noscript><a href={base + '.mp4'}><img src={base + '.webp'} loading="lazy" width="478" height="850" alt={clip.name}/></a></noscript>
            <video muted playsInline preload="none" disablePictureInPicture width="478" height="850"
              id={'clip-' + clip.id} data-file={base + '.mp4'} aria-label={clip.description}
              onPlay={event => {
                const current = event.currentTarget;
                rail.current?.querySelectorAll('video').forEach(other => { if (other !== current) other.pause(); });
              }}
              onPlaying={event => { event.currentTarget.dataset.started = ''; setPlaying(clip.id); }}
              onPause={() => setPlaying(value => value === clip.id ? null : value)}
              onEnded={event => { delete event.currentTarget.dataset.started; }}
              onError={event => { delete event.currentTarget.dataset.started; setFailed(clip.id); setPlaying(null); }} />
            <button type="button" className={styles.toggle} aria-label={(active ? 'Pause ' : 'Play ') + clip.name}
              aria-controls={'clip-' + clip.id} onClick={event => toggle(event.currentTarget.parentElement!.querySelector('video')!)}>
              <span className={styles.control}>
                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d={active ? 'M5 4h5v16H5zm9 0h5v16h-5z' : 'M6 3.5 21 12 6 20.5z'}/>
                </svg>
              </span>
              <span>{clip.name}</span>
            </button>
            {canExpand && <button type="button" className={styles.expand} aria-label={(expanded ? 'Exit full screen' : 'Full screen') + ' · ' + clip.name}
              onClick={event => expand(event.currentTarget.parentElement!.querySelector('video')!)}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d={expanded ? 'M9 3v6H3m18 0h-6V3M3 15h6v6m6 0v-6h6' : 'M3 9V3h6m6 0h6v6M9 21H3v-6m18 0v6h-6'}/>
              </svg>
            </button>}
            {failed === clip.id && <span className={styles.retry} role="status">Couldn’t play video. Tap to retry.</span>}
          </div>;
        })}
      </div>
      <div className={styles.pager}>
        {reels.map((clip, i) => <button type="button" key={clip.id} aria-label={'Show ' + clip.name}
          aria-pressed={i === position} onClick={() => select(i)}><span/></button>)}
      </div>
    </div>
  </section>;
}
