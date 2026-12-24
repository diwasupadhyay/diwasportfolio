import { useEffect, useRef } from 'react';
import { calm } from '@/knit/useFabric';
import { CERTS, LINKS, PAPERS, SKILLS } from '@/data';

const ext = { target: '_blank', rel: 'noreferrer' };

export function Research() {
  return (
    <section id="research" className="research">
      <h2 className="title">Finding the odd one out</h2>
      <p className="research-lead">I research how to spot an attack on a network of small connected devices. Most of the signal is quiet. The trick is noticing when it is not.</p>
      <div className="signal" data-yarn="signal" />
      <div className="papers">
        {PAPERS.map((p) => (
          <article key={p.title}>
            <h3>{p.title}</h3>
            <p>{p.venue}</p>
            <div className="more-links">
              {p.links.map(([label, href]) => <a key={href} href={href} {...ext}>{label}</a>)}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

const SHIRT = 'M118 8 C140 34 220 34 242 8 L282 20 L356 96 L306 146 L284 126 L284 392 L76 392 L76 126 L54 146 L4 96 L78 20 Z';

/* Hangs from the line by two pegs and swings with the page. */
function Shirt({ className, children }) {
  return (
    <div className={`shirt ${className}`}>
      <svg viewBox="0 0 360 400" preserveAspectRatio="none" aria-hidden="true">
        <path d={SHIRT} />
        <path className="shirt-hem" d="M124 12 C146 44 214 44 236 12 M80 380 L280 380" />
      </svg>
      <i className="peg" /><i className="peg" />
      <div className="shirt-text">{children}</div>
    </div>
  );
}

/* A spring that chases the scroll speed. It only runs near the screen and stops once the shirts hang still. */
const swing = (line) => {
  const shirts = [...line.children], weights = [1, -0.8];
  let frame = 0, last = 0, was = 0, angle = 0, speed = 0, near = false;
  const loop = (now) => {
    const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000)), y = window.scrollY;
    const goal = Math.max(-11, Math.min(11, ((y - was) / dt / 2500) * 11));
    last = now; was = y;
    for (let i = 0; i < 4; i++) { speed += ((60 * (goal - angle) - 5 * speed) / 0.7) * (dt / 4); angle += speed * (dt / 4); }
    const rest = goal === 0 && Math.abs(angle) < 0.02 && Math.abs(speed) < 0.05;
    if (rest) angle = speed = 0;
    shirts.forEach((el, i) => { el.style.transform = rest ? '' : `rotate(${angle * weights[i]}deg)`; });
    frame = rest || !near ? 0 : requestAnimationFrame(loop);
  };
  const wake = () => {
    if (frame || !near) return;
    last = performance.now() - 16;
    frame = requestAnimationFrame(loop);
  };
  const seen = new IntersectionObserver(([e]) => {
    near = e.isIntersecting;
    if (near && !frame) was = window.scrollY; // it may have been a long way off since the last swing
    for (const el of shirts) el.style.willChange = near ? 'transform' : '';
    wake();
  }, { rootMargin: '300px 0px' });
  seen.observe(line);
  window.addEventListener('scroll', wake, { passive: true });
  return () => { cancelAnimationFrame(frame); seen.disconnect(); window.removeEventListener('scroll', wake); };
};

export function About() {
  const line = useRef(null);
  useEffect(() => (calm() ? undefined : swing(line.current)), []);

  return (
    <section id="about" className="about">
      <h2 className="title">About me</h2>
      <p className="about-lead">
        I like the last mile of a project, where it has to install cleanly, stay out of the way and keep working on someone else&rsquo;s machine.
      </p>

      <div className="line" data-yarn="line" ref={line}>
        <Shirt className="shirt-a">
          <h3>NIIT University</h3>
          <p>B.Tech in Computer Science and Engineering, 2023 to 2027. Specialization in Big Data Engineering. CGPA 7.15.</p>
        </Shirt>
        <Shirt className="shirt-b">
          <h3>Design Head, ingeNUity 2026</h3>
          <p>Led the visual design for our annual cultural fest of 800+ people. Posters, banners and digital work, 15+ pieces in all.</p>
        </Shirt>
      </div>

      <div className="care">
        <h3 className="subtitle">What I am made of</h3>
        <dl>
          {SKILLS.map(([group, items]) => (
            <div key={group}><dt>{group}</dt><dd>{items.join(', ')}</dd></div>
          ))}
        </dl>
        <details>
          <summary>{CERTS.length} certifications</summary>
          <ul>
            {CERTS.map(([name, by]) => <li key={name}><strong>{name}</strong> {by}</li>)}
          </ul>
          <a href={LINKS.skills} {...ext}>See my Google Skills profile</a>
        </details>
      </div>
    </section>
  );
}
