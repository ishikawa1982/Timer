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
import { createElfPrincess, createDwarfKing } from './assets/js/characters.js';

const SVGNS = 'http://www.w3.org/2000/svg';

/** Scale characters to fit the stage and centre them on their feet. */
const CHAR_SCALE = 0.62;
const FEET_X = 60;
const FEET_Y = 211;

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
  // ── Mount characters ──────────────────────────────────────────────────
  mountCharacter(document.getElementById('char-left-slot'), createElfPrincess('elf'));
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
