/**
 * script.js — Application entry point for the Clockwork Reunion Timer.
 *
 * Wires the countdown Timer, the Web Audio engine, and the GSAP-driven Scene
 * to the DOM controls, and injects the two SVG characters into their stage
 * slots. Keeps orchestration logic here; the heavy lifting lives in the
 * modules under assets/js/.
 */

import { Timer, STATE, formatClock } from './assets/js/timer.js';
import { AudioEngine } from './assets/js/audio.js';
import { Scene } from './assets/js/scene.js';
import { createFairyPrincess, createDwarfKing } from './assets/js/characters.js';

const SVGNS = 'http://www.w3.org/2000/svg';

/** Scale characters to fit the star-chamber and centre them on their feet. */
const CHAR_SCALE = 0.46;
const FEET_X = 60;
const FEET_Y = 211;

/** Create an SVG element with attributes. */
function svg(name, attrs = {}) {
  const node = document.createElementNS(SVGNS, name);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  return node;
}

/**
 * Populate the star chamber decor and the dial's roman-numeral ring.
 * Kept in JS so the markup stays readable and the layout math lives in one
 * place. Mirrors the antique clock's starry sky, golden sunburst, and full
 * numeral ring.
 */
function buildDecor() {
  // Starfield within the arched chamber.
  const stars = document.getElementById('starfield');
  const rng = (a, b) => a + Math.random() * (b - a);
  for (let i = 0; i < 46; i++) {
    const x = rng(112, 448);
    const y = rng(100, 300);
    const r = rng(0.5, 1.6);
    const gold = Math.random() < 0.25;
    stars.appendChild(svg('circle', {
      cx: x.toFixed(1), cy: y.toFixed(1), r: r.toFixed(1),
      fill: gold ? '#f0cf6a' : '#eaf0ff',
      opacity: rng(0.4, 0.95).toFixed(2),
    }));
  }

  // Golden sunburst radiating from behind the sun-disc.
  const burst = document.getElementById('sunburst');
  const cx = 280, cy = 182;
  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * Math.PI * 2;
    const inner = 46;
    const outer = inner + (i % 2 === 0 ? 46 : 30);
    const w = 0.05;
    const x1 = cx + Math.cos(a - w) * inner, y1 = cy + Math.sin(a - w) * inner;
    const x2 = cx + Math.cos(a + w) * inner, y2 = cy + Math.sin(a + w) * inner;
    const xo = cx + Math.cos(a) * outer, yo = cy + Math.sin(a) * outer;
    const ray = svg('path', {
      d: `M${x1.toFixed(1)} ${y1.toFixed(1)} L${xo.toFixed(1)} ${yo.toFixed(1)} L${x2.toFixed(1)} ${y2.toFixed(1)} Z`,
      fill: '#e7c15a',
      opacity: (i % 2 === 0 ? 0.5 : 0.3).toFixed(2),
    });
    burst.appendChild(ray);
  }

  // Full roman-numeral ring on the dial.
  const roman = document.getElementById('roman');
  const numerals = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
  const dcx = 280, dcy = 484, rr = 78;
  numerals.forEach((n, i) => {
    const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
    const t = svg('text', {
      x: (dcx + Math.cos(a) * rr).toFixed(1),
      y: (dcy + Math.sin(a) * rr + 5).toFixed(1),
    });
    t.textContent = n;
    roman.appendChild(t);
  });
}

/** Wrap a character so the slot's (0,0) sits at the figure's feet-centre. */
function mountCharacter(slot, characterNode) {
  const wrap = document.createElementNS(SVGNS, 'g');
  const tx = (-FEET_X * CHAR_SCALE).toFixed(2);
  const ty = (-FEET_Y * CHAR_SCALE).toFixed(2);
  wrap.setAttribute('transform', `translate(${tx} ${ty}) scale(${CHAR_SCALE})`);
  wrap.appendChild(characterNode);
  slot.appendChild(wrap);
}

