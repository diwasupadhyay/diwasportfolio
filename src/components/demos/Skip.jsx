import { useEffect, useRef, useState } from 'react';
import { watch } from './watch';

/* Episode timeline as percentages. */
const PARTS = [
  { key: 'recap', from: 0, to: 12, label: 'Recap' },
  { key: 'intro', from: 12, to: 24, label: 'Intro' },
  { key: 'ads', from: 52, to: 68, label: 'Ad' },
  { key: 'next', from: 90, to: 100, label: 'Credits' },
];
const SAID = { recap: 'Skipped the recap', intro: 'Skipped the intro', ads: 'Ad at 16x', next: 'Playing the next episode' };
const NAMES = { recap: 'Skip recap', intro: 'Skip intro', ads: 'Speed through ads', next: 'Next episode' };

export default function Skip() {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);
  const [on, setOn] = useState({ recap: true, intro: true, ads: true, next: true });
  const [playing, setPlaying] = useState(() => !window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [{ at, episode, said }, setState] = useState({ at: 0, episode: 1, said: '' });

  useEffect(() => watch(ref.current, 0.5, setVisible), []);

  useEffect(() => {
    if (!visible || !playing) return;
    const id = setInterval(() => {
      setState((s) => {
        const part = PARTS.find((p) => s.at >= p.from && s.at < p.to);
        const active = part && on[part.key] ? part : null;
        if (active?.key === 'next') return { at: 0, episode: s.episode + 1, said: SAID.next };
        if (active && active.key !== 'ads') return { ...s, at: active.to, said: SAID[active.key] };
        const next = s.at + (active ? 2.4 : 0.6);
        if (next >= 100) return { at: 0, episode: s.episode + 1, said: '' };
        return { ...s, at: next, said: active ? SAID.ads : s.said };
      });
    }, 90);
    return () => clearInterval(id);
  }, [visible, playing, on]);

  const now = PARTS.find((p) => at >= p.from && at < p.to);

  return (
    <div className="player" ref={ref}>
      <div className="player-screen" data-part={now?.key}>
        <span className="player-episode">Episode {episode}</span>
        <span className="player-scene">{now ? now.label : 'The actual show'}</span>
        {said && <span className="player-toast" role="status">{said}</span>}
      </div>
      <div className="player-bar">
        <button type="button" onClick={() => setPlaying(!playing)}>{playing ? 'Pause' : 'Play'}</button>
        <div className="player-track" aria-hidden="true">
          {PARTS.map((p) => (
            <i key={p.key} data-on={on[p.key]} style={{ left: `${p.from}%`, width: `${p.to - p.from}%` }} />
          ))}
          <b style={{ left: `${at}%` }} />
        </div>
      </div>
      <div className="player-toggles">
        {PARTS.map((p) => (
          <button type="button" key={p.key} aria-pressed={on[p.key]} onClick={() => setOn({ ...on, [p.key]: !on[p.key] })}>
            {NAMES[p.key]}
          </button>
        ))}
      </div>
    </div>
  );
}
