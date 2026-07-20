/**
 * scene.js — Choreography for the karakuri clock, driven by GSAP.
 *
 * Faithful to the antique clock's story: the Dwarf King rises from the round
 * window below the dial and gazes up; the Fairy Princess descends into the
 * upper sky chamber before the sun-disc. They behold one another across the
 * divide but never touch. When time is up, she returns to her world and he
 * sinks back — a love that may only ever meet in a glance.
 *
 * The Scene owns every visual timeline; the Timer drives it through explicit
 * method calls. Layout constants live in GEO.
 */

const gsap = window.gsap;

const GEO = {
  // Fairy: slot rests at y:0 (hovering); hides by drifting up into the sky.
  fairyHiddenDY: -36,
  // King: slot rests at y:0 (risen, framed in the window); hides by sinking.
  kingHiddenDY: 66,
  // Particle origin (just below the fairy's reaching hand).
  petalX: 260,
  petalY: 250,
  archBottom: 308,
};

export class Scene {
  /**
   * @param {Document|HTMLElement} root
   * @param {import('./audio.js').AudioEngine} audio
   */
  constructor(root, audio) {
    this.audio = audio;
    const $ = (id) => root.querySelector(id);
    this.el = {
      whole: $('#clock-whole'),
      gearsBack: $('#gears-back'),
      handHour: $('#hand-hour'),
      handMinute: $('#hand-minute'),
      handSecond: $('#hand-second'),
      knight: $('#knight'),
      pendulum: $('#pendulum'),
      sunDisc: $('#sun-disc-group'),
      skyGlow: $('#sky-glow'),
      kingGlow: $('#king-glow'),
      fairySlot: $('#fairy-slot'),
      kingSlot: $('#king-slot'),
      particles: $('#particles-sky'),
    };
    this.reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this._gearSpin = null;
    this._pendulum = null;
    this._sunSpin = null;
    this._flutter = null;
    this._idleTimer = null;
    this.rewind();
  }

  /** Return every part to the quiet, sleeping state. */
  rewind() {
    this.stopIdleLoop();
    this._stopFlutter();
    this._killGearSpin();
    this._stopPendulum();
    this._stopSun();
    gsap.set(this.el.sunDisc, { rotation: 0, transformOrigin: '50% 50%' });
    gsap.set([this.el.skyGlow, this.el.kingGlow], { opacity: 0 });
    gsap.set(this.el.fairySlot, { x: 0, y: GEO.fairyHiddenDY, opacity: 0 });
    gsap.set(this.el.kingSlot, { x: 0, y: GEO.kingHiddenDY, opacity: 0 });
    gsap.set(this.el.whole, { rotation: 0, transformOrigin: '50% 26%' });
    if (this.el.particles) this.el.particles.replaceChildren();
    this._resetPoses();
  }

  /** Neutral resting pose for both figures. */
  _resetPoses() {
    for (const slot of [this.el.fairySlot, this.el.kingSlot]) {
      slot?.querySelectorAll('[data-part="arm-reach"]').forEach((a) =>
        gsap.set(a, { rotation: 0, transformOrigin: '50% 0%' })
      );
    }
    const wings = this.el.fairySlot?.querySelector('[data-part="wings"]');
    if (wings) gsap.set(wings, { scaleX: 1 });
  }

  // ─── Running (counting down) ───────────────────────────────────────────

  startRunning() {
    this._startGearSpin(26);
    this._startPendulum(1.1);
  }

  /** Sweep the hands (and turn the little knight) from the countdown. */
  setHands(remainingMs, totalMs) {
    const seconds = (totalMs - remainingMs) / 1000;
    gsap.set(this.el.handSecond, { rotation: (seconds % 60) * 6, transformOrigin: '50% 100%' });
    gsap.set(this.el.handMinute, { rotation: (seconds / 60) * 6, transformOrigin: '50% 100%' });
    gsap.set(this.el.handHour, { rotation: (seconds / 720) * 6 + 300, transformOrigin: '50% 100%' });
    gsap.set(this.el.knight, { rotation: Math.sin(seconds) * 6, transformOrigin: '50% 100%' });
  }

  // ─── The reunion (a glance across worlds) ──────────────────────────────

