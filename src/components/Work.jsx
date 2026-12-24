import { useEffect, useRef } from 'react';
import VariableProximity from './bits/VariableProximity';
import Swatch from './Swatch';
import YarnFrame from '@/thread/YarnFrame';
import Skip from './demos/Skip';
import Notes from './demos/Notes';
import Prompter from './demos/Prompter';
import Agent from './demos/Agent';
import Csv from './demos/Csv';
import Crop from './demos/Crop';
import { MORE } from '@/data';

const PROJECTS = [
  {
    id: 'lazyskip',
    name: 'LazySkip',
    line: 'Sit back. It skips the boring parts for you.',
    body: 'A Chrome extension for Netflix and Prime Video. It skips intros and recaps, starts the next episode and gets you past ads. It collects no data and has 1000+ installs.',
    stack: 'JavaScript and the Chrome Extension APIs',
    yarn: 'tv',
    links: [
      ['Add to Chrome', 'https://chromewebstore.google.com/detail/lazyskip/ilaeamkehaknfolckfppekhiokfogjmj'],
      ['Code', 'https://github.com/diwasupadhyay/LazySkip'],
    ],
    note: 'The player here is a small copy made for this page. Try it.',
    demo: <Skip />,
  },
  {
    id: 'notes',
    name: 'Quick Meeting Notes',
    line: 'Press a shortcut, type, and the note lands under the meeting you are in.',
    body: 'A tiny floating notepad for Windows and macOS. It reads your Google Calendar without changing it and saves each day as one plain text file.',
    stack: 'Tauri 2, Svelte 5, Rust and Google Calendar',
    yarn: 'pad',
    links: [
      ['Download', 'https://github.com/diwasupadhyay/Quick-Meeting-Notes/releases/latest'],
      ['Watch the demo', 'https://drive.google.com/file/d/1F1fCjaKfoQLj9T6jtVk6RSWmdyiuTgPn/view?usp=sharing'],
      ['Code', 'https://github.com/diwasupadhyay/Quick-Meeting-Notes'],
    ],
    note: 'The notepad here is a small copy made for this page. Try it.',
    demo: <Notes />,
  },
  {
    id: 'cue',
    name: 'Cue',
    line: 'A teleprompter that scrolls as fast as you actually talk.',
    body: 'It listens to your microphone and follows your script while you record. Speech recognition runs on your own PC, with no account and no network. English only for now.',
    stack: 'Rust, Tauri 2 and sherpa-onnx',
    yarn: 'bubble',
    links: [],
    note: 'You hear an AI copy of my voice here, so you can watch the script follow it. The real app listens to you instead.',
    demo: <Prompter />,
  },
  {
    id: 'wingent',
    name: 'Wingent',
    line: 'Give it a goal and watch it use your computer.',
    body: 'An experimental Windows agent. It takes a screenshot, asks a vision model what to do, moves the mouse and types, then looks again. It can run fully on local models.',
    stack: 'Tauri, React, FastAPI and Ollama',
    yarn: 'screen',
    links: [['Code', 'https://github.com/diwasupadhyay/Wingent']],
    note: 'The computer here is a small copy made for this page. Try it.',
    demo: <Agent />,
  },
  {
    id: 'dashboard',
    name: 'AutoDashboard',
    line: 'Drop in a CSV and get a dashboard back.',
    body: 'There is nothing to set up. It works out what each column holds, checks the types and copes with broken rows, so you do not have to clean the file first. The heavy steps run on whole columns at once, so it keeps up as files grow.',
    stack: 'Python, Pandas, NumPy, Matplotlib and React',
    yarn: 'chart',
    links: [['Open AutoDashboard', 'https://autodashboardcsv.app/']],
    note: 'This is a small copy with made-up files. Edit one and build it again.',
    demo: <Csv />,
  },
  {
    id: 'crop',
    name: 'Crop Price Predictor',
    line: 'What will this crop sell for next month?',
    body: 'A team project that helps farmers choose when to sell. The model reached 89.97% accuracy on data it had never seen. The whole app runs in Docker and ships through a Jenkins pipeline.',
    stack: 'Python, Scikit-learn, Node.js, MongoDB, React, Docker and Jenkins',
    yarn: 'wheat',
    links: [
      ['Visit the site', 'https://www.croppriceprediction.app'],
      ['Code', 'https://github.com/diwasupadhyay/test-crop-project-new'],
    ],
    note: 'These prices are made up for this page. The real app asks the trained model.',
    demo: <Crop />,
  },
];

