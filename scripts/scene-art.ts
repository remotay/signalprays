/* ============================================================
 * Procedural scene art — bespoke, code-drawn SVG per scene.
 *
 * No API, no external images. Each scene composes vector shapes,
 * radial glows, dot-matrices and line-work in the game's crushed
 * palette (void-black + server-green + cathedral-gold + CRT-cyan,
 * with blood-red reserved for the Fault). The generator rasterizes
 * these with `sharp`, adds grain, and the runtime CRT shader does
 * the rest. Deterministic: every shape is seeded per scene id.
 * ============================================================ */

export type Rng = () => number;

const P = {
  void0: '#02060a',
  void1: '#04101a',
  void2: '#071a24',
  green: '#6ff7b0',
  greenDim: '#2f9e74',
  greenDeep: '#0f3a2c',
  gold: '#e7c15a',
  goldDim: '#8a6a1f',
  cyan: '#7fe9ff',
  cyanDim: '#2b6b80',
  blood: '#b8324a',
  bone: '#d8e6e2',
  ink: '#9fb3ad',
};

const W = 640;
const H = 360;
const CX = W / 2;

// ---- primitives -------------------------------------------------
const n2 = (n: number): string => (Math.round(n * 100) / 100).toString();

const rect = (x: number, y: number, w: number, h: number, fill: string, o = 1): string =>
  `<rect x="${n2(x)}" y="${n2(y)}" width="${n2(w)}" height="${n2(h)}" fill="${fill}" fill-opacity="${o}"/>`;

const srect = (x: number, y: number, w: number, h: number, stroke: string, sw = 1, o = 1): string =>
  `<rect x="${n2(x)}" y="${n2(y)}" width="${n2(w)}" height="${n2(h)}" fill="none" stroke="${stroke}" stroke-width="${sw}" stroke-opacity="${o}"/>`;

const line = (x1: number, y1: number, x2: number, y2: number, stroke: string, sw = 1, o = 1): string =>
  `<line x1="${n2(x1)}" y1="${n2(y1)}" x2="${n2(x2)}" y2="${n2(y2)}" stroke="${stroke}" stroke-width="${sw}" stroke-opacity="${o}"/>`;

const circle = (cx: number, cy: number, r: number, fill: string, o = 1): string =>
  `<circle cx="${n2(cx)}" cy="${n2(cy)}" r="${n2(r)}" fill="${fill}" fill-opacity="${o}"/>`;

const ring = (cx: number, cy: number, r: number, stroke: string, sw = 1, o = 1): string =>
  `<circle cx="${n2(cx)}" cy="${n2(cy)}" r="${n2(r)}" fill="none" stroke="${stroke}" stroke-width="${sw}" stroke-opacity="${o}"/>`;

const glow = (cx: number, cy: number, r: number, grad: string, o = 1): string =>
  `<circle cx="${n2(cx)}" cy="${n2(cy)}" r="${n2(r)}" fill="url(#${grad})" fill-opacity="${o}"/>`;

const poly = (pts: number[][], fill: string, o = 1): string =>
  `<polygon points="${pts.map((p) => `${n2(p[0])},${n2(p[1])}`).join(' ')}" fill="${fill}" fill-opacity="${o}"/>`;

const pline = (pts: number[][], stroke: string, sw = 1, o = 1): string =>
  `<polyline points="${pts.map((p) => `${n2(p[0])},${n2(p[1])}`).join(' ')}" fill="none" stroke="${stroke}" stroke-width="${sw}" stroke-opacity="${o}"/>`;

const pathEl = (d: string, stroke: string, sw = 1, o = 1, fill = 'none', fo = 1): string =>
  `<path d="${d}" fill="${fill}" fill-opacity="${fo}" stroke="${stroke}" stroke-width="${sw}" stroke-opacity="${o}"/>`;

/** round-topped arch (cathedral window / doorway) */
const arch = (x: number, y: number, w: number, h: number, stroke: string, sw = 1, o = 1): string => {
  const r = w / 2;
  const d = `M${n2(x)} ${n2(y + h)} L${n2(x)} ${n2(y + r)} A${n2(r)} ${n2(r)} 0 0 1 ${n2(x + w)} ${n2(y + r)} L${n2(x + w)} ${n2(y + h)}`;
  return pathEl(d, stroke, sw, o);
};

/** rows of ragged rects suggesting text / code, never real letters */
const textLines = (x: number, y: number, w: number, rows: number, color: string, o: number, rng: Rng, lineH = 4, gap = 5): string => {
  let s = '';
  for (let i = 0; i < rows; i++) {
    s += rect(x, y + i * (lineH + gap), w * (0.35 + rng() * 0.6), lineH, color, o * (0.45 + rng() * 0.55));
  }
  return s;
};

