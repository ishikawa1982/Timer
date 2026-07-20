/**
 * characters.js — SVG factories for the two protagonists.
 *
 * The art closely follows the antique "Baron" clock from Studio Ghibli's
 * *Whisper of the Heart* (耳をすませば): a winged flower Fairy Princess and a
 * bearded Dwarf King in a star-spangled cloak.
 *
 * Each character is a single <g> whose named sub-parts (via `data-part`) can
 * be targeted by GSAP for idle animation:
 *   arm-front, arm-back, head, hair, wings, eyelid-l, eyelid-r, mouth, blush,
 *   leg-l, leg-r, flower, crown.
 *
 * Drawn in a local space ~120 wide × 220 tall, feet resting at y = 211 so both
 * figures share a common ground line.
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

/**
 * Build the Fairy Princess (妖精の姫).
 * Blonde waves, a rose flower-crown, iridescent dragonfly wings, a green
 * leaf dress, and a mound of blossoms about her feet.
 * @param {string} idPrefix unique prefix to keep gradient ids from clashing
 * @returns {SVGGElement}
 */
export function createFairyPrincess(idPrefix = 'elf') {
  const g = el('g', { class: 'character character--elf', 'data-character': 'elf' });

  const defs = el('defs');
  defs.appendChild(
    el('linearGradient', { id: `${idPrefix}-dress`, x1: '0', y1: '0', x2: '0', y2: '1' }, [
      el('stop', { offset: '0', 'stop-color': '#8fc25a' }),
      el('stop', { offset: '1', 'stop-color': '#4e7d34' }),
    ])
  );
  defs.appendChild(
    el('linearGradient', { id: `${idPrefix}-hair`, x1: '0', y1: '0', x2: '0', y2: '1' }, [
      el('stop', { offset: '0', 'stop-color': '#ffe9a8' }),
      el('stop', { offset: '1', 'stop-color': '#e0b357' }),
    ])
  );
  defs.appendChild(
    el('radialGradient', { id: `${idPrefix}-wing`, cx: '0.3', cy: '0.4', r: '0.9' }, [
      el('stop', { offset: '0', 'stop-color': '#fff0fb', 'stop-opacity': '0.85' }),
      el('stop', { offset: '0.6', 'stop-color': '#f4c6e4', 'stop-opacity': '0.5' }),
      el('stop', { offset: '1', 'stop-color': '#c9a6e6', 'stop-opacity': '0.35' }),
    ])
  );
  g.appendChild(defs);

  // ── Iridescent dragonfly wings (behind everything) ──
  const wings = part(el('g', { style: 'transform-origin:60px 104px' }), 'wings');
  const wingDefs = [
    { t: 'translate(78 92) rotate(32)', rx: 34, ry: 14 },
    { t: 'translate(76 116) rotate(60)', rx: 24, ry: 11 },
    { t: 'translate(42 92) rotate(-32)', rx: 34, ry: 14 },
    { t: 'translate(44 116) rotate(-60)', rx: 24, ry: 11 },
  ];
  for (const w of wingDefs) {
    const wing = el('g', { transform: w.t });
    wing.appendChild(el('ellipse', {
      cx: w.rx, cy: 0, rx: w.rx, ry: w.ry,
      fill: `url(#${idPrefix}-wing)`, stroke: '#e7c86a', 'stroke-width': '0.8',
    }));
    // Gold vein.
    wing.appendChild(el('path', {
      d: `M2 0 q${w.rx} ${-w.ry * 0.4} ${w.rx * 2} 0`,
      fill: 'none', stroke: '#e7c86a', 'stroke-width': '0.6', opacity: '0.6',
    }));
    wings.appendChild(wing);
  }
  g.appendChild(wings);

  // ── Back arm ──
  const armBack = part(el('g', { style: 'transform-origin:52px 100px' }), 'arm-back');
  armBack.appendChild(el('path', {
    d: 'M54 100 q-14 12 -14 34', fill: 'none',
    stroke: '#f2d0a8', 'stroke-width': '7', 'stroke-linecap': 'round',
  }));
  g.appendChild(armBack);

  // ── Legs (slender, bare) ──
  const legL = part(el('g', { style: 'transform-origin:56px 158px' }), 'leg-l');
  legL.appendChild(el('path', { d: 'M56 156 q-4 30 -8 54', fill: 'none', stroke: '#f5ddc0', 'stroke-width': '7', 'stroke-linecap': 'round' }));
  const legR = part(el('g', { style: 'transform-origin:64px 158px' }), 'leg-r');
  legR.appendChild(el('path', { d: 'M64 156 q4 30 8 54', fill: 'none', stroke: '#f5ddc0', 'stroke-width': '7', 'stroke-linecap': 'round' }));
  g.appendChild(legL);
  g.appendChild(legR);

  // ── Green leaf dress ──
  g.appendChild(el('path', {
    d: 'M60 96 C46 108 42 136 46 156 C54 164 66 164 74 156 C78 136 74 108 60 96 Z',
    fill: `url(#${idPrefix}-dress)`, stroke: '#3c6428', 'stroke-width': '1',
  }));
  // Leaf petals along the hem.
  for (let i = 0; i < 5; i++) {
    const x = 46 + i * 7;
    g.appendChild(el('path', { d: `M${x} 150 q3 12 6 0 Z`, fill: '#5a8f3a', stroke: '#3c6428', 'stroke-width': '0.6' }));
  }

  // ── Blossom mound about the hips/feet ──
  const bloom = el('g');
  const blossomColors = ['#ef9ab5', '#d64f5a', '#f2c94c', '#f6b3cd', '#e0789a'];
  const spots = [[46, 150], [74, 150], [50, 160], [70, 162], [60, 166], [42, 158], [78, 156]];
  spots.forEach(([bx, by], i) => {
    bloom.appendChild(el('circle', { cx: bx, cy: by, r: 4.4, fill: blossomColors[i % blossomColors.length] }));
    bloom.appendChild(el('circle', { cx: bx, cy: by, r: 1.6, fill: '#fff3c4' }));
  });
  g.appendChild(bloom);

  // ── Head ──
  const head = part(el('g', { style: 'transform-origin:60px 74px' }), 'head');
  head.appendChild(el('rect', { x: '56', y: '80', width: '8', height: '10', rx: '4', fill: '#f5ddc0' }));
  // Long wavy hair behind.
  head.appendChild(part(el('path', {
    d: 'M40 62 C33 92 38 118 48 134 L55 130 C46 112 46 88 50 66 Z',
    fill: `url(#${idPrefix}-hair)`,
  }), 'hair'));
  head.appendChild(el('path', {
    d: 'M80 62 C87 92 82 118 72 134 L65 130 C74 112 74 88 70 66 Z',
    fill: `url(#${idPrefix}-hair)`,
  }));
  // Face.
  head.appendChild(el('circle', { cx: '60', cy: '64', r: '16', fill: '#f8e6cc' }));
  // Hair top.
  head.appendChild(el('path', {
    d: 'M44 64 C44 46 55 39 60 39 C65 39 76 46 76 64 C71 56 66 54 60 54 C54 54 49 56 44 64 Z',
    fill: `url(#${idPrefix}-hair)`,
  }));
  // Serene eyes + lids.
  head.appendChild(el('path', { d: 'M50 64 q3 3 6 0', fill: 'none', stroke: '#5a4632', 'stroke-width': '1.4', 'stroke-linecap': 'round' }));
  head.appendChild(el('path', { d: 'M64 64 q3 3 6 0', fill: 'none', stroke: '#5a4632', 'stroke-width': '1.4', 'stroke-linecap': 'round' }));
  head.appendChild(part(el('rect', { x: '48', y: '57', width: '9', height: '8', rx: '4', fill: '#f8e6cc', style: 'transform-origin:53px 64px; transform:scaleY(0)' }), 'eyelid-l'));
  head.appendChild(part(el('rect', { x: '63', y: '57', width: '9', height: '8', rx: '4', fill: '#f8e6cc', style: 'transform-origin:67px 64px; transform:scaleY(0)' }), 'eyelid-r'));
  // Blush + smile.
  head.appendChild(part(el('ellipse', { cx: '50', cy: '70', rx: '3', ry: '2', fill: '#f2a6a0', opacity: '0' }), 'blush'));
  head.appendChild(el('ellipse', { cx: '70', cy: '70', rx: '3', ry: '2', fill: '#f2a6a0', opacity: '0', 'data-part': 'blush' }));
  head.appendChild(part(el('path', { d: 'M56 72 q4 3 8 0', fill: 'none', stroke: '#c56a63', 'stroke-width': '1.5', 'stroke-linecap': 'round' }), 'mouth'));
  // Rose flower-crown.
  const crown = part(el('g'), 'crown');
  const roseColors = ['#e76b86', '#d64f5a', '#f2a6c0', '#e0789a', '#f2c94c'];
  for (let i = 0; i < 6; i++) {
    const a = -Math.PI + (i / 5) * Math.PI; // across the top
    const cx = 60 + Math.cos(a) * 17;
    const cy = 50 + Math.sin(a) * 9;
    crown.appendChild(el('circle', { cx: cx.toFixed(1), cy: cy.toFixed(1), r: 4, fill: roseColors[i % roseColors.length] }));
    crown.appendChild(el('circle', { cx: cx.toFixed(1), cy: cy.toFixed(1), r: 1.5, fill: '#fff3c4' }));
  }
  head.appendChild(crown);
  g.appendChild(head);

  // ── Front arm holding a flower (hidden until the gift) ──
  const armFront = part(el('g', { style: 'transform-origin:66px 100px' }), 'arm-front');
  armFront.appendChild(el('path', { d: 'M66 100 q14 12 16 32', fill: 'none', stroke: '#f5ddc0', 'stroke-width': '7', 'stroke-linecap': 'round' }));
  const flower = part(el('g', { style: 'transform-origin:82px 132px; opacity:0' }), 'flower');
  flower.appendChild(el('circle', { cx: '82', cy: '130', r: '4', fill: '#f6c65b' }));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    flower.appendChild(el('circle', { cx: (82 + Math.cos(a) * 5).toFixed(1), cy: (130 + Math.sin(a) * 5).toFixed(1), r: '3.2', fill: '#f4a8c0' }));
  }
  flower.appendChild(el('path', { d: 'M82 134 q-2 8 0 12', fill: 'none', stroke: '#6ea06a', 'stroke-width': '2' }));
  armFront.appendChild(flower);
  g.appendChild(armFront);

  return g;
}

