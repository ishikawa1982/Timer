/**
 * scene.js — Choreography for the clock tower, driven by GSAP.
 *
 * The Scene owns all the visual timelines: idle ticking, the multi-phase
 * reunion sequence, the "while ringing" idle vignettes, and the farewell.
 * It talks to the AudioEngine for synchronised sound but knows nothing about
 * the countdown maths — the Timer drives it through explicit method calls.
 *
 * Coordinate notes (see index.html): the stage floor sits at y≈460 in the
 * SVG's 600×640 viewBox. The two figures live in `#char-left-slot` /
 * `#char-right-slot`, positioned by their feet-centre so a simple x/y set
 * places them precisely. The bridge spans the central chasm (x 250–350).
 */

const gsap = window.gsap;

/** Stage geometry constants — tune the whole choreography from here. */
const GEO = {
  centerX: 280,
  groundY: 300, // stage floor inside the arched chamber
  elfHomeX: 214, // behind the left door
  dwarfHomeX: 346, // behind the right door
  elfNearX: 250, // near edge of the chasm, still on the left platform
  dwarfNearX: 310, // near edge of the chasm, right platform
  elfMeetX: 266, // on the bridge, just left of centre
  dwarfMeetX: 294, // on the bridge, just right of centre
  hiddenY: 300,
};

