/**
 * timer.js — Drift-free countdown state machine for the Clockwork Reunion Timer.
 *
 * The timer emits high-level lifecycle events that the scene and audio layers
 * subscribe to. It never touches the DOM or GSAP directly, keeping the
 * time-keeping logic pure and easy to reason about.
 *
 * States:
 *   idle      → nothing scheduled, clock is asleep
 *   running   → counting down toward zero
 *   finished  → reached zero; reunion choreography begins, alarm is "armed"
 *   ringing   → alarm is sounding, the two stay together on the bridge
 *   stopping  → user pressed STOP; farewell choreography plays
 *
 * Events (via `on(name, cb)`):
 *   'tick'    ({ remainingMs, totalMs })  ~60fps while running
 *   'start'   ({ totalMs })
 *   'finish'  ()                          countdown hit zero
 *   'ring'    ()                          alarm begins sounding
 *   'stop'    ()                          user stopped the alarm
 *   'reset'   ()                          returned to idle
 *   'state'   ({ from, to })              any state transition
 */

/** All valid timer states. */
export const STATE = Object.freeze({
  IDLE: 'idle',
  RUNNING: 'running',
  FINISHED: 'finished',
  RINGING: 'ringing',
  STOPPING: 'stopping',
});

export class Timer {
  constructor() {
    /** @type {string} current state */
    this.state = STATE.IDLE;
    /** @type {number} total configured duration in ms */
    this._totalMs = 0;
    /** @type {number} ms remaining when last resumed */
    this._remainingAtResume = 0;
    /** @type {number|null} performance.now() timestamp when running started */
    this._startedAt = null;
    /** @type {number|null} requestAnimationFrame handle */
    this._raf = null;
    /** @type {Map<string, Set<Function>>} event listeners */
    this._listeners = new Map();
  }

  /** Subscribe to an event. Returns an unsubscribe function. */
  on(name, cb) {
    if (!this._listeners.has(name)) this._listeners.set(name, new Set());
    this._listeners.get(name).add(cb);
    return () => this._listeners.get(name)?.delete(cb);
  }

  /** Emit an event to all subscribers. */
  _emit(name, payload) {
    const set = this._listeners.get(name);
    if (set) for (const cb of set) cb(payload);
  }

  /** Transition to a new state, emitting a 'state' event. */
  _setState(to) {
    const from = this.state;
    if (from === to) return;
    this.state = to;
    this._emit('state', { from, to });
  }

  /** Milliseconds remaining right now (0 when not running). */
  get remainingMs() {
    if (this.state !== STATE.RUNNING || this._startedAt == null) {
      return this._remainingAtResume;
    }
    const elapsed = performance.now() - this._startedAt;
    return Math.max(0, this._remainingAtResume - elapsed);
  }

  get totalMs() {
    return this._totalMs;
  }

  get isRunning() {
    return this.state === STATE.RUNNING;
  }

  /**
   * Begin (or restart) a countdown.
   * @param {number} totalMs duration in milliseconds
   */
  start(totalMs) {
    if (totalMs <= 0) return;
    this._cancelRaf();
    this._totalMs = totalMs;
    this._remainingAtResume = totalMs;
    this._startedAt = performance.now();
    this._setState(STATE.RUNNING);
    this._emit('start', { totalMs });
    this._loop();
  }

  /**
   * STOP: silence the alarm and trigger the farewell.
   * Only meaningful once the alarm is ringing (or finished).
   */
  stop() {
    if (this.state !== STATE.RINGING && this.state !== STATE.FINISHED) return;
    this._setState(STATE.STOPPING);
    this._emit('stop');
  }

  /** Called by the scene once the farewell choreography completes. */
  settle() {
    if (this.state === STATE.STOPPING) {
      this.reset();
    }
  }

  /** Called by the scene once the reunion intro reaches the "ringing" loop. */
  beginRinging() {
    if (this.state === STATE.FINISHED) {
      this._setState(STATE.RINGING);
      this._emit('ring');
    }
  }

  /** RESET: return to idle immediately. */
  reset() {
    this._cancelRaf();
    this._totalMs = 0;
    this._remainingAtResume = 0;
    this._startedAt = null;
    const wasIdle = this.state === STATE.IDLE;
    this._setState(STATE.IDLE);
    if (!wasIdle) this._emit('reset');
  }

  /** The rAF loop that drives ticks and detects completion. */
  _loop() {
    const step = () => {
      if (this.state !== STATE.RUNNING) return;
      const remainingMs = this.remainingMs;
      this._emit('tick', { remainingMs, totalMs: this._totalMs });
      if (remainingMs <= 0) {
        this._startedAt = null;
        this._remainingAtResume = 0;
        this._setState(STATE.FINISHED);
        this._emit('finish');
        return;
      }
      this._raf = requestAnimationFrame(step);
    };
    this._raf = requestAnimationFrame(step);
  }

  _cancelRaf() {
    if (this._raf != null) {
      cancelAnimationFrame(this._raf);
      this._raf = null;
    }
  }
}

/**
 * Format milliseconds as MM:SS for display.
 * @param {number} ms
 * @returns {string}
 */
export function formatClock(ms) {
  const totalSeconds = Math.ceil(ms / 1000);
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