/**
 * Build the Dwarf King (小人の王).
 * A jewelled golden crown over a red cap, a curly brown beard, a gem-set gold
 * collar, and a deep-blue star-spangled cloak trimmed in red and green.
 * @param {string} idPrefix unique prefix for gradient ids
 * @returns {SVGGElement}
 */
export function createDwarfKing(idPrefix = 'dwarf') {
  const g = el('g', { class: 'character character--dwarf', 'data-character': 'dwarf' });

  const defs = el('defs');
  defs.appendChild(
    el('linearGradient', { id: `${idPrefix}-cloak`, x1: '0', y1: '0', x2: '0', y2: '1' }, [
      el('stop', { offset: '0', 'stop-color': '#38549b' }),
      el('stop', { offset: '1', 'stop-color': '#1f2f6b' }),
    ])
  );
  defs.appendChild(
    el('linearGradient', { id: `${idPrefix}-crown`, x1: '0', y1: '0', x2: '0', y2: '1' }, [
      el('stop', { offset: '0', 'stop-color': '#ffe089' }),
      el('stop', { offset: '1', 'stop-color': '#c8912f' }),
    ])
  );
  g.appendChild(defs);

  // ── Star-spangled cloak (behind body) ──
  const cloak = el('g');
  cloak.appendChild(el('path', {
    d: 'M60 104 C34 112 26 152 24 190 C46 202 74 202 96 190 C94 152 86 112 60 104 Z',
    fill: `url(#${idPrefix}-cloak)`, stroke: '#16204a', 'stroke-width': '1.5',
  }));
  // Red + green trim at the hem.
  cloak.appendChild(el('path', { d: 'M25 186 q35 14 70 0 l-2 8 q-33 12 -66 0 Z', fill: '#b83228' }));
  cloak.appendChild(el('path', { d: 'M30 176 q30 10 60 0', fill: 'none', stroke: '#3f7d4a', 'stroke-width': '3' }));
  // Scattered gold stars.
  const stars = [[42, 132], [60, 124], [78, 132], [36, 158], [84, 158], [52, 150], [68, 150], [60, 168]];
  for (const [sx, sy] of stars) {
    cloak.appendChild(el('path', {
      d: `M${sx} ${sy - 3} l1 2 2 0 -1.6 1.4 0.7 2.2 -1.9 -1.3 -1.9 1.3 0.7 -2.2 -1.6 -1.4 2 0 Z`,
      fill: '#f0cf6a',
    }));
  }
  g.appendChild(cloak);

  // ── Back arm ──
  const armBack = part(el('g', { style: 'transform-origin:50px 118px' }), 'arm-back');
  armBack.appendChild(el('path', { d: 'M50 118 q-14 10 -14 30', fill: 'none', stroke: '#2c4488', 'stroke-width': '11', 'stroke-linecap': 'round' }));
  g.appendChild(armBack);

  // ── Stubby legs / boots ──
  const legL = part(el('g', { style: 'transform-origin:52px 182px' }), 'leg-l');
  legL.appendChild(el('path', { d: 'M52 182 l-3 22', fill: 'none', stroke: '#4a3a2a', 'stroke-width': '10', 'stroke-linecap': 'round' }));
  legL.appendChild(el('ellipse', { cx: '48', cy: '210', rx: '9', ry: '5', fill: '#2f2417' }));
  const legR = part(el('g', { style: 'transform-origin:68px 182px' }), 'leg-r');
  legR.appendChild(el('path', { d: 'M68 182 l3 22', fill: 'none', stroke: '#4a3a2a', 'stroke-width': '10', 'stroke-linecap': 'round' }));
  legR.appendChild(el('ellipse', { cx: '72', cy: '210', rx: '9', ry: '5', fill: '#2f2417' }));
  g.appendChild(legL);
  g.appendChild(legR);

  // ── Body (blue robe front) ──
  g.appendChild(el('path', {
    d: 'M60 108 C42 116 38 156 38 186 C50 194 70 194 82 186 C82 156 78 116 60 108 Z',
    fill: `url(#${idPrefix}-cloak)`, stroke: '#16204a', 'stroke-width': '1',
  }));

  // ── Jewelled gold collar ──
  g.appendChild(el('path', { d: 'M42 112 q18 12 36 0 l-3 12 q-15 9 -30 0 Z', fill: `url(#${idPrefix}-crown)`, stroke: '#8a5f1e', 'stroke-width': '1' }));
  [46, 54, 60, 66, 74].forEach((cx) =>
    g.appendChild(el('circle', { cx, cy: 117, r: 2.4, fill: '#eaf6ff', stroke: '#b9c6d6', 'stroke-width': '0.6' }))
  );

  // ── Head ──
  const head = part(el('g', { style: 'transform-origin:60px 84px' }), 'head');
  // Red cap wrapping the head.
  head.appendChild(el('path', { d: 'M42 74 C40 56 50 44 60 44 C70 44 80 56 78 74 C70 66 50 66 42 74 Z', fill: '#b83228', stroke: '#7d1e18', 'stroke-width': '1' }));
  // Face.
  head.appendChild(el('circle', { cx: '60', cy: '76', r: '17', fill: '#eec59a' }));
  // Rosy cheeks.
  head.appendChild(part(el('ellipse', { cx: '49', cy: '82', rx: '3.5', ry: '2.6', fill: '#d98a70', opacity: '0.55' }), 'blush'));
  head.appendChild(el('ellipse', { cx: '71', cy: '82', rx: '3.5', ry: '2.6', fill: '#d98a70', opacity: '0.55', 'data-part': 'blush' }));
  // Kind eyes + lids.
  head.appendChild(el('circle', { cx: '54', cy: '75', r: '2.2', fill: '#3a2a1a' }));
  head.appendChild(el('circle', { cx: '67', cy: '75', r: '2.2', fill: '#3a2a1a' }));
  head.appendChild(part(el('rect', { x: '50', y: '69', width: '8', height: '8', rx: '4', fill: '#eec59a', style: 'transform-origin:54px 75px; transform:scaleY(0)' }), 'eyelid-l'));
  head.appendChild(part(el('rect', { x: '63', y: '69', width: '8', height: '8', rx: '4', fill: '#eec59a', style: 'transform-origin:67px 75px; transform:scaleY(0)' }), 'eyelid-r'));
  // Nose.
  head.appendChild(el('circle', { cx: '60', cy: '82', r: '3.4', fill: '#e0a878' }));
  // Curly brown beard (scalloped) — covers the mouth.
  const beard = part(el('g'), 'mouth');
  beard.appendChild(el('path', {
    d: 'M44 82 C43 104 54 120 60 120 C66 120 77 104 76 82 C69 90 51 90 44 82 Z',
    fill: '#6e4a2a', stroke: '#523415', 'stroke-width': '1',
  }));
  // Curl texture.
  for (let i = 0; i < 6; i++) {
    const cx = 48 + i * 4.6;
    const cy = 92 + (i % 2) * 6;
    beard.appendChild(el('circle', { cx, cy, r: 3.4, fill: '#7d5630', stroke: '#523415', 'stroke-width': '0.5' }));
  }
  head.appendChild(beard);
  // Brown mustache.
  head.appendChild(el('path', { d: 'M52 85 q8 6 16 0', fill: 'none', stroke: '#6e4a2a', 'stroke-width': '4', 'stroke-linecap': 'round' }));

  // Jewelled golden crown.
  const crown = part(el('g'), 'crown');
  crown.appendChild(el('path', {
    d: 'M42 60 L46 46 L52 57 L60 43 L68 57 L74 46 L78 60 C68 54 52 54 42 60 Z',
    fill: `url(#${idPrefix}-crown)`, stroke: '#8a5f1e', 'stroke-width': '1', 'stroke-linejoin': 'round',
  }));
  crown.appendChild(el('circle', { cx: '46', cy: '52', r: '2', fill: '#2ea3a8' }));
  crown.appendChild(el('circle', { cx: '60', cy: '49', r: '2.2', fill: '#cf4a3a' }));
  crown.appendChild(el('circle', { cx: '74', cy: '52', r: '2', fill: '#2ea3a8' }));
  head.appendChild(crown);
  g.appendChild(head);

  // ── Front arm ──
  const armFront = part(el('g', { style: 'transform-origin:70px 118px' }), 'arm-front');
  armFront.appendChild(el('path', { d: 'M70 118 q14 8 14 30', fill: 'none', stroke: '#2c4488', 'stroke-width': '11', 'stroke-linecap': 'round' }));
  g.appendChild(armFront);

  return g;
}
