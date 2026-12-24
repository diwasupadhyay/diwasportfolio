import { useEffect, useState } from 'react';

const KEYS = ['7', '8', '9', '÷', '4', '5', '6', '×', '1', '2', '3', '−', 'C', '0', '=', '+'];
/* key pressed, what the display shows after, what the agent noted */
const STEPS = [
  [null, '0', 'Looks at the screen and finds a calculator'],
  ['1', '1', 'Clicks 1'],
  ['2', '12', 'Clicks 2'],
  ['×', '12 ×', 'Clicks multiply'],
  ['8', '12 × 8', 'Clicks 8'],
  ['=', '96', 'Clicks equals'],
  [null, '96', 'Looks again, sees 96, stops'],
];

export default function Agent() {
  const [step, setStep] = useState(0);
  const [running, setRunning] = useState(false);
  const [key, display, note] = STEPS[step];
  const finished = step === STEPS.length - 1;

  useEffect(() => {
    if (!running || finished) return;
    const id = setTimeout(() => setStep(step + 1), 850);
    return () => clearTimeout(id);
  }, [running, step, finished]);

  const i = KEYS.indexOf(key);
  const cursor = i < 0 ? { left: '104%', top: '8%' } : { left: `${(i % 4) * 25 + 14}%`, top: `${Math.floor(i / 4) * 25 + 12}%` };

  return (
    <div className="agent">
      <p className="agent-goal">Goal: work out 12 × 8</p>
      <div className="agent-calc">
        <output>{display}</output>
        <div className="agent-keys" aria-hidden="true">
          {KEYS.map((k) => <span key={k} data-down={k === key}>{k}</span>)}
          <svg className="agent-cursor" style={cursor} viewBox="0 0 24 24"><path d="M4 2l16 10-7 1.5L9.5 21z" /></svg>
        </div>
      </div>
      <p className="agent-note" role="status">{running ? note : 'Waiting for you to start it.'}</p>
      <button type="button" onClick={() => { setStep(0); setRunning(true); }}>
        {running && !finished ? 'Running' : running ? 'Run again' : 'Run the agent'}
      </button>
    </div>
  );
}