document.addEventListener('DOMContentLoaded', () => {
  // ── Build decor + mount characters ────────────────────────────────────
  buildDecor();
  mountCharacter(document.getElementById('char-left-slot'), createFairyPrincess('elf'));
  mountCharacter(document.getElementById('char-right-slot'), createDwarfKing('dwarf'));

  // ── Core objects ──────────────────────────────────────────────────────
  const audio = new AudioEngine();
  const scene = new Scene(document, audio);
  const timer = new Timer();

  // ── DOM references ────────────────────────────────────────────────────
  const $ = (id) => document.getElementById(id);
  const displayEl = $('time-display');
  const liveEl = $('sr-status');
  const minutesInput = $('minutes-input');
  const secondsInput = $('seconds-input');
  const startBtn = $('btn-start');
  const stopBtn = $('btn-stop');
  const resetBtn = $('btn-reset');
  const soundBtn = $('btn-sound');
  const themeBtn = $('btn-theme');
  const presetBtns = document.querySelectorAll('[data-preset]');
  const stage = $('stage-root');

  // ── Helpers ───────────────────────────────────────────────────────────

  /** Read the MM:SS inputs as milliseconds, clamped to sane bounds. */
  function inputMs() {
    const m = Math.max(0, Math.min(99, parseInt(minutesInput.value || '0', 10) || 0));
    const s = Math.max(0, Math.min(59, parseInt(secondsInput.value || '0', 10) || 0));
    return (m * 60 + s) * 1000;
  }

  function announce(msg) {
    if (liveEl) liveEl.textContent = msg;
  }

  /** Reflect a timer state onto the control buttons (enabled/disabled). */
  function syncControls(state) {
    const running = state === STATE.RUNNING;
    const active = state !== STATE.IDLE;
    startBtn.disabled = active;
    stopBtn.disabled = !(state === STATE.RINGING || state === STATE.FINISHED);
    resetBtn.disabled = state === STATE.IDLE;
    minutesInput.disabled = active;
    secondsInput.disabled = active;
    presetBtns.forEach((b) => (b.disabled = active));
    stage.dataset.state = state;
    startBtn.textContent = running ? '計測中…' : 'START';
  }

  function renderTime(ms) {
    displayEl.textContent = formatClock(ms);
  }

  // ── Timer event wiring ────────────────────────────────────────────────

  timer.on('start', ({ totalMs }) => {
    renderTime(totalMs);
    scene.startRunning();
    announce(`タイマー開始、残り ${formatClock(totalMs)}`);
  });

  timer.on('tick', ({ remainingMs, totalMs }) => {
    renderTime(remainingMs);
    scene.setHands(remainingMs, totalMs);
  });

  timer.on('finish', () => {
    renderTime(0);
    announce('時間になりました。時計塔が目覚めます。');
    // Play the reunion; when the ringing loop begins, mark the timer ringing.
    scene.playReunion(() => timer.beginRinging());
  });

  timer.on('ring', () => {
    announce('二人が再会しました。STOP を押すまで一緒に過ごします。');
  });

  timer.on('stop', () => {
    announce('お別れの鐘が鳴りました。二人は手を振って帰っていきます。');
    scene.playFarewell(() => timer.settle());
  });

  timer.on('reset', () => {
    scene.rewind();
    renderTime(inputMs());
    announce('時計は静かに眠りにつきました。');
  });

  timer.on('state', ({ to }) => syncControls(to));

  // ── Button handlers ───────────────────────────────────────────────────

  startBtn.addEventListener('click', () => {
    audio.ensure(); // must happen inside a user gesture
    const ms = inputMs();
    if (ms <= 0) {
      announce('時間を設定してください。');
      // A little shake on the display to hint at the empty input.
      window.gsap?.fromTo(displayEl, { x: -4 }, { x: 0, duration: 0.4, ease: 'elastic.out(1,0.3)' });
      return;
    }
    timer.start(ms);
  });

  stopBtn.addEventListener('click', () => {
    audio.ensure();
    timer.stop();
  });

  resetBtn.addEventListener('click', () => {
    audio.ensure();
    timer.reset();
  });

  // Sound toggle.
  let soundOn = true;
  soundBtn.addEventListener('click', () => {
    soundOn = !soundOn;
    audio.ensure();
    audio.setEnabled(soundOn);
    soundBtn.setAttribute('aria-pressed', String(soundOn));
    soundBtn.dataset.on = String(soundOn);
    soundBtn.querySelector('.label').textContent = soundOn ? 'サウンド ON' : 'サウンド OFF';
  });

  // Theme toggle (persisted).
  const storedTheme = localStorage.getItem('crt-theme');
  if (storedTheme) document.documentElement.dataset.theme = storedTheme;
  function currentTheme() {
    return document.documentElement.dataset.theme
      || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  }
  themeBtn.addEventListener('click', () => {
    const next = currentTheme() === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    localStorage.setItem('crt-theme', next);
    themeBtn.setAttribute('aria-pressed', String(next === 'dark'));
  });

  // Presets.
  presetBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const total = parseInt(btn.dataset.preset, 10);
      minutesInput.value = Math.floor(total / 60);
      secondsInput.value = total % 60;
      renderTime(inputMs());
    });
  });

  // Keep the display in sync while editing inputs (idle only).
  [minutesInput, secondsInput].forEach((inp) =>
    inp.addEventListener('input', () => {
      if (timer.state === STATE.IDLE) renderTime(inputMs());
    })
  );

  // ── Initial paint ─────────────────────────────────────────────────────
  renderTime(inputMs());
  syncControls(STATE.IDLE);

  // ── Service worker (PWA / offline) ────────────────────────────────────
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./service-worker.js').catch(() => {
        /* offline support is a progressive enhancement; ignore failures */
      });
    });
  }
});
