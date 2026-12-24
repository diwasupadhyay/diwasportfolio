import Nav from './components/Nav';
import Hero from './components/Hero';
import Work from './components/Work';
import { Research, About } from './components/About';
import Contact from './components/Contact';
import KonamiCatShower from './components/KonamiCatShower';
import Thread from './thread/Thread';

export default function App() {
  return (
    <>
      <a className="skip-link" href="#work">Skip to the work</a>
      <main>
        <Hero />
        <Work />
        <Research />
        <About />
        <Contact />
        <Thread />
      </main>
      <Nav />
      <KonamiCatShower />
    </>
  );
}
