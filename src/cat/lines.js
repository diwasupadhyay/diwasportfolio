/* Everything the cat says. `T` is Click or Tap, NAME is the name that was knitted. Short enough for a phone. */
export const LINES = {
  // said when something has just happened
  nap: ['z z z', 'Five more minutes'], hug: ['Mine', 'Best pillow ever'], pet: ['Purr', 'Yes, right there', 'A little to the left'],
  belly: ['One belly rub. Just one', 'Fine, you win'], startle: ['Who threw that?', 'I was awake!'], sneeze: ['Achoo!', 'Fluff up my nose'],
  proud: ['Oops', 'It was like that already', 'It started it', "Don't worry, it winds itself back up"],
  slip: ['Nope, nope, nope', 'This wool is slippery', 'Going down'], fumble: ['A little help here?', "I've got this"], tangled: ['This is fine', 'The wool is winning', 'Please send scissors'],
  // said now and then
  stalk: ["It hasn't seen me yet", 'Shh', 'Closer, closer'], chase: ['Come back here!', 'Wait for me!'], maul: ['Got you!', 'Gotcha!'],
  bat: ['Boop', 'Off you go'], miss: ['I meant to do that', 'You saw nothing'], dribble: ['Moving day', 'This belongs over here'],
  held: ['Throw it! Throw it!', 'Are you going to throw that?'], wake: ['What did I miss?', 'I was only resting my eyes'],
  zoom: ['Zoooom!', 'No time to explain'], knead: ['Making biscuits', 'Do not disturb the chef'], dance: ['I like this one', 'Dance break'], scratch: ['Itchy ear', 'Ahh, there'], loaf: ["I'm a loaf now", "Don't mind me"], rake: ['Just doing my nails', 'This is very good wool'],
  yawn: ['It is a long day, being a cat'], watch: ['Did something move?', 'What was that?'], climb: ['Up we go'],
  'sit hero': ["Pet me, I'm right here", 'I live here', 'Try scrolling. It all unravels'], 'sit foot': ['You came all this way!', "That's the end of the yarn", 'Pet me before you go'],
  'sit named': ['Nice name, NAME', 'NAME looks good in wool', "I'm keeping this one, NAME"],
  // asked for by the room
  beg: ['Can I knit your name?', "What's your name?", "Type here and I'll knit it"], hail: ['Hello, NAME!', 'Oh, hi NAME!', 'NAME! I like it'],
  first: ['T the name to colour it. T again for another colour'],
  'show resume': ["Here is Diwas's resume", "Psst, Diwas's resume is right here", 'This one opens the resume'],
  'show work': ['The projects are down there', 'Start here to see the work'],
  'show github': ['The code lives here', "Diwas's code is on GitHub"],
  'show linkedin': ['Diwas is on LinkedIn too', 'Say hi on LinkedIn'],
  'show email': ['This copies the email address', 'Got a job for Diwas? Start here'],
  remind: ['Psst, you can colour this', 'This letter could use some colour', 'Pick a letter and T it', 'I would try this colour here', 'Every T is a new colour'],
  more: ['You can still colour the rest', 'There are plenty of white stitches left', 'This one still looks a bit plain'],
  cheer1: ["Ooh, nice. There's still plenty left to colour", 'Good taste. You can colour all of it, you know', 'That looks better already. Try another letter'],
  cheer2: ["That's a quarter done. I'm impressed", 'This is my new favourite jumper'],
  cheer3: ["Halfway there. Don't stop now", 'Half the name is yours now'],
  cheer4: ["Nearly every stitch. You're good at this", "I won't scratch this one. Maybe"],
};
/* The cat on the menu bar as a guide: what to say about the thing on screen or under the pointer. */
export const TIPS = [
  ['.player', 'Flip the switches under the player and see what gets skipped'],
  ['.notes', 'Type a note and press Enter. It files under the meeting'],
  ['.prompter', "Press Start reading. That's an AI copy of Diwas's voice"],
  ['.agent', 'Press Run the agent and watch it do the sum'],
  ['.csv', 'Change the file, then build the dashboard'],
  ['.crop', 'Drag the month to see whether to sell or wait'],
  ['.more', 'The smaller projects live down here'],
  ['.papers', "These are Diwas's research papers"],
  ['.line', 'Fresh off the wash: college and design work'],
  ['.care details', 'Open this to see the certificates'],
];

/* How many seconds it takes to notice a line and read it. */
export const reading = (line) => 2.5 + line.length * 0.06;
const ALWAYS = new Set(['nap', 'hug', 'pet', 'belly', 'startle', 'sneeze', 'proud', 'slip', 'fumble', 'tangled', 'beg', 'hail', 'show resume', 'show work', 'show github', 'show linkedin', 'show email', 'first', 'remind', 'more', 'cheer1', 'cheer2', 'cheer3', 'cheer4']);

const REST = 6; // seconds of silence after anything that was said, by any of them

/* One mouth for the whole page. The hero, the footer and the menu bar all ask here before they open it. */
export const mouth = { free: 0, last: '' };
export const mayTalk = (now) => now >= mouth.free;
/* called on every frame that a bubble is up */
export const talking = (now) => { mouth.free = now + REST; };

/* Picks a line for the moment, or nothing. Never two bubbles close together, never the same line twice running,
   and between things that happen it only chats once in a long while. `now` is in seconds. */
export function createVoice(random = Math.random) {
  let chat = 25;
  return (moment, now) => {
    const list = LINES[moment];
    if (!list || !mayTalk(now) || (!ALWAYS.has(moment) && now < chat)) return '';
    const fresh = list.filter((line) => line !== mouth.last);
    chat = now + 16 + random() * 24;
    talking(now);
    return mouth.last = fresh[Math.floor(random() * fresh.length)] ?? mouth.last;
  };
}
