import { useEffect, useRef, useState } from 'react';
import { watch } from './watch';
import SCRIPT from './cue.json'; // [word, second it starts] for every word in public/cue.mp3

export default function Prompter() {
  const [at, setAt] = useState(0);
  const [reading, setReading] = useState(false);
  const [failed, setFailed] = useState(false);
  const box = useRef(null);
  const scroller = useRef(null);
  const words = useRef([]);
  const audio = useRef(null);
  const frame = useRef(0);
  const done = at >= SCRIPT.length;

  const pause = () => {
    cancelAnimationFrame(frame.current);
    audio.current?.pause();
    setReading(false);
  };
  const stop = () => { pause(); setAt(0); };

  const follow = () => {
    const sound = audio.current, next = SCRIPT.findIndex(([, start]) => start > sound.currentTime + 0.04);
    if (sound.ended) { setAt(SCRIPT.length); setReading(false); return; }
    setAt((next < 0 ? SCRIPT.length : Math.max(1, next)) - 1);
    frame.current = requestAnimationFrame(follow);
  };

  const start = async (from) => {
    cancelAnimationFrame(frame.current);
    audio.current ??= new Audio('/cue.mp3'); // nothing is downloaded before the first press
    audio.current.currentTime = SCRIPT[from][1];
    setAt(from); setReading(true); setFailed(false);
    frame.current = requestAnimationFrame(follow);
    try {
      await audio.current.play();
    } catch (e) {
      if (e.name === 'AbortError') return; // paused again before it began
      cancelAnimationFrame(frame.current);
      setFailed(true); setReading(false);
    }
  };

  useEffect(() => {
    const unwatch = watch(box.current, 0.05, (shown) => { if (!shown) pause(); });
    return () => { unwatch(); pause(); };
  }, []);

  useEffect(() => {
    const el = words.current[Math.min(at, SCRIPT.length - 1)];
    scroller.current.style.transform = `translateY(${-Math.max(0, el.offsetTop - el.offsetHeight)}px)`;
  }, [at]);

  return (
    <div className="prompter" ref={box}>
      <div className="prompter-window">
        <p ref={scroller}>
          {SCRIPT.map(([word], i) => (
            <button
              type="button"
              key={i}
              ref={(el) => { words.current[i] = el; }}
              data-state={i < at ? 'read' : i === at ? 'now' : 'next'}
              onClick={() => start(i)}
            >
              {word}
            </button>
          ))}
        </p>
      </div>
      <div className="prompter-bar">
        <button type="button" className="prompter-go" onClick={() => (reading ? pause() : start(done ? 0 : at))}>
          {reading ? 'Pause' : done ? 'Read again' : at > 0 ? 'Carry on' : 'Start reading'}
        </button>
        <button type="button" onClick={stop} disabled={!reading && at === 0}>Stop</button>
        <span role="status">{failed ? 'The recording did not load. Try again.' : 'Click any word to start from there.'}</span>
      </div>
    </div>
  );
}
