import { useEffect, useRef } from 'react';
import { MOTIFS } from '@/knit/chart';

const COLS = 21, ROWS = 20;

/* A small knitted square, drawn once. */
export default function Swatch({ art, ground, main, second }) {
  const ref = useRef(null);
  useEffect(() => {
    const ctx = ref.current.getContext('2d');
    const w = 16, h = 13, rows = MOTIFS[art];
    ctx.clearRect(0, 0, COLS * w, ROWS * h);
    ctx.fillStyle = `color-mix(in srgb, ${ground} 74%, #0b3b30)`;
    ctx.fillRect(3, 3, COLS * w - 6, ROWS * h - 6);
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const ch = rows[r - 4]?.[c - 3];
        ctx.fillStyle = ch === '#' ? main : ch === 'o' ? second : ground;
        for (const s of [-1, 1]) {
          ctx.beginPath();
          ctx.ellipse((c + 0.5) * w + s * 3.7, (r + 0.5) * h, 3.6, 9.2, s * 0.42, 0, 7);
          ctx.fill();
        }
      }
    }
  }, [art, ground, main, second]);
  return <canvas ref={ref} className="swatch" width={COLS * 16} height={ROWS * 13} aria-hidden="true" />;
}
