/* The two knitted sections write where their loose end is, the thread reads it every frame.
   x and y are page pixels, wound is how much yarn sits in the ball, 0 to 1. */
export const loose = {
  hero: { x: 0, y: 0, wound: 0, on: false },
  foot: { x: 0, y: 0, wound: 0, on: false },
};
