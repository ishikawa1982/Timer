/**
 * characters.js — SVG factories for the two figures of the karakuri clock.
 *
 * A faithful homage to the antique clock from Studio Ghibli's *Whisper of the
 * Heart* (耳をすませば): the Fairy Princess who lives in the sky, and the
 * Dwarf King who rises from below and gazes up at her — two lovers of
 * different worlds who may never touch.
 *
 * The Princess is drawn full-figure (she hovers, her gown dissolving into a
 * cascade of blossoms). The King is drawn as an upper-body portrait, since he
 * only ever appears framed inside the round window of the dial.
 *
 * Named sub-parts (via `data-part`) drive the animation:
 *   Princess: wings, head, hair, crown, arm-reach, blush, mouth, eyelid-*
 *   King:     head, crown, arm-reach, blush, mouth, eyelid-*
 */

const SVGNS = 'http://www.w3.org/2000/svg';

/** Create an SVG element with attributes and optional children. */
function el(name, attrs = {}, children = []) {
  const node = document.createElementNS(SVGNS, name);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  for (const c of children) node.appendChild(c);
  return node;
}

/** Tag a node with a `data-part` name so animation code can find it. */
function part(node, name) {
  node.setAttribute('data-part', name);
  return node;
}

/** A little rose: layered petals with a bright centre. */
function rose(cx, cy, r, color, core = '#fff3c4') {
  const g = el('g');
  g.appendChild(el('circle', { cx, cy, r: r * 1.15, fill: color, opacity: '0.55' }));
  g.appendChild(el('circle', { cx, cy, r, fill: color }));
  g.appendChild(el('circle', { cx, cy, r: r * 0.4, fill: core }));
  return g;
}

/** A small leaf. */
function leaf(cx, cy, rot, color = '#5a8f3a') {
  return el('path', {
    d: `M${cx} ${cy} q6 -7 0 -16 q-6 9 0 16 Z`,
    fill: color, stroke: '#3c6428', 'stroke-width': '0.5',
    transform: `rotate(${rot} ${cx} ${cy})`,
  });
}

/**
 * Build the Fairy Princess (妖精の姫) — hovering, full figure.
 * Blonde waves under a rose crown, large iridescent dragonfly wings, and a
 * flowing gown that melts into a cascade of blossoms.
 *
 * Local space ~140 wide × 230 tall. Chest anchor at (70, 96).
 * @param {string} idp gradient-id prefix
 * @returns {SVGGElement}
 */