  /**
   * Play the "time has come" choreography; resolve once the two behold each
   * other and the wistful gazing loop begins.
   * @param {Function} onRinging
   */
  playReunion(onRinging) {
    if (this.reduced) return this._reunionReduced(onRinging);
    const A = this.audio;
    const tl = gsap.timeline({
      onComplete: () => { this.startIdleLoop(); onRinging?.(); },
    });

    // ① 静寂 — the clock halts and shivers.
    tl.add(() => A.tick(0));
    tl.to(this.el.whole, {
      keyframes: [
        { rotation: -1.3, duration: 0.09 }, { rotation: 1.0, duration: 0.09 },
        { rotation: -0.5, duration: 0.09 }, { rotation: 0, duration: 0.12 },
      ], ease: 'sine.inOut',
    }, 0.1);
    tl.to({}, { duration: 0.7 });

    // ② 起動 — winder + chime, gears quicken, the sun-disc begins to turn.
    tl.add(() => {
      A.winder(0, 1.8); A.startGear();
      this._startGearSpin(7); this._startPendulum(0.7); this._startSun(46);
    });
    tl.to(this.el.knight, { rotation: -16, duration: 0.8, ease: 'back.out(2)', transformOrigin: '50% 100%' }, '<');
    tl.to({}, { duration: 1.5 });

    // ③ 王登場 — the King rises into the round window and gazes up.
    tl.add(() => { A.wood(0); A.wood(0.18); });
    tl.to(this.el.kingGlow, { opacity: 0.8, duration: 1.0 }, '<');
    tl.to(this.el.kingSlot, { opacity: 1, duration: 0.4 }, '<');
    tl.to(this.el.kingSlot, { y: 0, duration: 1.3, ease: 'power2.out' }, '<');

    // ④ 姫登場 — the Princess descends before the sun, wings shimmering.
    tl.add(() => { A.bell(0, 990); this._startFlutter(); }, '>-0.3');
    tl.to(this.el.skyGlow, { opacity: 0.85, duration: 1.2, ease: 'sine.in' }, '<');
    tl.to(this.el.fairySlot, { opacity: 1, duration: 0.5 }, '<');
    tl.to(this.el.fairySlot, { y: 0, duration: 1.6, ease: 'power2.out' }, '<');

    // ⑤ 見つめ合い — they reach toward one another across the divide.
    tl.add(() => this._reachTogether(), '>-0.3');
    tl.add(() => { A.bell(0.1, 1180); this._petal(); this._petal(); this._sparkle(); }, '>-0.2');
    tl.to({}, { duration: 0.6 });
    return tl;
  }

  _reunionReduced(onRinging) {
    const tl = gsap.timeline({ onComplete: () => { this.startIdleLoop(); onRinging?.(); } });
    tl.to([this.el.skyGlow, this.el.kingGlow], { opacity: 0.8, duration: 0.6 });
    tl.to(this.el.kingSlot, { opacity: 1, y: 0, duration: 0.6 }, '<');
    tl.to(this.el.fairySlot, { opacity: 1, y: 0, duration: 0.6 }, '<');
    tl.add(() => { this._reachTogether(); this.audio.bell(0, 990); });
    return tl;
  }

  // ─── Gazing loop (while the alarm rings) ───────────────────────────────

  startIdleLoop() {
    if (this.reduced) return;
    const vignettes = [
      () => this._petal(),
      () => this._sway(),
      () => this._sparkle(),
      () => this._gaze(),
      () => this._softBell(),
    ];
    const tick = () => {
      vignettes[Math.floor(Math.random() * vignettes.length)]();
      this._idleTimer = window.setTimeout(tick, 1500 + Math.random() * 1900);
    };
    this._idleTimer = window.setTimeout(tick, 1100);
  }

  stopIdleLoop() {
    if (this._idleTimer != null) { clearTimeout(this._idleTimer); this._idleTimer = null; }
  }

  // ─── Farewell (she returns to her world) ───────────────────────────────