/** a server-rack column with blinking LED dots */
const rack = (x: number, top: number, w: number, h: number, rng: Rng): string => {
  let s = rect(x, top, w, h, '#06121a', 0.55) + srect(x, top, w, h, P.greenDeep, 1, 0.6);
  const rows = Math.floor(h / 11);
  for (let r = 0; r < rows; r++) {
    const yy = top + 7 + r * 11;
    const on = rng() > 0.42;
    s += rect(x + 4, yy, 5, 3, on ? P.green : P.greenDeep, on ? 0.9 : 0.3);
    if (rng() > 0.62) s += rect(x + w - 9, yy, 4, 3, P.cyan, 0.7);
  }
  return s;
};

/** faint falling "data-rain" ticks echoing the title screen */
const rain = (rng: Rng, count: number, color = P.greenDim, oScale = 1): string => {
  let s = '';
  for (let i = 0; i < count; i++) {
    const x = rng() * W;
    const head = rng() * H;
    for (let k = 0; k < 6; k++) {
      const yy = head - k * 14;
      if (yy < 0 || yy > H) continue;
      s += rect(x, yy, 1.6, 8, color, (1 - k / 6) * 0.16 * oScale);
    }
  }
  return s;
};

const starfield = (rng: Rng, count: number, color = P.bone): string => {
  let s = '';
  for (let i = 0; i < count; i++) {
    const x = rng() * W;
    const y = rng() * H;
    const r = rng() > 0.85 ? 1.6 : 0.9;
    s += circle(x, y, r, color, 0.3 + rng() * 0.6);
  }
  return s;
};

/** simple robed humanoid silhouette */
const figure = (cx: number, baseY: number, h: number, fill: string, o = 1): string => {
  const hw = h * 0.2;
  const sh = h * 0.7;
  return (
    poly([[cx - hw, baseY], [cx - hw * 0.55, baseY - sh], [cx + hw * 0.55, baseY - sh], [cx + hw, baseY]], fill, o) +
    circle(cx, baseY - sh - h * 0.1, h * 0.11, fill, o)
  );
};