export function createFairyPrincess(idp = 'fairy') {
  const g = el('g', { class: 'character character--fairy', 'data-character': 'fairy' });

  const defs = el('defs');
  defs.appendChild(el('linearGradient', { id: `${idp}-bodice`, x1: '0', y1: '0', x2: '0', y2: '1' }, [
    el('stop', { offset: '0', 'stop-color': '#9ccf6a' }),
    el('stop', { offset: '1', 'stop-color': '#4e7d34' }),
  ]));
  defs.appendChild(el('linearGradient', { id: `${idp}-hair`, x1: '0', y1: '0', x2: '0', y2: '1' }, [
    el('stop', { offset: '0', 'stop-color': '#fff0b8' }),
    el('stop', { offset: '1', 'stop-color': '#dfae54' }),
  ]));
  defs.appendChild(el('radialGradient', { id: `${idp}-wing`, cx: '0.25', cy: '0.4', r: '0.95' }, [
    el('stop', { offset: '0', 'stop-color': '#fff4fb', 'stop-opacity': '0.9' }),
    el('stop', { offset: '0.55', 'stop-color': '#f3c8e6', 'stop-opacity': '0.5' }),
    el('stop', { offset: '1', 'stop-color': '#b9a6ee', 'stop-opacity': '0.32' }),
  ]));
  defs.appendChild(el('linearGradient', { id: `${idp}-skin`, x1: '0', y1: '0', x2: '0', y2: '1' }, [
    el('stop', { offset: '0', 'stop-color': '#fbe7cf' }),
    el('stop', { offset: '1', 'stop-color': '#eeccaa' }),
  ]));
  g.appendChild(defs);

  // ── Large iridescent dragonfly wings (behind everything) ──
  const wings = part(el('g', { style: 'transform-origin:70px 110px' }), 'wings');
  const wingShapes = [
    { t: 'translate(90 96) rotate(24)', rx: 48, ry: 20 },
    { t: 'translate(86 128) rotate(58)', rx: 34, ry: 15 },
    { t: 'translate(50 96) rotate(-24)', rx: 48, ry: 20 },
    { t: 'translate(54 128) rotate(-58)', rx: 34, ry: 15 },
  ];
  for (const w of wingShapes) {
    const wing = el('g', { transform: w.t });
    wing.appendChild(el('ellipse', { cx: w.rx, cy: 0, rx: w.rx, ry: w.ry, fill: `url(#${idp}-wing)`, stroke: '#eecb72', 'stroke-width': '0.8' }));
    // Gold veins.
    wing.appendChild(el('path', { d: `M3 0 q${w.rx} ${-w.ry * 0.5} ${w.rx * 2} 0`, fill: 'none', stroke: '#eecb72', 'stroke-width': '0.6', opacity: '0.55' }));
    wing.appendChild(el('path', { d: `M3 0 q${w.rx} ${w.ry * 0.5} ${w.rx * 2} 0`, fill: 'none', stroke: '#eecb72', 'stroke-width': '0.5', opacity: '0.4' }));
    wings.appendChild(wing);
  }
  g.appendChild(wings);

  // ── Back arm (resting on the cascade) ──
  const armBack = el('g');
  armBack.appendChild(el('path', { d: 'M58 104 q-16 12 -18 34', fill: 'none', stroke: `url(#${idp}-skin)`, 'stroke-width': '7', 'stroke-linecap': 'round' }));
  g.appendChild(armBack);

  // ── Cascade of blossoms forming the gown (widening downward) ──
  const cascade = el('g');
  // Green leafy underlayer.
  cascade.appendChild(el('path', {
    d: 'M70 104 C50 120 44 170 46 210 C58 220 82 220 94 210 C96 170 90 120 70 104 Z',
    fill: `url(#${idp}-bodice)`, stroke: '#3c6428', 'stroke-width': '1',
  }));
  const leafSpots = [[52, 150, -20], [88, 150, 20], [48, 176, -30], [92, 176, 30], [58, 200, -12], [82, 200, 12], [70, 210, 0]];
  for (const [lx, ly, lr] of leafSpots) cascade.appendChild(leaf(lx, ly, lr));
  // Blossoms tumbling down the gown.
  const palette = ['#ef7f9e', '#d64f5a', '#f2c94c', '#f6a8c6', '#e0789a', '#f4b6d0'];
  const blossoms = [[70, 108, 5], [58, 124, 5], [82, 124, 5], [52, 148, 6], [88, 148, 6], [64, 150, 5],
    [76, 150, 5], [48, 174, 6], [92, 174, 6], [60, 178, 6], [80, 178, 6], [54, 200, 6],
    [86, 200, 6], [66, 204, 6], [74, 204, 6], [70, 216, 6]];
  blossoms.forEach(([bx, by, br], i) => cascade.appendChild(rose(bx, by, br, palette[i % palette.length])));
  g.appendChild(cascade);

  // ── Slender torso (bodice) ──
  g.appendChild(el('path', { d: 'M70 78 C60 84 58 100 60 112 C66 116 74 116 80 112 C82 100 80 84 70 78 Z', fill: `url(#${idp}-bodice)`, stroke: '#3c6428', 'stroke-width': '0.8' }));

  // ── Head ──
  const head = part(el('g', { style: 'transform-origin:70px 60px' }), 'head');
  head.appendChild(el('rect', { x: '66', y: '74', width: '8', height: '10', rx: '4', fill: `url(#${idp}-skin)` }));
  // Long wavy hair behind.
  head.appendChild(part(el('path', { d: 'M48 52 C38 88 44 122 56 140 L64 134 C52 112 52 82 58 58 Z', fill: `url(#${idp}-hair)` }), 'hair'));
  head.appendChild(el('path', { d: 'M92 52 C102 88 96 122 84 140 L76 134 C88 112 88 82 82 58 Z', fill: `url(#${idp}-hair)` }));
  // Face.
  head.appendChild(el('circle', { cx: '70', cy: '58', r: '17', fill: `url(#${idp}-skin)` }));
  // Hair top.
  head.appendChild(el('path', { d: 'M52 58 C52 38 63 31 70 31 C77 31 88 38 88 58 C82 49 77 47 70 47 C63 47 58 49 52 58 Z', fill: `url(#${idp}-hair)` }));
  // Serene downcast eyes.
  head.appendChild(el('path', { d: 'M60 59 q3.5 3 7 0', fill: 'none', stroke: '#5a4632', 'stroke-width': '1.4', 'stroke-linecap': 'round' }));
  head.appendChild(el('path', { d: 'M74 59 q3.5 3 7 0', fill: 'none', stroke: '#5a4632', 'stroke-width': '1.4', 'stroke-linecap': 'round' }));
  head.appendChild(part(el('rect', { x: '58', y: '51', width: '10', height: '9', rx: '4.5', fill: '#fbe7cf', style: 'transform-origin:63.5px 59px; transform:scaleY(0)' }), 'eyelid-l'));
  head.appendChild(part(el('rect', { x: '73', y: '51', width: '10', height: '9', rx: '4.5', fill: '#fbe7cf', style: 'transform-origin:78.5px 59px; transform:scaleY(0)' }), 'eyelid-r'));
  head.appendChild(el('path', { d: 'M63 54 q4 -2 7 0', fill: 'none', stroke: '#b98a52', 'stroke-width': '1', 'stroke-linecap': 'round' }));
  head.appendChild(el('path', { d: 'M74 54 q4 -2 7 0', fill: 'none', stroke: '#b98a52', 'stroke-width': '1', 'stroke-linecap': 'round' }));
  head.appendChild(part(el('ellipse', { cx: '60', cy: '65', rx: '3', ry: '2', fill: '#f2a6a0', opacity: '0.35' }), 'blush'));
  head.appendChild(el('ellipse', { cx: '80', cy: '65', rx: '3', ry: '2', fill: '#f2a6a0', opacity: '0.35', 'data-part': 'blush' }));
  head.appendChild(part(el('path', { d: 'M66 67 q4 2.5 8 0', fill: 'none', stroke: '#c56a63', 'stroke-width': '1.4', 'stroke-linecap': 'round' }), 'mouth'));
  // Rose flower-crown.
  const crown = part(el('g'), 'crown');
  for (let i = 0; i < 7; i++) {
    const a = -Math.PI + (i / 6) * Math.PI;
    const cx = 70 + Math.cos(a) * 18;
    const cy = 44 + Math.sin(a) * 10;
    crown.appendChild(rose(+cx.toFixed(1), +cy.toFixed(1), 4, palette[i % palette.length]));
  }
  head.appendChild(crown);
  g.appendChild(head);

  // ── Front arm reaching down toward the King ──
  const armReach = part(el('g', { style: 'transform-origin:78px 104px' }), 'arm-reach');
  armReach.appendChild(el('path', { d: 'M78 102 q18 18 18 44', fill: 'none', stroke: `url(#${idp}-skin)`, 'stroke-width': '7', 'stroke-linecap': 'round' }));
  armReach.appendChild(el('circle', { cx: '96', cy: '148', r: '4.4', fill: '#fbe7cf' })); // open hand
  g.appendChild(armReach);

  return g;
}