  playFarewell(onDone) {
    this.stopIdleLoop();
    if (this.reduced) return this._farewellReduced(onDone);
    const A = this.audio;
    const tl = gsap.timeline({
      onComplete: () => {
        this._stopFlutter(); this._killGearSpin(); this._stopPendulum(); this._stopSun();
        A.stopGear(); onDone?.();
      },
    });

    // The tower bell tolls — the hour has passed.
    tl.add(() => { A.chime(0); this._petalShower(); });
    // Arms lower; a last look.
    tl.add(() => this._lowerArms(), '<');
    tl.to({}, { duration: 1.0 });

    // The Princess rises and fades into the sun; her light withdraws.
    tl.to(this.el.fairySlot, { y: GEO.fairyHiddenDY, opacity: 0, duration: 1.6, ease: 'power2.in' });
    tl.to(this.el.skyGlow, { opacity: 0, duration: 1.4 }, '<');

    // The King sinks back into the window.
    tl.add(() => { A.wood(0); A.wood(0.2); }, '<0.3');
    tl.to(this.el.kingSlot, { y: GEO.kingHiddenDY, opacity: 0, duration: 1.3, ease: 'power2.in' }, '<');
    tl.to(this.el.kingGlow, { opacity: 0, duration: 1.0 }, '<');

    // The knight settles; the mechanism winds down.
    tl.to(this.el.knight, { rotation: 0, duration: 0.8, ease: 'sine.out' }, '<');
    tl.add(() => { this._startGearSpin(40); this._startPendulum(1.4); this._startSun(120); });
    tl.to({}, { duration: 0.6 });
    return tl;
  }

  _farewellReduced(onDone) {
    const tl = gsap.timeline({ onComplete: () => { this._stopFlutter(); this._stopSun(); this.audio.stopGear(); onDone?.(); } });
    tl.add(() => this.audio.chime(0));
    tl.to(this.el.fairySlot, { opacity: 0, y: GEO.fairyHiddenDY, duration: 0.7 });
    tl.to(this.el.kingSlot, { opacity: 0, y: GEO.kingHiddenDY, duration: 0.7 }, '<');
    tl.to([this.el.skyGlow, this.el.kingGlow], { opacity: 0, duration: 0.6 }, '<');
    return tl;
  }

  // ─── Expression helpers ────────────────────────────────────────────────

  /** Both figures reach toward one another — hands that never meet. */
  _reachTogether() {
    const fArm = this.el.fairySlot.querySelector('[data-part="arm-reach"]');
    const kArm = this.el.kingSlot.querySelector('[data-part="arm-reach"]');
    if (fArm) gsap.to(fArm, { rotation: 16, duration: 0.9, ease: 'sine.inOut', transformOrigin: '50% 0%' });
    if (kArm) gsap.to(kArm, { rotation: -14, duration: 0.9, ease: 'sine.inOut', transformOrigin: '50% 0%' });
    const fHead = this.el.fairySlot.querySelector('[data-part="head"]');
    if (fHead) gsap.to(fHead, { rotation: 6, duration: 0.9, ease: 'sine.inOut', transformOrigin: '50% 100%' });
  }

  _lowerArms() {
    const fArm = this.el.fairySlot.querySelector('[data-part="arm-reach"]');
    const kArm = this.el.kingSlot.querySelector('[data-part="arm-reach"]');
    if (fArm) gsap.to(fArm, { rotation: 0, duration: 0.9, ease: 'sine.inOut', transformOrigin: '50% 0%' });
    if (kArm) gsap.to(kArm, { rotation: 0, duration: 0.9, ease: 'sine.inOut', transformOrigin: '50% 0%' });
  }

  // Idle vignettes ---------------------------------------------------------

  _sway() {
    gsap.to(this.el.fairySlot, { x: '+=4', duration: 1.1, yoyo: true, repeat: 1, ease: 'sine.inOut' });
    const hair = this.el.fairySlot.querySelector('[data-part="hair"]');
    if (hair) gsap.to(hair, { rotation: 3, duration: 1.1, yoyo: true, repeat: 1, ease: 'sine.inOut', transformOrigin: '50% 0%' });
  }

  _gaze() {
    const fHead = this.el.fairySlot.querySelector('[data-part="head"]');
    const kHead = this.el.kingSlot.querySelector('[data-part="head"]');
    if (fHead) gsap.to(fHead, { rotation: 9, duration: 0.9, yoyo: true, repeat: 1, ease: 'sine.inOut', transformOrigin: '50% 100%' });
    if (kHead) gsap.to(kHead, { rotation: -12, duration: 0.9, yoyo: true, repeat: 1, ease: 'sine.inOut', transformOrigin: '50% 100%' });
  }

  _softBell() {
    this.audio.bell(0, 1046);
    this._sparkle();
  }