export class Scene {
  /**
   * @param {Document|HTMLElement} root element to query within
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
      pendulum: $('#pendulum'),
      doorLeft: $('#door-left'),
      doorRight: $('#door-right'),
      glowLeft: $('#glow-left'),
      glowRight: $('#glow-right'),
      interiorGlow: $('#interior-glow'),
      bridge: $('#bridge'),
      bridgePlanks: $('#bridge-planks'),
      elfSlot: $('#char-left-slot'),
      dwarfSlot: $('#char-right-slot'),
      particles: $('#particles'),
      chasm: $('#chasm-shadow'),
    };
    this.reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    /** @type {gsap.core.Timeline|null} continuous background gear spin */
    this._gearSpin = null;
    /** @type {gsap.core.Timeline|null} pendulum swing */
    this._pendulum = null;
    /** @type {number|null} idle-vignette timeout handle */
    this._idleTimer = null;
    /** @type {gsap.core.Tween|null} continuous wing flutter */
    this._flutter = null;
    this.rewind();
  }

  /** Put every moving part back to the sleeping, doors-closed state. */
  rewind() {
    this.stopIdleLoop();
    this._stopFlutter();
    this._killGearSpin();
    this._stopPendulum();
    // Doors are hinged at their outer edge; a scaleX foreshorten reads as the
    // panel swinging open (SVG has no reliable 3D rotateY).
    gsap.set(this.el.doorLeft, { scaleX: 1, transformOrigin: '0% 50%' });
    gsap.set(this.el.doorRight, { scaleX: 1, transformOrigin: '100% 50%' });
    gsap.set([this.el.glowLeft, this.el.glowRight, this.el.interiorGlow], { opacity: 0 });
    gsap.set(this.el.bridge, { scaleX: 0, transformOrigin: '50% 50%' });
    gsap.set(this.el.elfSlot, { x: GEO.elfHomeX, y: GEO.hiddenY, opacity: 0 });
    gsap.set(this.el.dwarfSlot, { x: GEO.dwarfHomeX, y: GEO.hiddenY, opacity: 0 });
    gsap.set(this.el.whole, { rotation: 0, transformOrigin: '50% 30%' });
    if (this.el.particles) this.el.particles.replaceChildren();
    this._resetCharacterPoses();
  }

  /** Neutral resting pose for both figures. */
  _resetCharacterPoses() {
    for (const slot of [this.el.elfSlot, this.el.dwarfSlot]) {
      if (!slot) continue;
      slot.querySelectorAll('[data-part="arm-front"]').forEach((a) =>
        gsap.set(a, { rotation: 0, transformOrigin: '50% 0%' })
      );
      slot.querySelectorAll('[data-part="blush"]').forEach((b) => gsap.set(b, { opacity: 0 }));
      slot.querySelectorAll('[data-part="flower"]').forEach((f) => gsap.set(f, { opacity: 0 }));
    }
  }

  // ─── Running state (clock is counting down) ─────────────────────────────

  /** Begin the calm ticking look while the countdown runs. */
  startRunning() {
    this._startGearSpin(24); // slow, dignified
    this._startPendulum(1.1);
  }

  /**
   * Update the clock hands from the countdown. The second hand sweeps, the
   * minute/hour hands drift so the face feels alive.
   * @param {number} remainingMs
   * @param {number} totalMs
   */
  setHands(remainingMs, totalMs) {
    const elapsed = totalMs - remainingMs;
    const seconds = elapsed / 1000;
    gsap.set(this.el.handSecond, { rotation: (seconds % 60) * 6, transformOrigin: '50% 100%' });
    gsap.set(this.el.handMinute, { rotation: (seconds / 60) * 6, transformOrigin: '50% 100%' });
    gsap.set(this.el.handHour, { rotation: (seconds / 720) * 6 + 300, transformOrigin: '50% 100%' });
  }

  // ─── Phase 1–6: the reunion ─────────────────────────────────────────────

  /**
   * Play the full "timer finished" choreography and resolve once the two are
   * together on the bridge and the ringing loop has begun.
   * @param {Function} onRinging called when phase 7 (ringing) starts
   */
  playReunion(onRinging) {
    if (this.reduced) return this._playReunionReduced(onRinging);
    const A = this.audio;
    const tl = gsap.timeline({
      onComplete: () => {
        this.startIdleLoop();
        onRinging?.();
      },
    });

    // ① 静寂 — the clock halts and shivers.
    tl.add(() => A.tick(0));
    tl.to(this.el.handSecond, { rotation: '+=0', duration: 0.2 });
    tl.to(this.el.whole, {
      keyframes: [
        { rotation: -1.4, duration: 0.09 },
        { rotation: 1.1, duration: 0.09 },
        { rotation: -0.6, duration: 0.09 },
        { rotation: 0, duration: 0.12 },
      ],
      ease: 'sine.inOut',
    }, 0.1);
    tl.to({}, { duration: 0.7 }); // ~1s of stillness

    // ② 起動 — interior light swells, gears wind up, pendulum wakes.
    tl.add(() => {
      A.winder(0, 1.8);
      A.startGear();
      this._startGearSpin(6); // speed up
      this._startPendulum(0.7);
    });
    tl.to(this.el.interiorGlow, { opacity: 0.9, duration: 1.2, ease: 'sine.in' }, '<');
    tl.to({}, { duration: 1.4 });

    // ③ 扉 — the two wooden doors swing open, warm light spills out.
    tl.add(() => { A.wood(0); A.wood(0.15); });
    tl.to(this.el.doorLeft, { scaleX: 0.12, duration: 1.1, ease: 'power2.inOut', transformOrigin: '0% 50%' }, '>-0.1');
    tl.to(this.el.doorRight, { scaleX: 0.12, duration: 1.1, ease: 'power2.inOut', transformOrigin: '100% 50%' }, '<');
    tl.to([this.el.glowLeft, this.el.glowRight], { opacity: 0.85, duration: 0.9 }, '<0.2');

    // ④ 登場 — both walk in and notice each other, a little shy.
    tl.to(this.el.elfSlot, { opacity: 1, duration: 0.3 }, '>-0.2');
    tl.to(this.el.dwarfSlot, { opacity: 1, duration: 0.3 }, '<');
    tl.add(() => this._startFlutter(), '<');
    tl.add(this._walk(this.el.elfSlot, GEO.elfHomeX, GEO.elfNearX, 1.4), '<');
    tl.add(this._walk(this.el.dwarfSlot, GEO.dwarfHomeX, GEO.dwarfNearX, 1.4), '<');
    tl.add(() => this._blush(this.el.elfSlot), '>-0.2');
    tl.add(() => this._blush(this.el.dwarfSlot), '<');
    tl.to({}, { duration: 0.5 });

    // ⑤ 橋 — a plank bridge is pushed out from the centre by the gears.
    tl.add(() => { A.wood(0); this._pulseGear(); });
    tl.to(this.el.bridge, { scaleX: 1, duration: 1.3, ease: 'back.out(1.4)' }, '<');
    tl.add(() => { A.wood(0.1); A.wood(0.45); }, '<0.3');

    // ⑥ 再会 — they walk to the centre, hold hands, a flower, a bow.
    tl.add(this._walk(this.el.elfSlot, GEO.elfNearX, GEO.elfMeetX, 1.0), '>-0.1');
    tl.add(this._walk(this.el.dwarfSlot, GEO.dwarfNearX, GEO.dwarfMeetX, 1.0), '<');
    tl.add(() => { A.bell(0, 990); this._smile(); }, '>-0.1');
    // Flower gift.
    tl.add(() => this._giftFlower());
    tl.add(() => { A.bell(0, 1180); this._burstParticles(); }, '+=0.2');
    tl.to({}, { duration: 0.6 });

    return tl;
  }

  /** Reduced-motion fallback: gentle fades, no big movement. */
  _playReunionReduced(onRinging) {
    const tl = gsap.timeline({ onComplete: () => { this.startIdleLoop(); onRinging?.(); } });
    tl.to([this.el.glowLeft, this.el.glowRight, this.el.interiorGlow], { opacity: 0.85, duration: 0.6 });
    tl.set(this.el.doorLeft, { scaleX: 0.12, transformOrigin: '0% 50%' });
    tl.set(this.el.doorRight, { scaleX: 0.12, transformOrigin: '100% 50%' });
    tl.set(this.el.bridge, { scaleX: 1 });
    tl.to([this.el.elfSlot, this.el.dwarfSlot], { opacity: 1, duration: 0.6 });
    tl.set(this.el.elfSlot, { x: GEO.elfMeetX });
    tl.set(this.el.dwarfSlot, { x: GEO.dwarfMeetX });
    tl.add(() => { this._smile(); this._giftFlower(); this.audio.bell(0, 990); });
    return tl;
  }

  // ─── Phase 7: while the alarm rings ─────────────────────────────────────

  /** Kick off the weighted-random idle vignettes shown during ringing. */
  startIdleLoop() {
    if (this.reduced) return;
    const vignettes = [
      () => this._laugh(),
      () => this._gaze(),
      () => this._wave(),
      () => this._ringBell(),
      () => this._floatParticle(),
    ];
    const tick = () => {
      const pick = vignettes[Math.floor(Math.random() * vignettes.length)];
      pick();
      this._idleTimer = window.setTimeout(tick, 1600 + Math.random() * 1800);
    };
    this._idleTimer = window.setTimeout(tick, 1200);
  }

  stopIdleLoop() {
    if (this._idleTimer != null) {
      clearTimeout(this._idleTimer);
      this._idleTimer = null;
    }
  }

  // ─── Phase 8: farewell ──────────────────────────────────────────────────

  /**
   * Play the STOP choreography and resolve when the clock is quiet again.
   * @param {Function} onDone
   */
  playFarewell(onDone) {
    this.stopIdleLoop();
    if (this.reduced) return this._playFarewellReduced(onDone);
    const A = this.audio;
    const tl = gsap.timeline({
      onComplete: () => {
        this._stopFlutter();
        this._killGearSpin();
        this._stopPendulum();
        A.stopGear();
        onDone?.();
      },
    });

    // A farewell bell / tower chime.
    tl.add(() => { A.chime(0); this._burstParticles('#f6c65b'); });
    tl.add(() => this._wave(), '<');
    tl.to({}, { duration: 0.9 });

    // Walk back apart.
    tl.add(this._walk(this.el.elfSlot, GEO.elfMeetX, GEO.elfHomeX, 1.5), '>-0.1');
    tl.add(this._walk(this.el.dwarfSlot, GEO.dwarfMeetX, GEO.dwarfHomeX, 1.5), '<');
    tl.add(() => this._wave(), '<0.3');

    // Bridge retracts into the tower.
    tl.add(() => A.wood(0), '<0.4');
    tl.to(this.el.bridge, { scaleX: 0, duration: 1.0, ease: 'power2.in' }, '<');

    // Figures slip back behind the doors.
    tl.to([this.el.elfSlot, this.el.dwarfSlot], { opacity: 0, duration: 0.4 }, '>-0.3');

    // Doors close, light fades, gears wind down.
    tl.add(() => { A.wood(0); A.wood(0.2); });
    tl.to(this.el.doorLeft, { scaleX: 1, duration: 1.1, ease: 'power2.inOut', transformOrigin: '0% 50%' }, '<');
    tl.to(this.el.doorRight, { scaleX: 1, duration: 1.1, ease: 'power2.inOut', transformOrigin: '100% 50%' }, '<');
    tl.to([this.el.glowLeft, this.el.glowRight, this.el.interiorGlow], { opacity: 0, duration: 1.0 }, '<');
    tl.add(() => { this._startGearSpin(40); this._startPendulum(1.4); }); // wind down slow
    tl.to({}, { duration: 0.6 });
    return tl;
  }

  _playFarewellReduced(onDone) {
    const tl = gsap.timeline({ onComplete: () => { this.audio.stopGear(); onDone?.(); } });
    tl.add(() => this.audio.chime(0));
    tl.to([this.el.elfSlot, this.el.dwarfSlot], { opacity: 0, duration: 0.6 });
    tl.set(this.el.doorLeft, { scaleX: 1, transformOrigin: '0% 50%' });
    tl.set(this.el.doorRight, { scaleX: 1, transformOrigin: '100% 50%' });
    tl.set(this.el.bridge, { scaleX: 0 });
    tl.to([this.el.glowLeft, this.el.glowRight, this.el.interiorGlow], { opacity: 0, duration: 0.6 });
    return tl;
  }

  // ─── Movement + expression helpers ──────────────────────────────────────

  /** A walking tween with a gentle bob and leg swing. */
  _walk(slot, fromX, toX, duration) {
    const tl = gsap.timeline();
    tl.fromTo(slot, { x: fromX }, { x: toX, duration, ease: 'power1.inOut' }, 0);
    // Vertical bob.
    tl.to(slot, {
      y: `-=6`, duration: duration / 6, ease: 'sine.inOut',
      yoyo: true, repeat: 5,
    }, 0);
    // Leg swing.
    const legL = slot.querySelector('[data-part="leg-l"]');
    const legR = slot.querySelector('[data-part="leg-r"]');
    if (legL && legR) {
      tl.to(legL, { rotation: 12, duration: duration / 6, ease: 'sine.inOut', yoyo: true, repeat: 5, transformOrigin: '50% 0%' }, 0);
      tl.to(legR, { rotation: -12, duration: duration / 6, ease: 'sine.inOut', yoyo: true, repeat: 5, transformOrigin: '50% 0%' }, 0);
    }
    // Settle legs.
    tl.to([legL, legR].filter(Boolean), { rotation: 0, duration: 0.2 });
    return tl;
  }

  _blush(slot) {
    slot.querySelectorAll('[data-part="blush"]').forEach((b) =>
      gsap.to(b, { opacity: 0.75, duration: 0.5, ease: 'sine.out' })
    );
    const head = slot.querySelector('[data-part="head"]');
    if (head) gsap.to(head, { rotation: slot === this.el.elfSlot ? 6 : -6, duration: 0.6, ease: 'sine.inOut', transformOrigin: '50% 100%' });
  }

  _smile() {
    // Tilt heads together, arms reach for a handhold.
    const eHead = this.el.elfSlot.querySelector('[data-part="head"]');
    const dHead = this.el.dwarfSlot.querySelector('[data-part="head"]');
    if (eHead) gsap.to(eHead, { rotation: 8, duration: 0.6, ease: 'sine.inOut', transformOrigin: '50% 100%' });
    if (dHead) gsap.to(dHead, { rotation: -8, duration: 0.6, ease: 'sine.inOut', transformOrigin: '50% 100%' });
    const eArm = this.el.elfSlot.querySelector('[data-part="arm-front"]');
    const dArm = this.el.dwarfSlot.querySelector('[data-part="arm-front"]');
    if (eArm) gsap.to(eArm, { rotation: -34, duration: 0.7, ease: 'back.out(2)', transformOrigin: '50% 0%' });
    if (dArm) gsap.to(dArm, { rotation: 34, duration: 0.7, ease: 'back.out(2)', transformOrigin: '50% 0%' });
  }

  _giftFlower() {
    const flower = this.el.elfSlot.querySelector('[data-part="flower"]');
    if (flower) {
      gsap.to(flower, { opacity: 1, duration: 0.4 });
      gsap.fromTo(flower, { scale: 0.4, transformOrigin: '50% 100%' }, { scale: 1, duration: 0.5, ease: 'back.out(2.5)' });
    }
    // The king bows.
    const dHead = this.el.dwarfSlot.querySelector('[data-part="head"]');
    const dwarf = this.el.dwarfSlot.querySelector('.character');
    if (dwarf) gsap.to(dwarf, { rotation: 10, duration: 0.5, yoyo: true, repeat: 1, ease: 'sine.inOut', transformOrigin: '50% 100%' });
    this.audio.bell(0, 1320);
  }

  // ─── Idle vignettes (phase 7) ───────────────────────────────────────────

  _laugh() {
    for (const slot of [this.el.elfSlot, this.el.dwarfSlot]) {
      const head = slot.querySelector('[data-part="head"]');
      if (head) gsap.to(head, { y: '-=4', duration: 0.16, yoyo: true, repeat: 3, ease: 'sine.inOut' });
    }
    this.audio.bell(0, 1046);
  }

  _gaze() {
    const eHead = this.el.elfSlot.querySelector('[data-part="head"]');
    const dHead = this.el.dwarfSlot.querySelector('[data-part="head"]');
    if (eHead) gsap.to(eHead, { rotation: 10, duration: 0.8, yoyo: true, repeat: 1, ease: 'sine.inOut', transformOrigin: '50% 100%' });
    if (dHead) gsap.to(dHead, { rotation: -10, duration: 0.8, yoyo: true, repeat: 1, ease: 'sine.inOut', transformOrigin: '50% 100%' });
    this._floatParticle('#ff9ab5', '♥');
  }

  _wave() {
    const arm = this.el.dwarfSlot.querySelector('[data-part="arm-front"]');
    const arm2 = this.el.elfSlot.querySelector('[data-part="arm-front"]');
    if (arm) gsap.to(arm, { rotation: 46, duration: 0.22, yoyo: true, repeat: 3, ease: 'sine.inOut', transformOrigin: '50% 0%' });
    if (arm2) gsap.to(arm2, { rotation: -46, duration: 0.22, yoyo: true, repeat: 3, ease: 'sine.inOut', transformOrigin: '50% 0%' });
  }

  _ringBell() {
    this.audio.bell(0, 1320);
    this.audio.bell(0.18, 1560);
    this._floatParticle('#ffd76a', '✦');
  }

  // ─── Particle effects ───────────────────────────────────────────────────

  /** Emit a small celebratory burst of hearts / stars / petals. */
  _burstParticles(tint) {
    const glyphs = ['♥', '✦', '❀', '✧', '♪'];
    const colors = tint ? [tint] : ['#ff9ab5', '#ffd76a', '#f4a8c0', '#8fd0e6', '#f6c65b'];
    for (let i = 0; i < 14; i++) {
      const glyph = glyphs[Math.floor(Math.random() * glyphs.length)];
      const color = colors[Math.floor(Math.random() * colors.length)];
      this._spawnParticle(GEO.centerX + (Math.random() - 0.5) * 90, GEO.groundY - 70, glyph, color, true);
    }
  }

  /** A single drifting glyph (used by idle vignettes). */
  _floatParticle(color = '#ff9ab5', glyph = '♥') {
    this._spawnParticle(GEO.centerX + (Math.random() - 0.5) * 60, GEO.groundY - 60, glyph, color, false);
  }

  _spawnParticle(x, y, glyph, color, burst) {
    if (!this.el.particles) return;
    const t = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    t.setAttribute('x', x);
    t.setAttribute('y', y);
    t.setAttribute('fill', color);
    t.setAttribute('font-size', burst ? 16 + Math.random() * 10 : 15);
    t.setAttribute('text-anchor', 'middle');
    t.textContent = glyph;
    this.el.particles.appendChild(t);
    const dx = (Math.random() - 0.5) * (burst ? 120 : 40);
    const dy = -(50 + Math.random() * (burst ? 90 : 50));
    gsap.fromTo(t,
      { opacity: 0, scale: 0.4, transformOrigin: '50% 50%' },
      {
        opacity: 1, scale: 1, duration: 0.3, ease: 'back.out(2)',
        onComplete: () => {
          gsap.to(t, {
            x: dx, y: dy, opacity: 0, rotation: (Math.random() - 0.5) * 90,
            duration: 1.4 + Math.random(), ease: 'power1.out',
            onComplete: () => t.remove(),
          });
        },
      }
    );
  }

  // ─── Background mechanics ────────────────────────────────────────────────

  _startGearSpin(secondsPerTurn) {
    this._killGearSpin();
    if (!this.el.gearsBack) return;
    // Relative "+=" keeps the rotation seamless when the spin is restarted at
    // a different speed mid-turn (absolute targets would snap back).
    this._gearSpin = gsap.to(this.el.gearsBack.children, {
      rotation: (i) => (i % 2 === 0 ? '+=360' : '-=360'),
      duration: secondsPerTurn,
      ease: 'none',
      repeat: -1,
      transformOrigin: '50% 50%',
    });
  }

  _pulseGear() {
    if (!this.el.gearsBack) return;
    gsap.fromTo(this.el.gearsBack, { rotation: 0 }, { rotation: 14, duration: 0.3, yoyo: true, repeat: 1, ease: 'power2.inOut', transformOrigin: '50% 50%' });
  }

  _killGearSpin() {
    if (this._gearSpin) { this._gearSpin.kill(); this._gearSpin = null; }
  }

  _startPendulum(period) {
    this._stopPendulum();
    if (!this.el.pendulum) return;
    gsap.set(this.el.pendulum, { transformOrigin: '50% 0%' });
    this._pendulum = gsap.fromTo(this.el.pendulum,
      { rotation: -11 },
      { rotation: 11, duration: period, ease: 'sine.inOut', yoyo: true, repeat: -1 }
    );
  }

  _stopPendulum() {
    if (this._pendulum) { this._pendulum.kill(); this._pendulum = null; }
    if (this.el.pendulum) gsap.to(this.el.pendulum, { rotation: 0, duration: 0.6, ease: 'sine.out' });
  }

  /** Gentle, continuous flutter of the fairy's dragonfly wings. */
  _startFlutter() {
    this._stopFlutter();
    const wings = this.el.elfSlot?.querySelector('[data-part="wings"]');
    if (!wings) return;
    this._flutter = gsap.to(wings, {
      scaleX: 0.84, duration: 0.85, ease: 'sine.inOut',
      yoyo: true, repeat: -1, transformOrigin: '50% 60%',
    });
  }

  _stopFlutter() {
    if (this._flutter) { this._flutter.kill(); this._flutter = null; }
    const wings = this.el.elfSlot?.querySelector('[data-part="wings"]');
    if (wings) gsap.set(wings, { scaleX: 1 });
  }
}