/**
 * Build the Dwarf King (小人の王) — an upper-body portrait framed in the
 * round window. A jewelled crown over a red cap, a curly brown beard, a
 * gem-set gold collar, and a deep-blue star-spangled cloak. He gazes upward.
 *
 * Local space ~140 wide × 230 tall. Head/neck anchor at (70, 52).
 * @param {string} idp gradient-id prefix
 * @returns {SVGGElement}
 */
export function createDwarfKing(idp = 'king') {
  const g = el('g', { class: 'character character--king', 'data-character': 'king' });

  const defs = el('defs');
  defs.appendChild(el('linearGradient', { id: `${idp}-cloak`, x1: '0', y1: '0', x2: '0', y2: '1' }, [
    el('stop', { offset: '0', 'stop-color': '#3a58a2' }),
    el('stop', { offset: '1', 'stop-color': '#1d2c66' }),
  ]));
  defs.appendChild(el('linearGradient', { id: `${idp}-gold`, x1: '0', y1: '0', x2: '0', y2: '1' }, [
    el('stop', { offset: '0', 'stop-color': '#ffe089' }),
    el('stop', { offset: '1', 'stop-color': '#c8912f' }),
  ]));
  defs.appendChild(el('linearGradient', { id: `${idp}-skin`, x1: '0', y1: '0', x2: '0', y2: '1' }, [
    el('stop', { offset: '0', 'stop-color': '#f2cea2' }),
    el('stop', { offset: '1', 'stop-color': '#e0aa78' }),
  ]));
  g.appendChild(defs);

  // ── Star-spangled cloak / shoulders (fills the lower porthole) ──
  const cloak = el('g');
  cloak.appendChild(el('path', {
    d: 'M70 118 C36 126 24 168 22 224 L118 224 C116 168 104 126 70 118 Z',
    fill: `url(#${idp}-cloak)`, stroke: '#16204a', 'stroke-width': '1.5',
  }));
  // Red + green trim.
  cloak.appendChild(el('path', { d: 'M30 150 q40 16 80 0', fill: 'none', stroke: '#b83228', 'stroke-width': '5' }));
  cloak.appendChild(el('path', { d: 'M32 162 q38 14 76 0', fill: 'none', stroke: '#3f7d4a', 'stroke-width': '3' }));
  // Gold stars.
  const stars = [[44, 176], [70, 168], [96, 176], [36, 202], [104, 202], [58, 196], [82, 196], [70, 210]];
  for (const [sx, sy] of stars) {
    cloak.appendChild(el('path', {
      d: `M${sx} ${sy - 3.4} l1.1 2.2 2.3 0 -1.8 1.6 0.8 2.4 -2.4 -1.5 -2.4 1.5 0.8 -2.4 -1.8 -1.6 2.3 0 Z`,
      fill: '#f0cf6a',
    }));
  }
  g.appendChild(cloak);

  // ── Reaching arm (raised toward the sky) ──
  const armReach = part(el('g', { style: 'transform-origin:96px 130px' }), 'arm-reach');
  armReach.appendChild(el('path', { d: 'M94 132 q20 -10 26 -34', fill: 'none', stroke: `url(#${idp}-cloak)`, 'stroke-width': '12', 'stroke-linecap': 'round' }));
  armReach.appendChild(el('circle', { cx: '120', cy: '98', r: '6', fill: `url(#${idp}-skin)` })); // open hand
  g.appendChild(armReach);

  // ── Jewelled gold collar ──
  g.appendChild(el('path', { d: 'M46 120 q24 16 48 0 l-4 16 q-20 12 -40 0 Z', fill: `url(#${idp}-gold)`, stroke: '#8a5f1e', 'stroke-width': '1' }));
  [50, 60, 70, 80, 90].forEach((cx) =>
    g.appendChild(el('circle', { cx, cy: 126, r: 3, fill: '#eaf6ff', stroke: '#b9c6d6', 'stroke-width': '0.6' }))
  );

  // ── Head, tilted up in yearning ──
  const head = part(el('g', { style: 'transform-origin:70px 92px', transform: 'rotate(-8 70 92)' }), 'head');
  // Red cap.
  head.appendChild(el('path', { d: 'M48 78 C46 56 58 44 70 44 C82 44 94 56 92 78 C82 68 58 68 48 78 Z', fill: '#b83228', stroke: '#7d1e18', 'stroke-width': '1' }));
  // Face.
  head.appendChild(el('circle', { cx: '70', cy: '80', r: '19', fill: `url(#${idp}-skin)` }));
  head.appendChild(part(el('ellipse', { cx: '58', cy: '86', rx: '4', ry: '3', fill: '#d98a70', opacity: '0.5' }), 'blush'));
  head.appendChild(el('ellipse', { cx: '82', cy: '86', rx: '4', ry: '3', fill: '#d98a70', opacity: '0.5', 'data-part': 'blush' }));
  // Eyes gazing up.
  head.appendChild(el('circle', { cx: '63', cy: '76', r: '2.4', fill: '#3a2a1a' }));
  head.appendChild(el('circle', { cx: '78', cy: '76', r: '2.4', fill: '#3a2a1a' }));
  head.appendChild(part(el('rect', { x: '58', y: '70', width: '9', height: '8', rx: '4', fill: '#efc79a', style: 'transform-origin:63px 76px; transform:scaleY(0)' }), 'eyelid-l'));
  head.appendChild(part(el('rect', { x: '73', y: '70', width: '9', height: '8', rx: '4', fill: '#efc79a', style: 'transform-origin:78px 76px; transform:scaleY(0)' }), 'eyelid-r'));
  // Brows.
  head.appendChild(el('path', { d: 'M58 71 q5 -2 10 1', fill: 'none', stroke: '#6e4a2a', 'stroke-width': '1.6', 'stroke-linecap': 'round' }));
  head.appendChild(el('path', { d: 'M72 72 q5 -3 10 -1', fill: 'none', stroke: '#6e4a2a', 'stroke-width': '1.6', 'stroke-linecap': 'round' }));
  // Nose.
  head.appendChild(el('circle', { cx: '71', cy: '86', r: '3.6', fill: '#dca074' }));
  // Curly brown beard.
  const beard = part(el('g'), 'mouth');
  beard.appendChild(el('path', { d: 'M50 86 C49 112 62 130 70 130 C78 130 91 112 90 86 C82 96 58 96 50 86 Z', fill: '#6e4a2a', stroke: '#523415', 'stroke-width': '1' }));
  for (let i = 0; i < 7; i++) {
    const cx = 55 + i * 4.6;
    const cy = 98 + (i % 2) * 6;
    beard.appendChild(el('circle', { cx, cy, r: 3.6, fill: '#7d5630', stroke: '#523415', 'stroke-width': '0.5' }));
  }
  head.appendChild(beard);
  head.appendChild(el('path', { d: 'M60 89 q10 6 20 0', fill: 'none', stroke: '#6e4a2a', 'stroke-width': '4', 'stroke-linecap': 'round' }));
  // Jewelled crown.
  const crown = part(el('g'), 'crown');
  crown.appendChild(el('path', { d: 'M48 62 L53 46 L60 58 L70 43 L80 58 L87 46 L92 62 C80 55 60 55 48 62 Z', fill: `url(#${idp}-gold)`, stroke: '#8a5f1e', 'stroke-width': '1', 'stroke-linejoin': 'round' }));
  crown.appendChild(el('circle', { cx: '53', cy: '55', r: '2.4', fill: '#2ea3a8' }));
  crown.appendChild(el('circle', { cx: '70', cy: '51', r: '2.6', fill: '#cf4a3a' }));
  crown.appendChild(el('circle', { cx: '87', cy: '55', r: '2.4', fill: '#2ea3a8' }));
  head.appendChild(crown);
  g.appendChild(head);

  return g;
}
