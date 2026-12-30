// Runs inside a game's page in a real browser (tools/probe.mjs). Only when its parent asks: opened by itself, the page is just the game.
addEventListener('message', async (m) => {
  if (!m.data?.probe) return;
  const { seconds, robot } = m.data, tell = (d) => parent.postMessage({ probed: true, ...d }, '*'), wait = (ms) => new Promise((ok) => setTimeout(ok, ms)), frame = () => new Promise((ok) => requestAnimationFrame(ok));
  try {
    const from = performance.now(); while (!window.__game || !['title', 'cannot'].includes(window.__game.screen)) { if (performance.now() - from > 60000) throw new Error('No title after a minute'); await wait(20); }
    const g = window.__game, app = g.app, device = app.stage?.renderer?.backend?.device, load = Math.round(performance.now());
    if (g.screen === 'cannot') return tell({ load, errors: [app.data?.why ?? 'It cannot start'] });
    // the title for two seconds, then plays by the robot until the time is up
    const run = async (secs, play) => {
      const gaps = [], slow = [], card = []; let last = await frame(), start = last, seed = 7, asked = false;
      if (play) { app.play({ seed }); g.robot(robot, 3); }
      while (last - start < secs * 1000) {
        const now = await frame(), gap = now - last; last = now;
        if (document.visibilityState !== 'visible') { start += gap; continue; }
        gaps.push(gap); if (gap > 34) slow.push({ at: +((now - start) / 1000).toFixed(1), ms: Math.round(gap) });
        if (device && !asked && gaps.length % 30 === 0) { asked = true; const t = performance.now(); device.queue.onSubmittedWorkDone().then(() => { card.push(performance.now() - t); asked = false; }); }
        if (play && g.screen !== 'play') { app.play({ seed: ++seed }); g.robot(robot, 3); }
      }
      const by = gaps.slice().sort((a, b) => a - b), at = (k) => +(by[Math.min(by.length - 1, Math.floor(by.length * k))] ?? 0).toFixed(1);
      return { fps: +(1000 * gaps.length / gaps.reduce((s, x) => s + x, 0)).toFixed(1), p50: at(0.5), p95: at(0.95), p99: at(0.99), worst: Math.round(by.at(-1) ?? 0), slow, card: +(card.sort((a, b) => a - b)[card.length >> 1] ?? 0).toFixed(1) };
    };
    const title = await run(2, false), play = await run(seconds, true), info = device?.adapterInfo ?? {};
    tell({ load, title, play, sharp: app.sharp, late: (g.late ?? []).slice(0, 12), errors: g.errors, w: innerWidth, h: innerHeight, dpr: devicePixelRatio, card: [info.vendor, info.architecture, info.description].filter(Boolean).join(' ') });
  } catch (e) { tell({ errors: [String(e?.message ?? e)] }); }
});
