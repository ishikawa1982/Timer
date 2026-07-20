/**
 * characters.js — SVG factories for the two protagonists.
 *
 * Each character is returned as a single <g> whose named sub-parts
 * (via `data-part`) can be targeted by GSAP for idle animation:
 *   arm-front, arm-back, head, hair, eyelid-l, eyelid-r, mouth, blush,
 *   leg-l, leg-r, flower, item.
 *
 * The art is intentionally stylised — soft, rounded, Ghibli-warm — and drawn
 * in a local coordinate space roughly 120 units wide and 220 tall, with the
 * feet resting at y = 210 so both figures share a common ground line.
 */

const SVGNS = 'http://www.w3.org/2000/svg';

/** Small helper to create an SVG element with attributes. */
function el(name, attrs = {}, children = []) {
  const node = document.createElementNS(SVGNS, name);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  for (const c of children) node.appendChild(c);
  return node;
}

/** Give a node a `data-part` name so animation code can find it. */
function part(node, name) {
  node.setAttribute('data-part', name);
  return node;
}

/**
 * Build the Elf Princess.
 * White-and-green flowing gown, long golden hair, slender and graceful.
 * @param {string} idPrefix unique prefix to keep gradient ids from clashing
 * @returns {SVGGElement}
 */
export function createElfPrincess(idPrefix = 'elf') {
  const g = el('g', { class: 'character character--elf', 'data-character': 'elf' });

  const defs = el('defs');
  defs.appendChild(
    el('linearGradient', { id: `${idPrefix}-gown`, x1: '0', y1: '0', x2: '0', y2: '1' }, [
      el('stop', { offset: '0', 'stop-color': '#f6fbf3' }),
      el('stop', { offset: '1', 'stop-color': '#cfe8cf' }),
    ])
  );
  defs.appendChild(
    el('linearGradient', { id: `${idPrefix}-hair`, x1: '0', y1: '0', x2: '0', y2: '1' }, [
      el('stop', { offset: '0', 'stop-color': '#ffe7a8' }),
      el('stop', { offset: '1', 'stop-color': '#e9b25c' }),
    ])
  );
  g.appendChild(defs);

  // Back arm (behind the body).
  const armBack = part(
    el('g', { 'data-part': 'arm-back', style: 'transform-origin:56px 96px' }),
    'arm-back'
  );
  armBack.appendChild(el('path', {
    d: 'M56 96 q-16 14 -14 40', fill: 'none',
    stroke: '#bfe0bf', 'stroke-width': '11', 'stroke-linecap': 'round',
  }));
  g.appendChild(armBack);

  // Legs.
  const legL = part(el('g', { style: 'transform-origin:54px 168px' }), 'leg-l');
  legL.appendChild(el('path', {
    d: 'M54 168 q-4 24 -6 42', fill: 'none',
    stroke: '#e7cfa0', 'stroke-width': '9', 'stroke-linecap': 'round',
  }));
  legL.appendChild(el('ellipse', { cx: '47', cy: '211', rx: '9', ry: '5', fill: '#8a6d3b' }));
  const legR = part(el('g', { style: 'transform-origin:66px 168px' }), 'leg-r');
  legR.appendChild(el('path', {
    d: 'M66 168 q4 24 6 42', fill: 'none',
    stroke: '#e7cfa0', 'stroke-width': '9', 'stroke-linecap': 'round',
  }));
  legR.appendChild(el('ellipse', { cx: '73', cy: '211', rx: '9', ry: '5', fill: '#8a6d3b' }));
  g.appendChild(legL);
  g.appendChild(legR);

  // Gown (skirt + bodice).
  g.appendChild(el('path', {
    d: 'M60 92 C40 120 34 168 30 182 C48 190 72 190 90 182 C86 168 80 120 60 92 Z',
    fill: `url(#${idPrefix}-gown)`, stroke: '#a9cda9', 'stroke-width': '1.5',
  }));
  // Green sash.
  g.appendChild(el('path', {
    d: 'M44 128 C56 134 64 134 76 128 L74 140 C64 146 56 146 46 140 Z',
    fill: '#7fae6a', opacity: '0.9',
  }));

  // Neck + head.
  const head = part(el('g', { style: 'transform-origin:60px 74px' }), 'head');
  head.appendChild(el('rect', { x: '56', y: '80', width: '8', height: '10', rx: '4', fill: '#f2d9b0' }));
  // Long hair behind head.
  head.appendChild(part(el('path', {
    d: 'M42 66 C38 96 42 120 48 140 L54 138 C50 116 50 92 52 70 Z',
    fill: `url(#${idPrefix}-hair)`,
  }), 'hair'));
  head.appendChild(el('path', {
    d: 'M78 66 C82 96 78 120 72 140 L66 138 C70 116 70 92 68 70 Z',
    fill: `url(#${idPrefix}-hair)`,
  }));
  // Face.
  head.appendChild(el('circle', { cx: '60', cy: '66', r: '17', fill: '#f7e2c2' }));
  // Hair top + fringe.
  head.appendChild(el('path', {
    d: 'M43 66 C43 48 55 40 60 40 C65 40 77 48 77 66 C72 58 68 56 60 56 C52 56 48 58 43 66 Z',
    fill: `url(#${idPrefix}-hair)`,
  }));
  // Pointed elf ears.
  head.appendChild(el('path', { d: 'M44 66 l-8 -6 l6 12 Z', fill: '#f2d0a8' }));
  head.appendChild(el('path', { d: 'M76 66 l8 -6 l-6 12 Z', fill: '#f2d0a8' }));
  // Eyes with animatable lids.
  head.appendChild(el('circle', { cx: '53', cy: '66', r: '2.4', fill: '#5a4632' }));
  head.appendChild(el('circle', { cx: '67', cy: '66', r: '2.4', fill: '#5a4632' }));
  head.appendChild(part(el('rect', {
    x: '49', y: '58', width: '9', height: '9', rx: '4', fill: '#f7e2c2',
    style: 'transform-origin:53px 66px; transform:scaleY(0)',
  }), 'eyelid-l'));
  head.appendChild(part(el('rect', {
    x: '63', y: '58', width: '9', height: '9', rx: '4', fill: '#f7e2c2',
    style: 'transform-origin:67px 66px; transform:scaleY(0)',
  }), 'eyelid-r'));
  // Blush + mouth.
  head.appendChild(part(el('ellipse', {
    cx: '50', cy: '72', rx: '3', ry: '2', fill: '#f2a6a0', opacity: '0',
  }), 'blush'));
  head.appendChild(el('ellipse', { cx: '70', cy: '72', rx: '3', ry: '2', fill: '#f2a6a0', opacity: '0', 'data-part': 'blush' }));
  head.appendChild(part(el('path', {
    d: 'M56 74 q4 3 8 0', fill: 'none', stroke: '#c56a63', 'stroke-width': '1.6', 'stroke-linecap': 'round',
  }), 'mouth'));
  // Delicate circlet.
  head.appendChild(el('path', { d: 'M46 52 q14 -8 28 0', fill: 'none', stroke: '#e7c86a', 'stroke-width': '2' }));
  head.appendChild(el('circle', { cx: '60', cy: '49', r: '2', fill: '#8fd0e6' }));
  g.appendChild(head);

  // Front arm holding a flower.
  const armFront = part(el('g', { style: 'transform-origin:64px 96px' }), 'arm-front');
  armFront.appendChild(el('path', {
    d: 'M64 96 q16 12 18 34', fill: 'none',
    stroke: `url(#${idPrefix}-gown)`, 'stroke-width': '11', 'stroke-linecap': 'round',
  }));
  // Flower in hand (hidden until the gift moment).
  const flower = part(el('g', {
    style: 'transform-origin:82px 130px; opacity:0',
  }), 'flower');
  flower.appendChild(el('circle', { cx: '82', cy: '128', r: '4', fill: '#f6c65b' }));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    flower.appendChild(el('circle', {
      cx: (82 + Math.cos(a) * 5).toFixed(1),
      cy: (128 + Math.sin(a) * 5).toFixed(1),
      r: '3.2', fill: '#f4a8c0',
    }));
  }
  flower.appendChild(el('path', { d: 'M82 132 q-2 8 0 14', fill: 'none', stroke: '#6ea06a', 'stroke-width': '2' }));
  armFront.appendChild(flower);
  g.appendChild(armFront);

  return g;
}