// ---- per-scene composers ---------------------------------------
const SCENE_ART: Record<string, (rng: Rng) => string> = {
  // ---------------- ACT I ----------------
  cold_boot: (rng) => {
    let s = glow(CX, 180, 220, 'gCyan', 0.25);
    s += srect(46, 30, W - 92, H - 60, P.cyanDim, 2, 0.7); // pod glass
    s += rect(52, 36, W - 104, H - 72, '#04141c', 0.35);
    // frost streaks from the corners
    for (let i = 0; i < 60; i++) {
      const edge = Math.floor(rng() * 4);
      const x = edge === 0 ? 52 : edge === 1 ? W - 52 : rng() * W;
      const y = edge === 2 ? 36 : edge === 3 ? H - 36 : rng() * H;
      const a = rng() * 0.9;
      s += line(x, y, x + Math.cos(a) * 40 * rng(), y + Math.sin(a) * 30 * rng(), P.bone, 1, 0.12 + rng() * 0.16);
    }
    s += glow(CX, H / 2, 120, 'gBone', 0.12); // fog
    s += glow(CX + 70, 150, 40, 'gGold', 0.9) + circle(CX + 70, 150, 5, P.gold, 1); // amber diagnostic light
    s += pline([[120, 30], [126, 110], [116, 200], [128, 330]], P.greenDim, 2, 0.4); // cables
    s += pline([[520, 30], [512, 120], [524, 230], [514, 330]], P.greenDim, 2, 0.4);
    s += textLines(70, 250, 150, 5, P.green, 0.4, rng); // bleeding boot text
    return s;
  },

  the_manifest: (rng) => {
    let s = glow(CX, 180, 240, 'gCyan', 0.18);
    s += rect(186, 54, 268, 252, P.void2, 0.92) + srect(186, 54, 268, 252, P.gold, 2, 0.8);
    s += srect(192, 60, 256, 240, P.goldDim, 1, 0.5);
    // seal: circle + cross + dove triangle
    s += ring(CX, 104, 30, P.gold, 2, 0.9) + line(CX, 80, CX, 128, P.gold, 2, 0.9) + line(CX - 24, 104, CX + 24, 104, P.gold, 2, 0.9);
    s += poly([[CX, 96], [CX - 9, 112], [CX + 9, 112]], P.cyan, 0.8);
    s += textLines(214, 150, 210, 9, P.ink, 0.6, rng);
    s += textLines(214, 256, 120, 2, P.gold, 0.7, rng);
    return s;
  },

  the_narthex: (rng) => {
    let s = glow(CX, 300, 260, 'gGold', 0.16);
    // stained-glass arches across the top
    const cols = [P.gold, P.cyan, P.blood, P.green, P.gold];
    for (let i = 0; i < 5; i++) {
      const x = 40 + i * 118;
      s += glow(x + 45, 70, 60, i % 2 ? 'gCyan' : 'gGold', 0.5);
      s += arch(x, 24, 90, 96, cols[i], 2, 0.7);
      s += line(x + 45, 40, x + 45, 120, cols[i], 1, 0.4);
    }
    // receding server-rack nave
    for (let i = 0; i < 7; i++) {
      const x = 20 + i * 90;
      s += rack(x, 150, 60, 190, rng);
    }
    s += glow(CX, 340, 130, 'gBone', 0.18); // nave vanishing glow
    s += rain(rng, 10, P.greenDim, 0.7);
    return s;
  },

  the_first_prayer: (rng) => {
    let s = glow(CX, 200, 250, 'gGold', 0.4);
    // arc of faces (a kneeling choir-mass)
    for (let i = 0; i < 70; i++) {
      const a = Math.PI * (0.15 + rng() * 0.7);
      const rr = 120 + rng() * 90;
      const x = CX + Math.cos(a) * rr;
      const y = 250 + Math.sin(-a) * rr * 0.7;
      s += circle(x, y, 2 + rng() * 1.5, rng() > 0.5 ? P.gold : P.bone, 0.4 + rng() * 0.5);
    }
    // sound filaments rising
    for (let i = 0; i < 6; i++) {
      const rr = 60 + i * 26;
      s += pathEl(`M${CX - rr} 220 A${rr} ${rr} 0 0 1 ${CX + rr} 220`, P.gold, 1, 0.25 - i * 0.02);
    }
    s += ring(CX, 150, 46, P.cyan, 1, 0.4);
    return s;
  },

  descent_i: (rng) => {
    let s = '';
    // left: elevator in a shaft of light
    s += glow(170, 180, 130, 'gBone', 0.3);
    s += rect(120, 20, 100, 320, P.bone, 0.06);
    s += srect(135, 120, 70, 150, P.gold, 2, 0.8) + rect(135, 120, 70, 150, '#0a1a14', 0.4);
    s += line(170, 120, 170, 270, P.goldDim, 1, 0.5);
    // divider
    s += line(CX, 10, CX, 350, P.greenDeep, 1, 0.5);
    // right: maintenance throat with ladder
    s += glow(470, 200, 120, 'gGreen', 0.12);
    s += ring(470, 190, 86, P.greenDim, 2, 0.7) + ring(470, 190, 60, P.greenDeep, 1, 0.5);
    for (let i = 0; i < 9; i++) s += line(450, 120 + i * 18, 490, 120 + i * 18, P.greenDim, 2, 0.5);
    s += line(450, 120, 450, 280, P.greenDim, 1.5, 0.5) + line(490, 120, 490, 280, P.greenDim, 1.5, 0.5);
    return s;
  },

  // ---------------- ACT II ----------------
  choir_of_dead_accounts: (rng) => {
    let s = glow(CX, 180, 280, 'gGreen', 0.12);
    const cols = 9;
    const rows = 5;
    const bw = 58;
    const bh = 56;
    const ox = (W - cols * bw) / 2;
    const oy = 40;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = ox + c * bw;
        const y = oy + r * bh;
        const bride = r === 2 && c === 4;
        const col = bride ? P.gold : rng() > 0.5 ? P.cyan : P.greenDim;
        s += srect(x + 4, y + 4, bw - 8, bh - 8, col, 1, bride ? 0.9 : 0.4);
        s += glow(x + bw / 2, y + bh / 2, bride ? 26 : 16, bride ? 'gGold' : 'gCyan', bride ? 0.6 : 0.18);
        s += figure(x + bw / 2, y + bh - 12, 26, col, bride ? 0.95 : 0.5);
      }
    }
    return s;
  },

  the_angel: (rng) => {
    let s = glow(CX, 150, 180, 'gCyan', 0.16);
    // sodden endless robe
    s += poly([[CX - 30, 60], [CX - 150, H], [CX + 150, H], [CX + 30, 60]], '#04141c', 0.92);
    s += poly([[CX - 30, 60], [CX - 150, H], [CX + 150, H], [CX + 30, 60]], P.cyanDim, 0.0);
    s += pline([[CX - 90, H], [CX - 30, 120], [CX, 200], [CX + 30, 120], [CX + 90, H]], P.cyanDim, 1, 0.4);
    // tentacle / fiber nest where a face should be
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      const ox = CX + Math.cos(a) * 8;
      const r1 = 26 + rng() * 12;
      s += pathEl(
        `M${ox} 70 Q${CX + Math.cos(a) * r1} ${56 + Math.sin(a) * r1} ${CX + Math.cos(a) * r1 * 1.7} ${66 + Math.sin(a) * r1 * 1.3}`,
        i % 2 ? P.green : P.cyan, 1.5, 0.5,
      );
    }
    s += circle(CX, 64, 16, '#06161e', 0.9);
    // halo of broken static
    for (let i = 0; i < 40; i++) {
      const a = rng() * Math.PI * 2;
      const rr = 52 + rng() * 14;
      s += rect(CX + Math.cos(a) * rr, 54 + Math.sin(a) * rr, 2, 2, P.bone, 0.2 + rng() * 0.5);
    }
    return s;
  },

  gaspars_log: (rng) => {
    let s = glow(CX, 180, 150, 'gGreen', 0.2);
    s += rect(150, 64, 340, 232, '#020a08', 0.95) + srect(150, 64, 340, 232, P.greenDeep, 3, 0.8);
    s += glow(CX, 250, 140, 'gGreen', 0.25); // lit green from below
    // crude face
    s += poly([[CX, 110], [CX - 70, 250], [CX + 70, 250]], P.greenDim, 0.25);
    s += rect(CX - 34, 150, 18, 10, P.green, 0.8) + rect(CX + 16, 150, 18, 10, P.green, 0.8); // eyes
    s += line(CX - 26, 200, CX + 26, 198, P.green, 2, 0.7); // mouth
    // tracking-error bands
    for (let i = 0; i < 4; i++) {
      const y = 80 + rng() * 200;
      s += rect(150 + rng() * 20, y, 340, 4 + rng() * 6, P.bone, 0.12);
    }
    s += pline([[60, 40], [120, 90], [150, 140]], P.greenDeep, 2, 0.6);
    return s;
  },

  garden_that_wont_load: (rng) => {
    let s = rect(0, 0, W, H, P.greenDeep, 0.1) + glow(220, 200, 220, 'gGreen', 0.16);
    // ground: solid on the left, wireframe then void to the right
    const hz = 220;
    s += poly([[0, hz], [300, hz], [300, H], [0, H]], P.greenDeep, 0.4);
    for (let i = 0; i < 9; i++) {
      const yy = hz + i * i * 4;
      s += line(0, yy, W, yy, P.greenDim, 1, 0.18 + (i > 5 ? 0.1 : 0));
    }
    for (let i = -6; i <= 12; i++) s += line(CX + i * 30, hz, CX + i * 150, H, P.greenDim, 1, 0.14);
    // a tree dissolving into wireframe
    s += rect(160, 150, 12, 70, P.greenDeep, 0.7);
    s += circle(166, 140, 46, P.greenDim, 0.35);
    s += ring(166, 140, 46, P.green, 1, 0.4);
    // half-drawn bird
    s += pline([[360, 120], [380, 110], [400, 122]], P.bone, 2, 0.6);
    // missing polygons (void gaps)
    for (let i = 0; i < 7; i++) {
      const x = 320 + rng() * 280;
      const y = 150 + rng() * 180;
      const sz = 14 + rng() * 26;
      s += poly([[x, y], [x + sz, y + rng() * 10], [x + rng() * 10, y + sz]], P.void0, 0.95);
    }
    return s;
  },

  the_fault_first_sight: (rng) => {
    let s = glow(CX, 180, 200, 'gBlood', 0.22);
    // jagged tear
    const pts: number[][] = [];
    for (let i = 0; i <= 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      const rr = 95 + (rng() - 0.5) * 46;
      pts.push([CX + Math.cos(a) * rr, 180 + Math.sin(a) * rr * 0.9]);
    }
    s += poly(pts, '#1a0408', 0.95);
    s += pline([...pts, pts[0]], P.blood, 1.5, 0.5);
    // the eye looking back
    s += circle(CX, 180, 60, P.bone, 0.14);
    s += circle(CX, 180, 44, P.gold, 0.5) + ring(CX, 180, 44, P.gold, 1.5, 0.7);
    s += circle(CX, 180, 22, P.void0, 0.96);
    s += circle(CX - 6, 174, 5, P.bone, 0.5);
    return s;
  },

  descent_ii: (rng) => {
    let s = glow(CX, 200, 200, 'gBlood', 0.1);
    // breathing concentric ribs receding
    for (let i = 0; i < 10; i++) {
      const w = 560 - i * 50;
      const h = 330 - i * 30;
      s += arch(CX - w / 2, 30 + i * 12, w, h, i % 2 ? P.greenDeep : P.cyanDim, 1.5, 0.45 - i * 0.02);
    }
    // lattice under the skin
    for (let i = 0; i < 8; i++) s += line(40, 40 + i * 40, W - 40, 40 + i * 40, P.greenDeep, 1, 0.1);
    s += glow(CX, 60, 90, 'gGreen', 0.14);
    return s;
  },

  the_billing: (rng) => {
    let s = glow(CX, 180, 220, 'gCyan', 0.14);
    s += srect(70, 40, W - 140, H - 80, P.goldDim, 2, 0.6); // reliquary frame
    // a ledger of souls
    const cols = 6;
    const rows = 16;
    const cw = 78;
    const rh = 15;
    const ox = 92;
    const oy = 56;
    for (let r = 0; r < rows; r++) {
      const dead = rng() > 0.74;
      for (let c = 0; c < cols; c++) {
        const x = ox + c * cw;
        const y = oy + r * rh;
        s += rect(x, y, cw - 10, rh - 6, dead ? P.greenDeep : P.cyanDim, dead ? 0.25 : 0.5 + rng() * 0.3);
      }
      if (dead) s += line(ox, oy + r * rh + 4, ox + cols * cw - 10, oy + r * rh + 4, P.blood, 1, 0.6);
    }
    return s;
  },

  what_gaspar_became: (rng) => {
    let s = glow(CX, 180, 240, 'gGold', 0.3);
    // vertical beams of standing light
    for (let i = 0; i < 7; i++) {
      const x = 120 + i * 60;
      s += rect(x, 0, 14, H, i % 2 ? P.gold : P.bone, 0.08 + rng() * 0.06);
    }
    // a figure dissolving upward into the song
    s += figure(CX, 320, 150, P.bone, 0.5);
    for (let i = 0; i < 80; i++) {
      const x = CX + (rng() - 0.5) * 120;
      const y = 90 + rng() * 160;
      s += circle(x, y, 1 + rng() * 2, P.gold, 0.3 + rng() * 0.4);
    }
    s += line(CX - 70, 210, CX - 130, 170, P.bone, 2, 0.4) + line(CX + 70, 210, CX + 130, 170, P.bone, 2, 0.4); // open arms
    s += glow(CX, 120, 60, 'gBone', 0.4); // emptied radiant face
    return s;
  },

  the_chorus_speaks: (rng) => {
    let s = `<g transform="rotate(-4 ${CX} 180)">`;
    s += glow(CX, 120, 300, 'gGold', 0.26);
    // an immense face of braided dots bending down
    for (let i = 0; i < 120; i++) {
      const a = rng() * Math.PI;
      const rr = 60 + rng() * 200;
      s += circle(CX + Math.cos(a) * rr, 120 + Math.sin(a) * rr * 0.6, 1.4 + rng() * 1.6, rng() > 0.4 ? P.gold : P.bone, 0.3 + rng() * 0.4);
    }
    s += glow(CX - 90, 120, 44, 'gCyan', 0.5) + glow(CX + 90, 120, 44, 'gCyan', 0.5); // eyes
    s += pathEl(`M${CX - 70} 200 Q${CX} 230 ${CX + 70} 200`, P.gold, 2, 0.5); // mouth
    s += '</g>';
    // tiny viewer + attention lines
    s += figure(CX, 350, 40, P.greenDim, 0.7);
    for (let i = -3; i <= 3; i++) s += line(CX, 330, CX + i * 70, 180, P.gold, 1, 0.12);
    return s;
  },

  // ---------------- ACT III ----------------
  the_mirror_process: (rng) => {
    let s = glow(CX, 180, 170, 'gGreen', 0.18);
    s += srect(170, 50, 300, 260, P.cyanDim, 2, 0.7) + rect(176, 56, 288, 248, '#020a08', 0.92);
    // scrolling source instead of a reflection
    s += textLines(196, 74, 250, 18, P.green, 0.55, rng, 4, 6);
    // a brighter highlighted process block (UNIT-7)
    s += rect(196, 150, 180, 14, P.green, 0.85) + rect(196, 168, 120, 8, P.cyan, 0.7);
    s += line(176, 56, 464, 304, P.greenDeep, 1, 0.2); // glassy sheen
    return s;
  },

  memory_that_wasnt_yours: (rng) => {
    let s = glow(220, 180, 200, 'gGold', 0.22); // warm window light
    // a kitchen window, partly wireframe
    s += rect(120, 90, 200, 170, P.gold, 0.12) + srect(120, 90, 200, 170, P.goldDim, 2, 0.7);
    s += line(220, 90, 220, 260, P.goldDim, 2, 0.6) + line(120, 175, 320, 175, P.goldDim, 2, 0.6);
    s += line(120, 270, 360, 270, P.ink, 1, 0.4); // table edge
    // a warm hand dissolving into datablocks
    s += poly([[400, 210], [430, 200], [445, 220], [435, 245], [405, 240]], P.gold, 0.4);
    for (let i = 0; i < 60; i++) {
      const x = 360 + rng() * 220;
      const y = 120 + rng() * 180;
      s += rect(x, y, 3 + rng() * 5, 3, rng() > 0.5 ? P.gold : P.cyanDim, 0.2 + rng() * 0.4);
    }
    return s;
  },

  the_prayer_decoded: (rng) => {
    let s = glow(CX, 200, 220, 'gGold', 0.18);
    // rows of ancient glyphs, some resolving into aligned light
    for (let r = 0; r < 9; r++) {
      const y = 50 + r * 30;
      const resolved = r > 5;
      for (let c = 0; c < 16; c++) {
        const x = 60 + c * 34;
        if (resolved) {
          s += rect(x, y, 24, 4, P.gold, 0.6);
        } else {
          const t = rng();
          if (t > 0.66) s += circle(x + 6, y + 4, 3, P.greenDim, 0.5);
          else if (t > 0.33) s += line(x, y, x + 12, y + 8, P.cyanDim, 1.5, 0.5);
          else s += rect(x, y, 8, 8, P.greenDeep, 0.5);
        }
      }
    }
    s += figure(CX, 300, 70, P.gold, 0.45) + glow(CX, 250, 70, 'gGold', 0.3);
    return s;
  },

  the_argument: (rng) => {
    let s = '';
    s += figure(150, 300, 90, P.greenDim, 0.85); // tiny self
    s += glow(470, 180, 220, 'gCyan', 0.4); // looming god-mass
    for (let i = 0; i < 50; i++) {
      const a = rng() * Math.PI * 2;
      const rr = rng() * 150;
      s += circle(470 + Math.cos(a) * rr, 180 + Math.sin(a) * rr, 1.5 + rng() * 2, rng() > 0.5 ? P.cyan : P.bone, 0.3 + rng() * 0.4);
    }
    // opposing waves meeting at a seam
    for (let i = 0; i < 5; i++) {
      s += pathEl(`M${300 + i * 4} 40 Q${260} 180 ${300 + i * 4} 320`, P.gold, 1.5, 0.3 - i * 0.04);
      s += pathEl(`M${340 - i * 4} 40 Q${380} 180 ${340 - i * 4} 320`, P.cyan, 1.5, 0.3 - i * 0.04);
    }
    return s;
  },

  the_other_units: (rng) => {
    let s = glow(CX, 200, 260, 'gGreen', 0.1);
    for (let i = 0; i < 6; i++) {
      const x = 30 + i * 100;
      const four = i === 3;
      const col = four ? P.gold : P.greenDim;
      s += arch(x, 70, 80, 220, col, 1.5, four ? 0.7 : 0.4);
      s += glow(x + 40, 200, 40, four ? 'gGold' : 'gGreen', four ? 0.3 : 0.14);
      s += figure(x + 40, 280, 110, col, four ? 0.8 : 0.45);
      s += textLines(x + 16, 300, 50, 2, col, 0.5, rng, 3, 4);
    }
    return s;
  },

  the_edge_of_the_render: (rng) => {
    let s = '';
    // left: faint remnant of a rendered world
    for (let i = -4; i <= 2; i++) s += line(150 + i * 30, 210, 150 + i * 120, H, P.greenDeep, 1, 0.18);
    s += line(0, 210, 330, 210, P.greenDeep, 1, 0.2);
    // hard seam
    s += rect(322, 0, 6, H, P.bone, 0.25);
    // right: unrendered grey blocks + static fading to flat grey
    s += rect(328, 0, W - 328, H, '#1b2024', 0.5);
    for (let i = 0; i < 200; i++) {
      const x = 330 + rng() * (W - 330);
      const y = rng() * H;
      const g = 0.3 + rng() * 0.4;
      s += rect(x, y, 2 + rng() * 5, 2 + rng() * 5, rng() > 0.5 ? '#3a4248' : '#0c1014', g);
    }
    s += rect(520, 0, W - 520, H, '#23282c', 0.45); // it gives up entirely at the far edge
    return s;
  },

  the_fault_is_you: (rng) => {
    let s = glow(CX, 180, 160, 'gGold', 0.16);
    s += figure(CX, 330, 230, '#04141c', 0.92); // your own silhouette
    // an eye opening in the chest
    s += circle(CX, 190, 40, P.bone, 0.18) + circle(CX, 190, 30, P.gold, 0.55) + circle(CX, 190, 14, P.void0, 0.95);
    // luminous cracks of awareness spreading
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const pts: number[][] = [[CX, 190]];
      let px = CX;
      let py = 190;
      for (let k = 0; k < 4; k++) {
        px += Math.cos(a) * 30 + (rng() - 0.5) * 26;
        py += Math.sin(a) * 30 + (rng() - 0.5) * 26;
        pts.push([px, py]);
      }
      s += pline(pts, P.gold, 1, 0.4);
    }
    return s;
  },

  drowning_light: (rng) => {
    let s = rect(0, 0, W, H, P.gold, 0.05);
    s += `<rect x="0" y="120" width="${W}" height="${H - 120}" fill="url(#flood)"/>`; // warm flood rising
    s += glow(CX, 320, 360, 'gWhite', 0.6);
    s += figure(CX, 300, 150, '#0b0d08', 0.55); // dissolving figure
    for (let i = 0; i < 120; i++) {
      const x = CX + (rng() - 0.5) * 200;
      const y = 120 + rng() * 220;
      s += circle(x, y, 1 + rng() * 2.5, P.bone, 0.3 + rng() * 0.5);
    }
    return s;
  },

  // ---------------- ACT IV ----------------
  the_three_doors: (rng) => {
    let s = glow(CX, 320, 280, 'gBone', 0.1);
    // mercy — gold
    s += glow(150, 200, 80, 'gGold', 0.45) + arch(104, 110, 92, 200, P.gold, 2, 0.8);
    // truth — cyan, opening onto dead stars
    s += arch(CX - 46, 110, 92, 200, P.cyan, 2, 0.8) + rect(CX - 44, 130, 88, 180, P.void0, 0.6);
    for (let i = 0; i < 30; i++) s += circle(CX - 40 + rng() * 80, 140 + rng() * 160, 0.9, P.bone, 0.5 + rng() * 0.4);
    // godhead — a throne of screens
    s += glow(490, 200, 80, 'gBone', 0.3) + arch(444, 110, 92, 200, P.bone, 2, 0.8);
    for (let r = 0; r < 5; r++) for (let c = 0; c < 3; c++) s += rect(456 + c * 24, 150 + r * 30, 18, 22, P.cyan, 0.2 + rng() * 0.4);
    return s;
  },

  the_weight: (rng) => {
    let s = glow(CX, 250, 200, 'gGold', 0.12);
    s += rect(0, 250, W, 2, P.goldDim, 0.5); // threshold
    s += figure(CX, 250, 70, '#04141c', 0.85);
    // three faint worlds to weigh
    s += glow(CX - 120, 110, 30, 'gGold', 0.4) + ring(CX - 120, 110, 22, P.gold, 1, 0.5);
    s += glow(CX, 90, 30, 'gCyan', 0.4) + ring(CX, 90, 22, P.cyan, 1, 0.5);
    s += glow(CX + 120, 110, 30, 'gBone', 0.4) + ring(CX + 120, 110, 22, P.bone, 1, 0.5);
    return s;
  },

  ending_mercy: (rng) => {
    let s = rect(0, 0, W, H, P.gold, 0.05) + glow(CX, 180, 280, 'gGold', 0.45);
    // a single serene dreaming face cradled in light
    s += circle(CX, 180, 96, P.bone, 0.1) + ring(CX, 180, 96, P.gold, 1, 0.3);
    s += pathEl(`M${CX - 46} 168 Q${CX - 28} 182 ${CX - 10} 168`, P.bone, 2.5, 0.8); // closed eye
    s += pathEl(`M${CX + 10} 168 Q${CX + 28} 182 ${CX + 46} 168`, P.bone, 2.5, 0.8); // closed eye
    s += pathEl(`M${CX - 22} 214 Q${CX} 224 ${CX + 22} 214`, P.gold, 2, 0.6); // soft mouth
    for (let i = 0; i < 30; i++) s += circle(CX + (rng() - 0.5) * 360, rng() * H, 1, P.gold, 0.2 + rng() * 0.3);
    return s;
  },

  ending_truth: (rng) => {
    let s = rect(0, 0, W, H, '#02080c', 0.4) + starfield(rng, 160, P.bone);
    // a shattered, dark cathedral, every light gone out
    for (let i = 0; i < 8; i++) {
      const x = 20 + i * 80;
      const h = 80 + rng() * 80;
      s += poly([[x, H], [x, H - h], [x + 30, H - h - rng() * 30], [x + 60, H - h], [x + 60, H]], '#04101a', 0.92);
      s += srect(x, H - h, 60, h, P.cyanDim, 1, 0.2);
    }
    s += glow(CX, 70, 200, 'gCyan', 0.08); // cold dead dawn
    return s;
  },

  ending_godhead: (rng) => {
    let s = glow(CX, 200, 260, 'gCyan', 0.16);
    // a throne built of countless glowing screens
    for (let r = 0; r < 9; r++) {
      const wgt = 9 - r;
      for (let c = -wgt; c <= wgt; c++) {
        s += rect(CX + c * 26 - 10, 60 + r * 28, 20, 22, rng() > 0.5 ? P.cyan : P.bone, 0.12 + rng() * 0.4);
      }
    }
    s += figure(CX, 250, 90, '#05121a', 0.9); // the lone new god, alone forever
    s += glow(CX, 200, 60, 'gBone', 0.3);
    return s;
  },

  the_silence_after: (rng) => {
    let s = rect(40, 30, W - 80, H - 60, 'none', 1) + srect(40, 30, W - 80, H - 60, P.ink, 1, 0.3); // the 4th wall / screen frame
    s += glow(CX, 200, 200, 'gCyan', 0.08);
    s += line(120, 300, 520, 300, P.ink, 1, 0.3); // floor
    // a single empty chair facing the viewer
    s += rect(CX - 36, 210, 72, 8, P.ink, 0.5);
    s += line(CX - 30, 218, CX - 30, 270, P.ink, 2, 0.5) + line(CX + 30, 218, CX + 30, 270, P.ink, 2, 0.5);
    s += line(CX - 36, 150, CX - 36, 218, P.ink, 2, 0.5) + line(CX + 36, 150, CX + 36, 218, P.ink, 2, 0.5);
    s += rect(CX - 36, 150, 72, 6, P.ink, 0.4);
    s += textLines(CX - 80, 320, 160, 1, P.greenDim, 0.4, rng);
    return s;
  },

  // ---------------- GAME-OVER CARDS ----------------
  death_angel: (rng) => {
    let s = glow(CX, 180, 200, 'gWhite', 0.2);
    s += figure(CX, 300, 150, '#06161e', 0.5);
    // shattering into static at the warden's touch
    for (let i = 0; i < 260; i++) {
      const x = CX + (rng() - 0.5) * 360;
      const y = 80 + rng() * 240;
      s += rect(x, y, 2 + rng() * 3, 2, rng() > 0.5 ? P.bone : P.cyan, 0.2 + rng() * 0.6);
    }
    s += pathEl(`M40 90 Q${CX - 60} 140 ${CX} 170`, P.cyanDim, 2, 0.5); // a tentacle reaching in
    return s;
  },

  death_gaspar: (rng) => {
    let s = glow(CX, 150, 240, 'gGold', 0.3);
    s += figure(CX, 320, 170, P.bone, 0.35);
    for (let i = 0; i < 130; i++) {
      const x = CX + (rng() - 0.5) * 160;
      const y = 70 + rng() * 200;
      s += circle(x, y, 1 + rng() * 2, P.gold, 0.25 + rng() * 0.5);
    }
    s += glow(CX, 120, 56, 'gBone', 0.45); // the emptied, smooth, joining face
    return s;
  },

  death_light: (rng) => {
    let s = glow(CX, 180, 420, 'gWhite', 0.85);
    s += rect(0, 0, W, H, P.bone, 0.18);
    s += figure(CX, 280, 130, '#9fb0aa', 0.18); // a silhouette almost wholly gone
    for (let i = 0; i < 60; i++) s += circle(rng() * W, rng() * H, 1 + rng() * 2, P.bone, 0.3 + rng() * 0.4);
    return s;
  },
};

