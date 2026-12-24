import { useState } from 'react';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
/* Made-up prices in rupees per quintal, a year and the three months after it. */
const CROPS = {
  Wheat: [2380, 2420, 2290, 2150, 2180, 2230, 2290, 2340, 2390, 2450, 2520, 2560, 2500, 2440, 2300],
  Onion: [2100, 1750, 1420, 1260, 1310, 1520, 1880, 2350, 2900, 3350, 3100, 2600, 2150, 1800, 1450],
  Tomato: [1300, 1150, 1080, 1250, 1700, 2600, 3300, 2700, 1900, 1550, 1750, 1500, 1320, 1180, 1100],
  Potato: [980, 860, 900, 1050, 1200, 1340, 1450, 1540, 1600, 1680, 1590, 1250, 1000, 880, 920],
};
const AHEAD = 3;
const W = 14, H = 100;
const rupees = (n) => `₹${n.toLocaleString('en-IN')}`;

export default function Crop() {
  const [crop, setCrop] = useState('Onion');
  const [month, setMonth] = useState(5);
  const prices = CROPS[crop], low = Math.min(...prices), high = Math.max(...prices);
  const y = (i) => 88 - ((prices[i] - low) / (high - low)) * 76;
  const line = (from, to) => prices.slice(from, to + 1).map((_, k) => `${k ? 'L' : 'M'}${from + k} ${y(from + k)}`).join('');
  const spot = (i) => ({ left: `${(i / W) * 100}%`, top: `${y(i)}%` });

  let best = month;
  for (let i = month + 1; i <= month + AHEAD; i++) if (prices[i] > prices[best]) best = i;
  const gain = Math.round((prices[best] / prices[month] - 1) * 100);
  const wait = gain >= 5; // storing a crop for less than that is not worth it

  return (
    <div className="crop">
      <div className="csv-bar">
        {Object.keys(CROPS).map((name) => <button type="button" key={name} aria-pressed={crop === name} onClick={() => setCrop(name)}>{name}</button>)}
      </div>
      <div className="crop-hint" role="status">
        <strong>{wait ? `Wait for ${MONTHS[best % 12]}` : 'Sell now'}</strong>
        <span>{wait
          ? `${rupees(prices[month])} in ${MONTHS[month]}, about ${gain}% more if you hold on.`
          : `${rupees(prices[month])} in ${MONTHS[month]}. The next three months do not pay enough more.`}</span>
      </div>
      <div className="crop-chart">
        <div className="crop-plot">
          <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true">
            <path d={line(0, month)} />
            <path className="crop-next" d={line(month, month + AHEAD)} />
          </svg>
          {wait && <i className="crop-best" style={spot(best)} />}
          <i className="crop-now" style={spot(month)} />
        </div>
        <input type="range" min="0" max="11" value={month} onChange={(e) => setMonth(Number(e.target.value))} aria-label="Month" aria-valuetext={MONTHS[month]} />
        <div className="crop-months" aria-hidden="true">{prices.map((_, i) => <span key={i} data-now={i === month}>{MONTHS[i % 12][0]}</span>)}</div>
      </div>
      <p className="crop-foot"><span className="sample-tag">Sample prices</span> Drag along the line to change the month.</p>
    </div>
  );
}