/**
 * Build the Dwarf King.
 * Short and sturdy, red robe, white beard, golden crown, kindly eyes.
 * @param {string} idPrefix unique prefix for gradient ids
 * @returns {SVGGElement}
 */
export function createDwarfKing(idPrefix = 'dwarf') {
  const g = el('g', { class: 'character character--dwarf', 'data-character': 'dwarf' });

  const defs = el('defs');
  defs.appendChild(
    el('linearGradient', { id: `${idPrefix}-robe`, x1: '0', y1: '0', x2: '0', y2: '1' }, [
      el('stop', { offset: '0', 'stop-color': '#c8443b' }),
      el('stop', { offset: '1', 'stop-color': '#98261f' }),
    ])
  );
  defs.appendChild(
    el('linearGradient', { id: `${idPrefix}-crown`, x1: '0', y1: '0', x2: '0', y2: '1' }, [
      el('stop', { offset: '0', 'stop-color': '#ffe089' }),
      el('stop', { offset: '1', 'stop-color': '#d9a53a' }),
    ])
  );
  g.appendChild(defs);

  // Back arm.
  const armBack = part(el('g', { style: 'transform-origin:52px 118px' }), 'arm-back');
  armBack.appendChild(el('path', {
    d: 'M52 118 q-16 10 -16 34', fill: 'none',
    stroke: '#a12c24', 'stroke-width': '13', 'stroke-linecap': 'round',
  }));
  g.appendChild(armBack);

  // Stubby legs.
  const legL = part(el('g', { style: 'transform-origin:52px 176px' }), 'leg-l');
  legL.appendChild(el('path', { d: 'M52 176 l-3 26', fill: 'none', stroke: '#5c4a3a', 'stroke-width': '11', 'stroke-linecap': 'round' }));
  legL.appendChild(el('ellipse', { cx: '48', cy: '210', rx: '10', ry: '5', fill: '#3f3125' }));
  const legR = part(el('g', { style: 'transform-origin:68px 176px' }), 'leg-r');
  legR.appendChild(el('path', { d: 'M68 176 l3 26', fill: 'none', stroke: '#5c4a3a', 'stroke-width': '11', 'stroke-linecap': 'round' }));
  legR.appendChild(el('ellipse', { cx: '72', cy: '210', rx: '10', ry: '5', fill: '#3f3125' }));
  g.appendChild(legL);
  g.appendChild(legR);

  // Robe (broad, sturdy trapezoid).
  g.appendChild(el('path', {
    d: 'M60 104 C40 112 34 150 32 182 C48 192 72 192 88 182 C86 150 80 112 60 104 Z',
    fill: `url(#${idPrefix}-robe)`, stroke: '#7d1e18', 'stroke-width': '1.5',
  }));
  // Golden trim + belt.
  g.appendChild(el('path', { d: 'M46 178 q14 8 28 0', fill: 'none', stroke: '#e7c86a', 'stroke-width': '3' }));
  g.appendChild(el('rect', { x: '44', y: '150', width: '32', height: '7', rx: '3', fill: '#e7c86a' }));
  g.appendChild(el('rect', { x: '56', y: '150', width: '8', height: '7', rx: '2', fill: '#b98a2e' }));

  // Head group.
  const head = part(el('g', { style: 'transform-origin:60px 82px' }), 'head');
  // Face.
  head.appendChild(el('circle', { cx: '60', cy: '78', r: '19', fill: '#f3cd9e' }));
  // Rosy cheeks.
  head.appendChild(part(el('ellipse', { cx: '48', cy: '82', rx: '4', ry: '3', fill: '#e79a86', opacity: '0.6' }), 'blush'));
  head.appendChild(el('ellipse', { cx: '72', cy: '82', rx: '4', ry: '3', fill: '#e79a86', opacity: '0.6', 'data-part': 'blush' }));
  // Kind eyes + lids.
  head.appendChild(el('circle', { cx: '53', cy: '76', r: '2.4', fill: '#4a3a2a' }));
  head.appendChild(el('circle', { cx: '67', cy: '76', r: '2.4', fill: '#4a3a2a' }));
  head.appendChild(part(el('rect', {
    x: '49', y: '69', width: '9', height: '9', rx: '4', fill: '#f3cd9e',
    style: 'transform-origin:53px 76px; transform:scaleY(0)',
  }), 'eyelid-l'));
  head.appendChild(part(el('rect', {
    x: '63', y: '69', width: '9', height: '9', rx: '4', fill: '#f3cd9e',
    style: 'transform-origin:67px 76px; transform:scaleY(0)',
  }), 'eyelid-r'));
  // Bushy eyebrows.
  head.appendChild(el('path', { d: 'M48 70 q5 -3 10 0', fill: 'none', stroke: '#efe9e2', 'stroke-width': '3', 'stroke-linecap': 'round' }));
  head.appendChild(el('path', { d: 'M62 70 q5 -3 10 0', fill: 'none', stroke: '#efe9e2', 'stroke-width': '3', 'stroke-linecap': 'round' }));
  // Nose.
  head.appendChild(el('circle', { cx: '60', cy: '82', r: '3.5', fill: '#e7b184' }));
  // Big white beard (covers the mouth; a subtle smile line sits above).
  head.appendChild(part(el('path', {
    d: 'M43 82 C42 108 54 122 60 122 C66 122 78 108 77 82 C70 92 50 92 43 82 Z',
    fill: '#f4f0ea', stroke: '#ddd6cc', 'stroke-width': '1',
  }), 'mouth'));
  head.appendChild(el('path', { d: 'M52 88 q8 5 16 0', fill: 'none', stroke: '#d9b48a', 'stroke-width': '1.4', 'stroke-linecap': 'round' }));
  // Mustache.
  head.appendChild(el('path', { d: 'M52 86 q8 6 16 0', fill: 'none', stroke: '#f4f0ea', 'stroke-width': '5', 'stroke-linecap': 'round' }));
  // Crown.
  const crown = el('g');
  crown.appendChild(el('path', {
    d: 'M44 62 L48 50 L54 60 L60 48 L66 60 L72 50 L76 62 Z',
    fill: `url(#${idPrefix}-crown)`, stroke: '#b98a2e', 'stroke-width': '1',
  }));
  crown.appendChild(el('circle', { cx: '60', cy: '52', r: '2.4', fill: '#e0574f' }));
  crown.appendChild(el('circle', { cx: '49', cy: '55', r: '1.8', fill: '#6fb2d6' }));
  crown.appendChild(el('circle', { cx: '71', cy: '55', r: '1.8', fill: '#6fb2d6' }));
  head.appendChild(crown);
  g.appendChild(head);

  // Front arm.
  const armFront = part(el('g', { style: 'transform-origin:68px 118px' }), 'arm-front');
  armFront.appendChild(el('path', {
    d: 'M68 118 q16 8 16 32', fill: 'none',
    stroke: `url(#${idPrefix}-robe)`, 'stroke-width': '13', 'stroke-linecap': 'round',
  }));
  g.appendChild(armFront);

  return g;
}
