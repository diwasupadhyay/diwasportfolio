import { DEEP, stamp } from './chart';

const MEND = 9; // seconds until a pulled stitch has worked itself back in
const PAW = ['#.#', '.#.'];

/* What a cat does to knitting: paw prints that fade and stitches clawed into loops that slowly mend.
   Returns a string that only changes when the picture does. */
export function wear(chart, marks, cell, dt) {
  let now = '';
  for (const p of marks.prints) {
    p.age += dt;
    const worn = p.age > 4;
    now += worn ? 1 : 0;
    stamp(chart, worn ? ['...', '.#.'] : PAW, Math.round(p.x / cell.w) - 1, Math.round(p.y / cell.h) - 1, DEEP);
  }
  for (const s of marks.snags) {
    s.age += dt;
    const pull = Math.max(0, Math.round(31 * Math.min(1, s.age * 9) * (1 - s.age / MEND)));
    const col = Math.round((s.x + 8) / cell.w - 0.5), row = Math.round((s.y + 8) / cell.h - 0.5); // the knitting bleeds 8px past its box
    if (col < 0 || row < 0 || col >= chart.cols || row >= chart.rows) continue;
    const i = row * chart.cols + col;
    chart.cells[i] = (chart.cells[i] & 7) | (Math.max(pull, chart.cells[i] >> 3) << 3);
    now += pull;
  }
  marks.prints = marks.prints.filter((p) => p.age < 5);
  marks.snags = marks.snags.filter((s) => s.age < MEND);
  return `${now} ${marks.prints.length} ${marks.snags.length}`;
}
