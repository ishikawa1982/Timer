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

/** Sun-disc centre (upper sky chamber) and dial centre — shared layout math. */
const SUN = { x: 260, y: 128 };
const DIAL = { x: 260, y: 460, r: 78 };

/** Create an SVG element with attributes. */
function svg(name, attrs = {}) {
  const node = document.createElementNS(SVGNS, name);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  return node;
}

/**
 * Populate the sky chamber's starfield + golden sunburst and the dial's full
 * roman-numeral ring. Kept in JS so the markup stays readable and the layout
 * math lives in one place.
 */
function buildDecor() {
  const rng = (a, b) => a + Math.random() * (b - a);

  // Starfield within the arched chamber.
  const stars = document.getElementById('starfield');
  for (let i = 0; i < 54; i++) {
    stars.appendChild(svg('circle', {
      cx: rng(90, 430).toFixed(1), cy: rng(66, 300).toFixed(1), r: rng(0.5, 1.7).toFixed(1),
      fill: Math.random() < 0.25 ? '#f0cf6a' : '#eaf0ff',
      opacity: rng(0.4, 0.95).toFixed(2),
    }));
  }

  // Golden sunburst radiating from behind the sun-disc.
  const burst = document.getElementById('sunburst');
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const inner = 50;
    const outer = inner + (i % 2 === 0 ? 54 : 34);
    const w = 0.045;
    const x1 = SUN.x + Math.cos(a - w) * inner, y1 = SUN.y + Math.sin(a - w) * inner;
    const x2 = SUN.x + Math.cos(a + w) * inner, y2 = SUN.y + Math.sin(a + w) * inner;
    const xo = SUN.x + Math.cos(a) * outer, yo = SUN.y + Math.sin(a) * outer;
    burst.appendChild(svg('path', {
      d: `M${x1.toFixed(1)} ${y1.toFixed(1)} L${xo.toFixed(1)} ${yo.toFixed(1)} L${x2.toFixed(1)} ${y2.toFixed(1)} Z`,
      fill: '#e7c15a', opacity: (i % 2 === 0 ? 0.5 : 0.28).toFixed(2),
    }));
  }

  // Full roman-numeral ring on the dial.
  const roman = document.getElementById('roman');
  const numerals = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
  numerals.forEach((n, i) => {
    const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
    const t = svg('text', {
      x: (DIAL.x + Math.cos(a) * DIAL.r).toFixed(1),
      y: (DIAL.y + Math.sin(a) * DIAL.r + 5).toFixed(1),
    });
    t.textContent = n;
    roman.appendChild(t);
  });
}

/**
 * Mount a figure into a slot, scaling it and translating so that a chosen
 * anchor point in the figure's local space lands at (placeX, placeY). The slot
 * then rests at x:0,y:0 and the scene animates offsets from there.
 */
function mountCharacter(slot, node, scale, anchorX, anchorY, placeX, placeY) {
  const wrap = document.createElementNS(SVGNS, 'g');
  const tx = (placeX - anchorX * scale).toFixed(2);
  const ty = (placeY - anchorY * scale).toFixed(2);
  wrap.setAttribute('transform', `translate(${tx} ${ty}) scale(${scale})`);
  wrap.appendChild(node);
  slot.appendChild(wrap);
}

document.addEventListener('DOMContentLoaded', () => {
  // ── Build decor + mount the two figures ───────────────────────────────
  buildDecor();
  // Princess: chest-anchor (70,96) hovers at (260,196) in the sky chamber.
  mountCharacter(document.getElementById('fairy-slot'), createFairyPrincess('fairy'), 0.86, 70, 96, 260, 196);
  // King: head/neck-anchor (70,52) framed in the round window, risen position.
  mountCharacter(document.getElementById('king-slot'), createDwarfKing('king'), 0.95, 70, 52, 260, 612);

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