const ext = { target: '_blank', rel: 'noreferrer' };

const YARNS = {
  chat: ['#0b3b30', '#cfe2f4', '#f0405e'],
  line: ['#ffc83d', '#f0405e', '#0b3b30'],
  bag: ['#f8f7f2', '#f0405e', '#ffc83d'],
  bars: ['#f0405e', '#f8f7f2', '#ffc83d'],
};

export default function Work() {
  const heading = useRef(null);
  const stack = useRef(null);

  // once a card has slid all the way over another, the one below has nothing left to draw
  useEffect(() => {
    const cards = [...stack.current.children];
    const watchers = cards.slice(1).map((card, i) => {
      const stick = parseFloat(getComputedStyle(card).top) || 0;
      const seen = new IntersectionObserver(([e]) => cards[i].toggleAttribute('data-covered', e.isIntersecting), { rootMargin: `0px 0px -${window.innerHeight - stick - 2}px 0px` });
      seen.observe(card);
      return seen;
    });
    return () => watchers.forEach((w) => w.disconnect());
  }, []);

  // tabbing back to a card that is under the next one brings it up again
  const uncover = (e) => {
    const card = e.target.closest('.stage'), next = card?.nextElementSibling;
    if (!next || getComputedStyle(card).position !== 'sticky' || !e.target.matches(':focus-visible')) return;
    const cards = [...stack.current.children], gap = parseFloat(getComputedStyle(stack.current).rowGap);
    if (next.getBoundingClientRect().top >= card.getBoundingClientRect().bottom) return;
    const y = stack.current.getBoundingClientRect().top + window.scrollY + cards.indexOf(card) * (card.offsetHeight + gap);
    window.scrollTo({ top: y - parseFloat(getComputedStyle(card).top), behavior: 'instant' });
  };

  return (
    <section id="work" className="work">
      <h2 className="title" ref={heading}>
        <VariableProximity
          label="Things I have built"
          containerRef={heading}
          fromFontVariationSettings="'wght' 900, 'wdth' 84"
          toFontVariationSettings="'wght' 250, 'wdth' 84"
          radius={260}
          falloff="gaussian"
        />
      </h2>

      <p className="work-lead">Six of them, in a pile. Keep scrolling to go through it, and try the ones that move.</p>

      <div className="stages" data-yarn="deck" ref={stack} onFocus={uncover}>
        {PROJECTS.map(({ id, name, line, body, stack, yarn, links, note, demo }, i) => (
          <article key={id} className={`stage stage-${id}`} style={{ '--i': i }}>
            <div className="stage-text">
              <h3>{name}</h3>
              <p className="stage-line">{line}</p>
              <p>{body}</p>
              <p className="stage-stack">Made with {stack}.</p>
              {links.length > 0 && (
                <div className="actions">
                  {links.map(([label, href], k) => (
                    <a key={href} className={k === 0 ? 'btn btn-dark' : 'btn'} href={href} {...ext}>{label}</a>
                  ))}
                </div>
              )}
              <p className="stage-note">{note}</p>
            </div>
            <div className="stage-show">
              <YarnFrame shape={yarn}>{demo}</YarnFrame>
            </div>
          </article>
        ))}
      </div>

      <div className="more" data-yarn="more">
        <h3 className="subtitle">More work</h3>
        <ul>
          {MORE.map((m) => {
            const [ground, main, second] = YARNS[m.knit];
            return (
              <li key={m.name}>
                <Swatch art={m.knit} ground={ground} main={main} second={second} />
                <h4>{m.name}</h4>
                <p>{m.what}</p>
                <p className="more-stack">Made with {m.stack}.</p>
                <div className="more-links">
                  {m.links.map(([label, href]) => <a key={href} href={href} {...ext}>{label}<span className="sr-only">, {m.name}</span></a>)}
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
