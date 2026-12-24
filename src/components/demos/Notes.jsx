import { useState } from 'react';

const MEETINGS = ['Design review, 10:00', 'Client call, 11:30', 'Team sync, 3:00'];
const START = [
  { meeting: 0, text: 'Ship the new icon on Friday' },
  { meeting: 1, text: 'They want the export as CSV' },
];

export default function Notes() {
  const [notes, setNotes] = useState(START);
  const [meeting, setMeeting] = useState(1);
  const [text, setText] = useState('');

  const save = (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    setNotes((n) => [...n, { meeting, text: text.trim() }].slice(-6));
    setText('');
  };

  return (
    <div className="notes">
      <form className="notes-panel" onSubmit={save}>
        <label>
          <span className="sr-only">Meeting</span>
          <select value={meeting} onChange={(e) => setMeeting(Number(e.target.value))}>
            {MEETINGS.map((m, i) => <option key={m} value={i}>{m}</option>)}
          </select>
        </label>
        <label>
          <span className="sr-only">Note</span>
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Type a note and press Enter" maxLength={60} />
        </label>
      </form>
      <div className="notes-file" aria-live="polite">
        <p className="notes-filename">Today.txt</p>
        {MEETINGS.map((m, i) => {
          const mine = notes.filter((n) => n.meeting === i);
          return mine.length > 0 && (
            <div key={m}>
              <h4>{m}</h4>
              <ul>{mine.map((n, k) => <li key={k}>{n.text}</li>)}</ul>
            </div>
          );
        })}
      </div>
    </div>
  );
}
