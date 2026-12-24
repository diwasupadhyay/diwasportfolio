import { useEffect, useState } from 'react';
import Cat from './Cat';
import { LINKS } from '@/data';

const ITEMS = [
  ['Work', '#work'],
  ['Research', '#research'],
  ['About', '#about'],
  ['Contact', '#contact'],
];

export default function Nav() {
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState('');

  useEffect(() => {
    const seen = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setCurrent(`#${e.target.id}`)),
      { rootMargin: '-45% 0px -50% 0px' },
    );
    document.querySelectorAll('main section[id]').forEach((s) => seen.observe(s));
    const esc = (e) => e.key === 'Escape' && setOpen(false);
    const outside = (e) => !e.target.closest('.dock') && setOpen(false);
    window.addEventListener('keydown', esc);
    window.addEventListener('pointerdown', outside);
    return () => {
      seen.disconnect();
      window.removeEventListener('keydown', esc);
      window.removeEventListener('pointerdown', outside);
    };
  }, []);

  const items = ITEMS.map(([name, href]) => (
    <a key={href} href={href} aria-current={current === href ? 'true' : undefined} onClick={() => setOpen(false)}>
      {name}
    </a>
  ));

  return (
    <header className="dock">
      <Cat />
      <nav className="dock-links" aria-label="Sections">
        <a className="dock-name" href="#top" onClick={() => setOpen(false)}>Diwas</a>
        <div className="dock-wide">{items}</div>
        <a className="dock-resume" href={LINKS.resume} target="_blank" rel="noreferrer">Resume</a>
        <button type="button" className="dock-toggle" aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? 'Close' : 'Menu'}
        </button>
      </nav>
      {open && <nav className="dock-sheet" aria-label="Menu">{items}</nav>}
    </header>
  );
}