  // ─── Particles (petals fall toward his world, sparkles rise to hers) ───

  _petal() {
    const petals = ['❀', '✿', '❁'];
    const colors = ['#ef7f9e', '#f4b6d0', '#f2c94c', '#f6a8c6'];
    this._spawn(
      GEO.petalX + (Math.random() - 0.5) * 44, GEO.petalY,
      petals[(Math.random() * petals.length) | 0],
      colors[(Math.random() * colors.length) | 0], 'fall'
    );
  }

  _petalShower() {
    for (let i = 0; i < 12; i++) {
      setTimeout(() => this._petal(), i * 90);
    }
  }

  _sparkle() {
    const g = ['✦', '✧', '⋆'];
    this._spawn(GEO.petalX + (Math.random() - 0.5) * 60, GEO.petalY - 10,
      g[(Math.random() * g.length) | 0], '#ffd76a', 'rise');
  }

  _spawn(x, y, glyph, color, mode) {
    if (!this.el.particles) return;
    const t = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    t.setAttribute('x', x);
    t.setAttribute('y', y);
    t.setAttribute('fill', color);
    t.setAttribute('font-size', mode === 'rise' ? 12 : 14 + Math.random() * 6);
    t.setAttribute('text-anchor', 'middle');
    t.textContent = glyph;
    this.el.particles.appendChild(t);
    const dx = (Math.random() - 0.5) * 40;
    const dy = mode === 'rise' ? -(60 + Math.random() * 40) : (GEO.archBottom - y) + Math.random() * 10;
    gsap.fromTo(t,
      { opacity: 0, scale: 0.4, transformOrigin: '50% 50%' },
      {
        opacity: 1, scale: 1, duration: 0.3, ease: 'back.out(2)',
        onComplete: () => gsap.to(t, {
          x: dx, y: dy, opacity: 0, rotation: (Math.random() - 0.5) * 120,
          duration: 1.8 + Math.random(), ease: 'power1.in',
          onComplete: () => t.remove(),
        }),
      }
    );
  }

  // ─── Continuous background mechanics ───────────────────────────────────

  _startGearSpin(secondsPerTurn) {
    this._killGearSpin();
    if (!this.el.gearsBack) return;
    this._gearSpin = gsap.to(this.el.gearsBack.children, {
      rotation: (i) => (i % 2 === 0 ? '+=360' : '-=360'),
      duration: secondsPerTurn, ease: 'none', repeat: -1, transformOrigin: '50% 50%',
    });
  }
  _killGearSpin() { if (this._gearSpin) { this._gearSpin.kill(); this._gearSpin = null; } }

  _startPendulum(period) {
    this._stopPendulum();
    if (!this.el.pendulum) return;
    gsap.set(this.el.pendulum, { transformOrigin: '50% 0%' });
    this._pendulum = gsap.fromTo(this.el.pendulum, { rotation: -10 },
      { rotation: 10, duration: period, ease: 'sine.inOut', yoyo: true, repeat: -1 });
  }
  _stopPendulum() {
    if (this._pendulum) { this._pendulum.kill(); this._pendulum = null; }
    if (this.el.pendulum) gsap.to(this.el.pendulum, { rotation: 0, duration: 0.6, ease: 'sine.out' });
  }

  _startSun(secondsPerTurn) {
    this._stopSun();
    if (!this.el.sunDisc) return;
    this._sunSpin = gsap.to(this.el.sunDisc, {
      rotation: '+=360', duration: secondsPerTurn, ease: 'none', repeat: -1, transformOrigin: '50% 50%',
    });
  }
  _stopSun() { if (this._sunSpin) { this._sunSpin.kill(); this._sunSpin = null; } }

  _startFlutter() {
    this._stopFlutter();
    const wings = this.el.fairySlot?.querySelector('[data-part="wings"]');
    if (!wings) return;
    this._flutter = gsap.to(wings, {
      scaleX: 0.82, duration: 0.8, ease: 'sine.inOut', yoyo: true, repeat: -1, transformOrigin: '50% 60%',
    });
  }
  _stopFlutter() {
    if (this._flutter) { this._flutter.kill(); this._flutter = null; }
    const wings = this.el.fairySlot?.querySelector('[data-part="wings"]');
    if (wings) gsap.set(wings, { scaleX: 1 });
  }
}
