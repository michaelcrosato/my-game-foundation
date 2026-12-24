// The rules: plain data in, plain data out. No page, no pictures, no clock, no Math.random().

export function begin({ rng, n, options, count }) {
  return { me: { x: 0, y: 0 }, done: 0 };
}

export function step(world, { seats, n, dt, t, rng, say, end }) {
  const { x, y } = seats[0].stick('move');
  world.me.x += x * n.speed * dt;
  world.me.y += y * n.speed * dt;
  if (seats[0].pressed('act')) { world.done++; say('act'); }
  if (world.done >= 10) end({ won: true, score: world.done });
}

// Players made of code. They press the same actions a person does, so what they can do a person can.
export const bots = {
  /** Plays to win. */
  able: (world, me, { t }) => ({ act: Math.floor(t * 2) % 2 }),
  /** Plays like a person new to it: late, and not quite where it meant. */
  clumsy: (world, me, { t, rng }) => ({ act: rng.chance(0.02) }),
  /** Plays well, but as if this game's own rule weren't there. It should do worse than able. */
  without: () => ({}),
  idle: () => ({}),
};
