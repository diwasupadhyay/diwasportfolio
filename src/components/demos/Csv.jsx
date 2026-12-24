import { useState } from 'react';

const FILES = {
  'cafe.csv': 'day,coffee,tea,cake\nMon,42,18,9\nTue,38,22,n/a\nWed,51,,12\nThu,47,25,10\nFri,63,30,17\nSat,80,41,26\nSun,74,38,oops',
  'plants.csv': 'plant,height,water,window\nFern,34,200,north\nBasil,21,150,south\nCactus,12,30,south\nIvy,58,180,\nAloe,27,60,east\nMint,19,x,west',
};
const short = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format;
const isNumber = (v) => v !== '' && Number.isFinite(Number(v));

/* A tiny real version: a column counts as numbers when most of what is filled in reads as one, and the rest is skipped. */
const read = (text) => {
  const [head = [], ...rows] = text.trim().split('\n').slice(0, 11).map((l) => l.split(',').slice(0, 5).map((v) => v.trim()));
  const cols = head.map((name, c) => {
    const cells = rows.map((r) => r[c] ?? ''), filled = cells.filter(Boolean), good = filled.filter(isNumber);
    const number = good.length > filled.length / 2;
    return { name: name && head.indexOf(name) === c ? name : `column ${c + 1}`, cells, number, skipped: cells.length - (number ? good : filled).length };
  });
  return { cols, rows: rows.length, skipped: cols.reduce((n, c) => n + c.skipped, 0) };
};

export default function Csv() {
  const [file, setFile] = useState('cafe.csv');
  const [text, setText] = useState(FILES[file]);
  const [built, setBuilt] = useState(false);
  const [picked, setPicked] = useState(null);

  const data = built ? read(text) : null;
  const numbers = data?.cols.filter((c) => c.number) ?? [];
  const chart = numbers.find((c) => c.name === picked) ?? numbers[0];
  const names = data?.cols.find((c) => !c.number)?.cells;
  const values = chart?.cells.map((v) => (isNumber(v) ? Number(v) : null)) ?? [];
  const known = values.filter((v) => v !== null), top = Math.max(1, ...known);
  const average = known.reduce((a, v) => a + v, 0) / known.length;

  return (
    <div className="csv">
      <div className="csv-bar">
        {Object.keys(FILES).map((name) => (
          <button type="button" key={name} aria-pressed={file === name} onClick={() => { setFile(name); setText(FILES[name]); setBuilt(false); setPicked(null); }}>{name}</button>
        ))}
        <span className="sample-tag">Sample data</span>
      </div>

      {built ? (
        <div className="csv-board">
          <dl className="csv-tiles">
            <div><dt>Rows</dt><dd>{data.rows}</dd></div>
            <div><dt>Cells skipped</dt><dd>{data.skipped}</dd></div>
            <div><dt>{chart ? `Average ${chart.name}` : 'Average'}</dt><dd>{chart ? short(average) : 'n/a'}</dd></div>
          </dl>
          {chart ? (
            <ul className="csv-chart" key={chart.name} aria-label={`${chart.name}, one bar for each row`}>
              {values.map((v, i) => (
                <li key={i} style={{ '--n': i }}>
                  <b>{v === null ? 'gap' : short(v)}</b>
                  <i style={{ height: `${v === null ? 0 : Math.max(0, v / top) * 70}%` }} />
                  <span>{names?.[i] || i + 1}</span>
                </li>
              ))}
            </ul>
          ) : <p className="csv-chart csv-none">No number columns in there yet. Go back and add one.</p>}
        </div>
      ) : (
        <textarea aria-label="The CSV file, you can edit it" value={text} onChange={(e) => setText(e.target.value)} spellCheck="false" maxLength={600} />
      )}

      <div className="csv-bar">
        <button type="button" className="csv-go" onClick={() => setBuilt(!built)}>{built ? 'Back to the file' : 'Build the dashboard'}</button>
        {numbers.map((c) => <button type="button" key={c.name} aria-pressed={c === chart} onClick={() => setPicked(c.name)}>{c.name}</button>)}
        {!built && <span>Change anything you like first.</span>}
      </div>
    </div>
  );
}
