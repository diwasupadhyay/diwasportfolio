import { useRef, useState } from 'react';
import CatGame from './CatGame';
import { EMAIL, LINKS } from '@/data';

export default function Contact() {
  const [copied, setCopied] = useState('');
  const [name, setName] = useState('');
  const label = useRef(null), space = useRef(null);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(EMAIL);
      setCopied('Copied');
    } catch {
      setCopied('Select the address above to copy it');
    }
    setTimeout(() => setCopied(''), 2500);
  };

  return (
    <section id="contact" className="contact" data-yarn="foot">
      <CatGame name={name} label={label} space={space} />
      <div data-perch className="sewn contact-label" ref={label}>
        <h2>Say hello</h2>
        <p>I am looking for internships and full time roles. If you have a chore that needs a tool, I want to hear about that too.</p>
        <a className="contact-mail" href={`mailto:${EMAIL}?subject=Hello%20Diwas`}>{EMAIL}</a>
        <div className="actions">
          <button type="button" data-tip="email" className="btn btn-dark" onClick={copy}>{copied === 'Copied' ? 'Copied' : 'Copy email'}</button>
          <a data-tip="linkedin" className="btn" href={LINKS.linkedin} target="_blank" rel="noreferrer">LinkedIn</a>
          <a data-tip="github" className="btn" href={LINKS.github} target="_blank" rel="noreferrer">GitHub</a>
          <a data-tip="resume" className="btn" href={LINKS.resume} target="_blank" rel="noreferrer">Resume</a>
        </div>
        <p className={copied === 'Copied' ? 'sr-only' : ''} role="status">{copied}</p>
      </div>
      <div ref={space} className="word-space" /> {/* the word is knitted here */}
      <label data-perch className="sewn knit-name">
        <span>Knit your name</span>
        <input value={name} onChange={(e) => setName(e.target.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 9))} placeholder="Type it here" autoComplete="off" spellCheck="false" />
      </label>
      <p className="contact-code">There is an old cheat code hidden here: ↑ ↑ ↓ ↓ ← → ← →</p>
    </section>
  );
}