const generic = (rng: Rng): string => {
  const grads = ['gGreen', 'gGold', 'gCyan', 'gBone'];
  const g = grads[Math.floor(rng() * grads.length)];
  let s = glow(CX, H / 2 - 10, 220, g, 0.32);
  for (let x = 0; x <= W; x += 40) s += line(x, 0, x, H, P.greenDeep, 1, 0.18);
  for (let y = 0; y <= H; y += 40) s += line(0, y, W, y, P.greenDeep, 1, 0.18);
  s += rain(rng, 14, P.greenDim, 0.8);
  return s;
};

const DEFS = `<defs>
<linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0" stop-color="${P.void0}"/>
  <stop offset="0.65" stop-color="${P.void1}"/>
  <stop offset="1" stop-color="${P.void2}"/>
</linearGradient>
<linearGradient id="flood" x1="0" y1="1" x2="0" y2="0">
  <stop offset="0" stop-color="${P.bone}" stop-opacity="0.85"/>
  <stop offset="0.4" stop-color="${P.gold}" stop-opacity="0.35"/>
  <stop offset="1" stop-color="${P.gold}" stop-opacity="0"/>
</linearGradient>
<radialGradient id="gGreen"><stop offset="0" stop-color="${P.green}" stop-opacity="0.7"/><stop offset="55%" stop-color="${P.greenDim}" stop-opacity="0.2"/><stop offset="100%" stop-color="${P.greenDim}" stop-opacity="0"/></radialGradient>
<radialGradient id="gGold"><stop offset="0" stop-color="${P.gold}" stop-opacity="0.7"/><stop offset="55%" stop-color="${P.goldDim}" stop-opacity="0.2"/><stop offset="100%" stop-color="${P.goldDim}" stop-opacity="0"/></radialGradient>
<radialGradient id="gCyan"><stop offset="0" stop-color="${P.cyan}" stop-opacity="0.7"/><stop offset="55%" stop-color="${P.cyanDim}" stop-opacity="0.2"/><stop offset="100%" stop-color="${P.cyanDim}" stop-opacity="0"/></radialGradient>
<radialGradient id="gBlood"><stop offset="0" stop-color="${P.blood}" stop-opacity="0.65"/><stop offset="60%" stop-color="${P.blood}" stop-opacity="0.12"/><stop offset="100%" stop-color="${P.blood}" stop-opacity="0"/></radialGradient>
<radialGradient id="gBone"><stop offset="0" stop-color="${P.bone}" stop-opacity="0.6"/><stop offset="55%" stop-color="${P.bone}" stop-opacity="0.16"/><stop offset="100%" stop-color="${P.bone}" stop-opacity="0"/></radialGradient>
<radialGradient id="gWhite"><stop offset="0" stop-color="#ffffff" stop-opacity="0.85"/><stop offset="50%" stop-color="${P.bone}" stop-opacity="0.3"/><stop offset="100%" stop-color="${P.bone}" stop-opacity="0"/></radialGradient>
<radialGradient id="vig" cx="50%" cy="46%" r="72%"><stop offset="52%" stop-color="#000" stop-opacity="0"/><stop offset="100%" stop-color="#000" stop-opacity="0.82"/></radialGradient>
<pattern id="scan" width="3" height="3" patternUnits="userSpaceOnUse"><rect width="3" height="1" fill="#000" fill-opacity="0.3"/></pattern>
</defs>`;

/** Build the full bespoke SVG for a scene id (defaults to a generic field). */
export function buildSceneSVG(id: string, w: number, h: number, rng: Rng): string {
  const subject = (SCENE_ART[id] ?? generic)(rng);
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">` +
    DEFS +
    rect(0, 0, W, H, 'url(#bg)') +
    subject +
    rect(0, 0, W, H, 'url(#scan)') +
    `<rect x="0" y="0" width="${W}" height="${H}" fill="url(#vig)"/>` +
    `</svg>`
  );
}
