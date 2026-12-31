// Precise jumps are not a line or two, so the able one plays what a search through the real rules found (r right, l left, s still, a capital holds jump, each for 7 steps).
export const WAYS = [
  "8r2RrR2r3Ll3R2r10lLR2l16rR5r2R2r",
  "r3R2r2Rr2RL2rRr2l3rL3l2rR3l7rLSRr3R5rRL2l2Ll3RrR6lL3l7L2lLlL2lL4lr",
  "12rR3L2r2R2rR3r2Rr3lr3RrR4r7lL3l2Ll4LlL2rlsr3R2rRr3RLs3LR2L3r3R4Lr2lrR3l3r4R5rlr",
  "4rl4r3lr3lr2RLr2R5rR7rRrRL2l2rR4r9lL2l2L3l2rR7r2Rr3R2r",
  "7rRLSrR5rRrR3rR5rl4LlL2l3rRLSr2LrL8l3LrlLRLRl3r2RLlL3lR3rLS3l4r3RrR6r3R2rR2L2r3R",
  "6r2l2Ll2r2Rr3Rr2R6r2R3r6lL4lrl3LlLR5r5RrRr2Ll3L2l3L2l2L2l3RrR4rlrl3LlR3r2RLlRLRs2LRSLl3LlL3l4L3lLlL4l2r2Rr3Rr4Rr2R2l3L13l2L5l",
  "4r2Rr2RrLlrR2l2rs2RrR2l2RrR3lr2R4rL2l2R4rR2rR3l2r6l5Ll4LrLl2rR2lLRL2lL5l",
  "R2rRrR3r3R5rRrlLl6rR2rlSRS4r3l2LlL3R3r2lL3l3rR2r2lr2l2LlLl3rRr2lLR2LlLl3r2lL2lL2RLSR3Llrl2rR4r2R",
  "3lL2lRrR2r5l2L2lL4lLrlL2l2r3R5r2LR3L4r2lR3lLr3lLrl2L2lr2l3rR4r2Rr4R2rR3r2lL4lLr2LlLRLRL7l",
  "5r2R4rR9rL3lrR4r2sl3r3l2L2lR2Lr6lL2rRr3lLlr2l9rR2r2Rr3R3l2Ll2L3l2L6r4R3rRL13l3L10lR11rR"
];
const ways = WAYS.map((s) => { const out = []; for (const m of s.matchAll(/(\d*)([rlsRLS])/g)) for (let i = 0; i < (Number(m[1]) || 1); i++) out.push(m[2]); return out; });
const does = (k) => ({ move: [/r/i.test(k) ? 1 : /l/i.test(k) ? -1 : 0, 0], jump: k !== k.toLowerCase() ? 1 : 0 });
export const bots = {
  able: (w) => (w.mode === 'play' ? does(ways[w.level][Math.floor(Math.round(w.t * 60) / 7)] ?? 's') : { move: [0, 0], jump: 0 }),
};
