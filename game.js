/* ==========================================================================
   AZIMUTH AQUEDUCT - GAME ENGINE
   Sections:
   1. Config & Constants
   2. Level Data
   3. State & Audio
   4. Input Handling
   5. Update & Collisions
   6. Render & HUD
   7. UI / Screens & Loop
   ========================================================================== */

(() => {
  "use strict";

  // ------------------------------------------------------------------------
  // 1. CONFIG & CONSTANTS
  // ------------------------------------------------------------------------
  const CONFIG = {
    canvasWidth: 960,
    canvasHeight: 600,
    fixedDt: 1 / 60,
    maxFrameDt: 0.05,
    zeroFrictionDamping: 0.995,
    highFrictionRotateSpeed: 88, // deg/sec
    zeroFrictionAccel: 210, // deg/sec^2
    fineRotateStep: 1, // deg
    baseLiftSpeed: 0.24, // progress/sec at 1x friction
    zeroFrictionLiftMult: 2.5,
    zeroFrictionSlideBack: 0.06, // progress/sec when outside window
    roomToggleCooldown: 2.0, // seconds
    roomFlipAnimDuration: 0.35, // seconds
    stormTelegraphDuration: 3.0, // seconds
    parcelRespawnDelay: 1.1, // seconds
    hintRevealDelay: 10.0, // seconds of misalignment before faint tick in L2
    rigHitRadius: 36,
    parcelRadius: 9,
    deliveryBasePoints: 100,
    speedBonusMultiplier: 2
  };

  // ------------------------------------------------------------------------
  // 2. LEVEL DATA
  // ------------------------------------------------------------------------
  const LEVELS = {
    1: {
      id: 1,
      name: "Calm Waters",
      subtitle: "Guided Tutorial — Align your Archimedes screw rig and lift 5 water parcels into the cistern.",
      requiredParcels: 5,
      maxLost: 3,
      timeLimit: 120,
      tolerance: 15,
      showTargetArc: true,
      showHintTickAfter: null,
      rooms: [
        {
          id: "west",
          name: "West Channel",
          friction: "HIGH",
          cooldown: 0,
          flipAnim: 0,
          linkedTo: null,
          bounds: { x: 48, y: 108, w: 420, h: 452 }
        },
        {
          id: "east",
          name: "East Sound",
          friction: "ZERO",
          cooldown: 0,
          flipAnim: 0,
          linkedTo: null,
          bounds: { x: 492, y: 108, w: 420, h: 452 }
        }
      ],
      rigs: [
        {
          id: 0,
          label: "Rig I",
          x: 255,
          y: 455,
          roomId: "west",
          needleAngle: 295,
          angularVelocity: 0,
          effectiveAngle: 295,
          declinationOffset: 0,
          inStorm: false,
          wobblePhase: 0,
          misalignedTime: 0
        }
      ],
      nodes: [
        { id: 0, rigId: 0, x: 255, y: 455, targetBearing: 25, nextNodeId: 1, cisternId: null, parcelProgress: 0, hasParcel: true, respawnTimer: 0, helixPhase: 0 },
        { id: 1, rigId: 0, x: 315, y: 325, targetBearing: 345, nextNodeId: 2, cisternId: null, parcelProgress: 0, hasParcel: false, respawnTimer: 0, helixPhase: 0 },
        { id: 2, rigId: 0, x: 255, y: 195, targetBearing: 15, nextNodeId: null, cisternId: 0, parcelProgress: 0, hasParcel: false, respawnTimer: 0, helixPhase: 0 }
      ],
      cisterns: [
        { id: 0, label: "North Cistern", x: 255, y: 145, w: 112, h: 46, fillLevel: 0, capacity: 5, flashTimer: 0 }
      ],
      storms: [
        {
          id: "l1-gentle-storm",
          x: 285,
          y: 300,
          radius: 58,
          vx: 14,
          vy: -6,
          waypoints: [
            { x: 185, y: 330 },
            { x: 385, y: 270 }
          ],
          waypointIndex: 1,
          speed: 18,
          declination: 24,
          telegraphTimer: 0,
          active: false,
          spawnAtElapsed: 100, // Appears in final 20s of 120s timer
          swirlPhase: 0,
          blocksRoute: false
        }
      ],
      tutorialSteps: [
        {
          id: 1,
          title: "Step 1 · Select Rig",
          text: "Click Rig I on the chart (or press 1 / TAB) to select your azimuth pump rig.",
          check: (s) => s.tutorialFlags.selectedRig
        },
        {
          id: 2,
          title: "Step 2 · Set Bearing",
          text: "Drag around Rig I or press A/D (or ←/→) to turn the red needle into the glowing blue target arc.",
          check: (s) => s.tutorialFlags.alignedNeedle
        },
        {
          id: 3,
          title: "Step 3 · Lift Water",
          text: "Hold the needle inside each node's target bearing so the Archimedes screw lifts the water parcel upward.",
          check: (s) => s.delivered >= 1
        },
        {
          id: 4,
          title: "Step 4 · Toggle Friction",
          text: "Press SPACE to flip room friction between HIGH (steady, 1x speed) and ZERO (drifting momentum, 2.5x speed).",
          check: (s) => s.tutorialFlags.toggledFriction
        },
        {
          id: 5,
          title: "Step 5 · Declination Storm",
          text: "A storm enters late in the run: compare the dashed ghost needle against the red needle and compensate!",
          check: (s) => s.tutorialFlags.sawStormOrCompleted
        }
      ]
    },
    2: {
      id: 2,
      name: "Storm Season",
      subtitle: "Twin Aqueducts — Deliver 6 parcels to each cistern (12 total) across linked friction rooms and shifting storms.",
      requiredParcels: 12,
      maxLost: 5,
      timeLimit: 180,
      tolerance: 10,
      showTargetArc: false,
      showHintTickAfter: 10,
      rooms: [
        {
          id: "nw",
          name: "NW Basin",
          friction: "HIGH",
          cooldown: 0,
          flipAnim: 0,
          linkedTo: "sw",
          bounds: { x: 46, y: 104, w: 424, h: 220 }
        },
        {
          id: "ne",
          name: "NE Basin",
          friction: "ZERO",
          cooldown: 0,
          flipAnim: 0,
          linkedTo: "se",
          bounds: { x: 490, y: 104, w: 424, h: 220 }
        },
        {
          id: "sw",
          name: "SW Shoals",
          friction: "ZERO",
          cooldown: 0,
          flipAnim: 0,
          linkedTo: "nw",
          bounds: { x: 46, y: 336, w: 424, h: 224 }
        },
        {
          id: "se",
          name: "SE Trench",
          friction: "HIGH",
          cooldown: 0,
          flipAnim: 0,
          linkedTo: "ne",
          bounds: { x: 490, y: 336, w: 424, h: 224 }
        }
      ],
      rigs: [
        {
          id: 0,
          label: "Rig I",
          x: 165,
          y: 485,
          roomId: "sw",
          needleAngle: 80,
          angularVelocity: 0,
          effectiveAngle: 80,
          declinationOffset: 0,
          inStorm: false,
          wobblePhase: 0,
          misalignedTime: 0
        },
        {
          id: 1,
          label: "Rig II",
          x: 480,
          y: 485,
          roomId: "se",
          needleAngle: 270,
          angularVelocity: 0,
          effectiveAngle: 270,
          declinationOffset: 0,
          inStorm: false,
          wobblePhase: 1.4,
          misalignedTime: 0
        },
        {
          id: 2,
          label: "Rig III",
          x: 785,
          y: 485,
          roomId: "se",
          needleAngle: 40,
          angularVelocity: 0,
          effectiveAngle: 40,
          declinationOffset: 0,
          inStorm: false,
          wobblePhase: 2.8,
          misalignedTime: 0
        }
      ],
      nodes: [
        // West Chain (4 nodes -> Cistern 0)
        { id: 0, rigId: 0, x: 165, y: 485, targetBearing: 10, nextNodeId: 1, cisternId: null, parcelProgress: 0, hasParcel: true, respawnTimer: 0, helixPhase: 0 },
        { id: 1, rigId: 0, x: 145, y: 385, targetBearing: 345, nextNodeId: 2, cisternId: null, parcelProgress: 0, hasParcel: false, respawnTimer: 0, helixPhase: 0 },
        { id: 2, rigId: 0, x: 175, y: 275, targetBearing: 20, nextNodeId: 3, cisternId: null, parcelProgress: 0, hasParcel: false, respawnTimer: 0, helixPhase: 0 },
        { id: 3, rigId: 0, x: 195, y: 185, targetBearing: 355, nextNodeId: null, cisternId: 0, parcelProgress: 0, hasParcel: false, respawnTimer: 0, helixPhase: 0 },

        // Center Cross-Chain (4 nodes -> splits to Cistern 0 or Rig III)
        { id: 4, rigId: 1, x: 480, y: 485, targetBearing: 325, nextNodeId: 5, cisternId: null, parcelProgress: 0, hasParcel: true, respawnTimer: 0, helixPhase: 0 },
        { id: 5, rigId: 1, x: 375, y: 375, targetBearing: 340, nextNodeId: 6, cisternId: null, parcelProgress: 0, hasParcel: false, respawnTimer: 0, helixPhase: 0 },
        { id: 6, rigId: 1, x: 325, y: 265, targetBearing: 315, nextNodeId: 7, cisternId: null, parcelProgress: 0, hasParcel: false, respawnTimer: 0, helixPhase: 0 },
        { id: 7, rigId: 1, x: 245, y: 185, targetBearing: 350, nextNodeId: null, cisternId: 0, parcelProgress: 0, hasParcel: false, respawnTimer: 0, helixPhase: 0 },

        // East Chain (5 nodes -> Cistern 1)
        { id: 8, rigId: 2, x: 785, y: 485, targetBearing: 350, nextNodeId: 9, cisternId: null, parcelProgress: 0, hasParcel: true, respawnTimer: 0, helixPhase: 0 },
        { id: 9, rigId: 2, x: 760, y: 390, targetBearing: 15, nextNodeId: 10, cisternId: null, parcelProgress: 0, hasParcel: false, respawnTimer: 0, helixPhase: 0 },
        { id: 10, rigId: 2, x: 795, y: 295, targetBearing: 335, nextNodeId: 11, cisternId: null, parcelProgress: 0, hasParcel: false, respawnTimer: 0, helixPhase: 0 },
        { id: 11, rigId: 2, x: 765, y: 225, targetBearing: 10, nextNodeId: 12, cisternId: null, parcelProgress: 0, hasParcel: false, respawnTimer: 0, helixPhase: 0 },
        { id: 12, rigId: 2, x: 755, y: 175, targetBearing: 355, nextNodeId: null, cisternId: 1, parcelProgress: 0, hasParcel: false, respawnTimer: 0, helixPhase: 0 }
      ],
      cisterns: [
        { id: 0, label: "West Cistern", x: 220, y: 138, w: 128, h: 42, fillLevel: 0, capacity: 6, flashTimer: 0 },
        { id: 1, label: "East Cistern", x: 755, y: 138, w: 128, h: 42, fillLevel: 0, capacity: 6, flashTimer: 0 }
      ],
      storms: [
        {
          id: "s-blocker-west",
          x: 165,
          y: 330,
          radius: 64,
          vx: 0,
          vy: 0,
          waypoints: [
            { x: 165, y: 330 },
            { x: 185, y: 250 },
            { x: 165, y: 330 }
          ],
          waypointIndex: 1,
          speed: 22,
          declination: -34,
          telegraphTimer: 0,
          active: false,
          spawnAtElapsed: 6,
          swirlPhase: 0,
          blocksRoute: true
        },
        {
          id: "s-drifter-mid",
          x: 420,
          y: 320,
          radius: 56,
          vx: 0,
          vy: 0,
          waypoints: [
            { x: 340, y: 310 },
            { x: 580, y: 340 },
            { x: 420, y: 220 }
          ],
          waypointIndex: 1,
          speed: 34,
          declination: 28,
          telegraphTimer: 0,
          active: false,
          spawnAtElapsed: 14,
          swirlPhase: 1.7,
          blocksRoute: false
        },
        {
          id: "s-sweeper-east",
          x: 775,
          y: 280,
          radius: 54,
          vx: 0,
          vy: 0,
          waypoints: [
            { x: 775, y: 210 },
            { x: 775, y: 410 },
            { x: 660, y: 300 }
          ],
          waypointIndex: 1,
          speed: 29,
          declination: -26,
          telegraphTimer: 0,
          active: false,
          spawnAtElapsed: 24,
          swirlPhase: 3.1,
          blocksRoute: false
        }
      ]
    }
  };

  // ------------------------------------------------------------------------
  // 3. STATE & AUDIO
  // ------------------------------------------------------------------------
  const state = {
    level: 1,
    phase: "MENU", // MENU | LEVEL_INTRO | PLAYING | PAUSED | WIN | LOSE
    timer: 120,
    score: 0,
    bestScores: { 1: 0, 2: 0 },
    delivered: 0,
    lost: 0,
    selectedRig: 0,
    rigs: [],
    nodes: [],
    rooms: [],
    storms: [],
    cisterns: [],
    particles: [],
    toasts: [],
    screenShake: 0,
    roseAngle: 0,
    tutorialStep: 0,
    tutorialFlags: {
      selectedRig: false,
      alignedNeedle: false,
      toggledFriction: false,
      sawStormOrCompleted: false
    }
  };

  const sound = (() => {
    let ctx = null;
    let muted = false;

    function ensureCtx() {
      if (muted) return null;
      if (!ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) ctx = new AudioCtx();
      }
      if (ctx && ctx.state === "suspended") {
        ctx.resume().catch(() => {});
      }
      return ctx;
    }

    function beep(freq, endFreq, duration, type = "sine", gainVal = 0.06) {
      const c = ensureCtx();
      if (!c) return;
      const now = c.currentTime;
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
      }
      gain.gain.setValueAtTime(gainVal, now);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(now);
      osc.stop(now + duration);
    }

    return {
      select() { beep(520, 640, 0.06, "triangle", 0.05); },
      flip() { beep(290, 460, 0.11, "sine", 0.06); },
      deliver() {
        beep(587, 880, 0.12, "triangle", 0.07);
        setTimeout(() => beep(880, 1174, 0.15, "sine", 0.06), 70);
      },
      slosh() { beep(195, 78, 0.24, "sawtooth", 0.08); },
      stormAlert() { beep(340, 260, 0.16, "square", 0.04); },
      win() {
        [523, 659, 784, 1046].forEach((n, idx) => {
          setTimeout(() => beep(n, n * 1.02, 0.18, "triangle", 0.07), idx * 90);
        });
      },
      lose() {
        [330, 277, 220, 165].forEach((n, idx) => {
          setTimeout(() => beep(n, n * 0.92, 0.22, "sawtooth", 0.06), idx * 110);
        });
      },
      toggleMute() {
        muted = !muted;
        if (!muted) ensureCtx();
        return muted;
      },
      isMuted() {
        return muted;
      }
    };
  })();

  function cloneLevelData(levelNum) {
    const src = LEVELS[levelNum];
    return {
      rooms: src.rooms.map((r) => ({ ...r, bounds: { ...r.bounds } })),
      rigs: src.rigs.map((rg) => ({ ...rg })),
      nodes: src.nodes.map((nd) => ({ ...nd })),
      cisterns: src.cisterns.map((c) => ({ ...c })),
      storms: src.storms.map((st) => ({
        ...st,
        waypoints: st.waypoints.map((w) => ({ ...w }))
      }))
    };
  }

  function initLevel(levelNum) {
    const lvl = LEVELS[levelNum] || LEVELS[1];
    const copied = cloneLevelData(lvl.id);

    state.level = lvl.id;
    state.timer = lvl.timeLimit;
    state.score = 0;
    state.delivered = 0;
    state.lost = 0;
    state.selectedRig = 0;
    state.rooms = copied.rooms;
    state.rigs = copied.rigs;
    state.nodes = copied.nodes;
    state.cisterns = copied.cisterns;
    state.storms = copied.storms;
    state.particles = [];
    state.toasts = [];
    state.screenShake = 0;
    state.tutorialStep = 0;
    state.tutorialFlags = {
      selectedRig: false,
      alignedNeedle: false,
      toggledFriction: false,
      sawStormOrCompleted: false
    };

    computeEffectiveAngles();
    state.phase = "LEVEL_INTRO";
    syncUI();
  }

  function addToast(text) {
    state.toasts.push({ text, ttl: 2.4 });
    if (state.toasts.length > 4) state.toasts.shift();
    syncToasts();
  }

  // ------------------------------------------------------------------------
  // 4. INPUT HANDLING
  // ------------------------------------------------------------------------
  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");

  const input = {
    keysDown: new Set(),
    draggingRig: false,
    pointerPos: { x: 0, y: 0 }
  };

  function normalizeAngle360(deg) {
    return ((deg % 360) + 360) % 360;
  }

  function shortestAngleDiff(a, b) {
    // Signed difference in [-180, 180]
    let d = normalizeAngle360(a) - normalizeAngle360(b);
    if (d > 180) d -= 360;
    if (d < -180) d += 360;
    return d;
  }

  function clientToCanvas(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = CONFIG.canvasWidth / Math.max(1, rect.width);
    const scaleY = CONFIG.canvasHeight / Math.max(1, rect.height);
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY
    };
  }

  function azimuthFromCenter(cx, cy, px, py) {
    // 0 deg = North (0, -1), clockwise
    const rad = Math.atan2(py - cy, px - cx);
    return normalizeAngle360((rad * 180) / Math.PI + 90);
  }

  function getRoomById(roomId) {
    return state.rooms.find((r) => r.id === roomId) || null;
  }

  function getRigRoom(rig) {
    return getRoomById(rig.roomId);
  }

  function selectRig(index) {
    if (index < 0 || index >= state.rigs.length) return;
    state.selectedRig = index;
    state.tutorialFlags.selectedRig = true;
    sound.select();
    syncUI();
  }

  function stepNeedleFine(deltaDeg) {
    const rig = state.rigs[state.selectedRig];
    if (!rig) return;
    const room = getRigRoom(rig);
    if (room && room.friction === "ZERO") {
      rig.angularVelocity += deltaDeg * 2.2;
    } else {
      rig.needleAngle = normalizeAngle360(rig.needleAngle + deltaDeg);
      rig.angularVelocity = 0;
    }
    computeEffectiveAngles();
  }

  function toggleSelectedRoomFriction() {
    const rig = state.rigs[state.selectedRig];
    if (!rig) return;
    const room = getRigRoom(rig);
    if (!room) return;
    if (room.cooldown > 0) {
      addToast(`${room.name} cooling down (${room.cooldown.toFixed(1)}s)`);
      return;
    }

    const flipRoom = (rm) => {
      rm.friction = rm.friction === "HIGH" ? "ZERO" : "HIGH";
      rm.cooldown = CONFIG.roomToggleCooldown;
      rm.flipAnim = CONFIG.roomFlipAnimDuration;
    };

    flipRoom(room);
    if (room.linkedTo) {
      const linked = getRoomById(room.linkedTo);
      if (linked) {
        flipRoom(linked);
        addToast(`${room.name} & ${linked.name} flipped → ${room.friction}`);
      } else {
        addToast(`${room.name} → ${room.friction}`);
      }
    } else {
      addToast(`${room.name} → ${room.friction}`);
    }

    state.tutorialFlags.toggledFriction = true;
    sound.flip();
    syncUI();
  }

  canvas.addEventListener("pointerdown", (e) => {
    const pt = clientToCanvas(e.clientX, e.clientY);
    input.pointerPos = pt;

    if (state.phase !== "PLAYING") return;

    // Circle check against each rig hitbox
    let clickedRigIdx = -1;
    for (let i = 0; i < state.rigs.length; i++) {
      const rg = state.rigs[i];
      if (circleCircleOverlap(pt.x, pt.y, 4, rg.x, rg.y, CONFIG.rigHitRadius)) {
        clickedRigIdx = i;
        break;
      }
    }

    if (clickedRigIdx !== -1) {
      selectRig(clickedRigIdx);
      input.draggingRig = true;
      const rg = state.rigs[state.selectedRig];
      const desiredAz = azimuthFromCenter(rg.x, rg.y, pt.x, pt.y);
      const room = getRigRoom(rg);
      if (room && room.friction === "ZERO") {
        const diff = shortestAngleDiff(desiredAz, rg.needleAngle);
        rg.angularVelocity += diff * 0.25;
      } else {
        rg.needleAngle = desiredAz;
        rg.angularVelocity = 0;
      }
      computeEffectiveAngles();
    }
  });

  window.addEventListener("pointermove", (e) => {
    const pt = clientToCanvas(e.clientX, e.clientY);
    input.pointerPos = pt;

    if (!input.draggingRig || state.phase !== "PLAYING") return;
    const rg = state.rigs[state.selectedRig];
    if (!rg) return;

    const desiredAz = azimuthFromCenter(rg.x, rg.y, pt.x, pt.y);
    const room = getRigRoom(rg);
    if (room && room.friction === "ZERO") {
      const diff = shortestAngleDiff(desiredAz, rg.needleAngle);
      rg.angularVelocity += diff * 0.14;
    } else {
      rg.needleAngle = desiredAz;
      rg.angularVelocity = 0;
    }
    computeEffectiveAngles();
  });

  window.addEventListener("pointerup", () => {
    input.draggingRig = false;
  });

  window.addEventListener("keydown", (e) => {
    const code = e.code;

    if (code === "KeyM") {
      sound.toggleMute();
      syncUI();
      return;
    }

    if (code === "KeyR") {
      if (state.phase !== "MENU") {
        initLevel(state.level);
      }
      return;
    }

    if (code === "Escape") {
      if (state.phase === "PLAYING") {
        state.phase = "PAUSED";
        syncUI();
      } else if (state.phase === "PAUSED") {
        state.phase = "PLAYING";
        syncUI();
      }
      return;
    }

    if (code === "Enter") {
      if (state.phase === "LEVEL_INTRO") {
        state.phase = "PLAYING";
        syncUI();
      } else if (state.phase === "WIN") {
        if (state.level < 2) {
          initLevel(state.level + 1);
        } else {
          state.phase = "MENU";
          syncUI();
        }
      } else if (state.phase === "LOSE") {
        initLevel(state.level);
      }
      return;
    }

    if (state.phase !== "PLAYING") return;

    if (code === "Tab") {
      e.preventDefault();
      if (state.rigs.length > 0) {
        selectRig((state.selectedRig + 1) % state.rigs.length);
      }
      return;
    }

    if (code === "Digit1") { selectRig(0); return; }
    if (code === "Digit2") { selectRig(1); return; }
    if (code === "Digit3") { selectRig(2); return; }

    if (code === "Space") {
      e.preventDefault();
      if (!input.keysDown.has("Space")) {
        toggleSelectedRoomFriction();
      }
    }

    if (code === "KeyQ") {
      if (!input.keysDown.has("KeyQ")) {
        stepNeedleFine(-CONFIG.fineRotateStep);
      }
    }

    if (code === "KeyE") {
      if (!input.keysDown.has("KeyE")) {
        stepNeedleFine(CONFIG.fineRotateStep);
      }
    }

    input.keysDown.add(code);
  });

  window.addEventListener("keyup", (e) => {
    input.keysDown.delete(e.code);
  });

  // ------------------------------------------------------------------------
  // 5. UPDATE & COLLISIONS
  // ------------------------------------------------------------------------
  function circleCircleOverlap(ax, ay, ar, bx, by, br) {
    const dx = ax - bx;
    const dy = ay - by;
    const sumR = ar + br;
    return dx * dx + dy * dy <= sumR * sumR;
  }

  function circleRectOverlap(cx, cy, cr, rx, ry, rw, rh) {
    const closestX = Math.max(rx, Math.min(cx, rx + rw));
    const closestY = Math.max(ry, Math.min(cy, ry + rh));
    const dx = cx - closestX;
    const dy = cy - closestY;
    return dx * dx + dy * dy <= cr * cr;
  }

  function pointToSegmentDistSq(px, py, x1, y1, x2, y2) {
    const vx = x2 - x1;
    const vy = y2 - y1;
    const lenSq = vx * vx + vy * vy;
    if (lenSq === 0) {
      const dx = px - x1;
      const dy = py - y1;
      return dx * dx + dy * dy;
    }
    let t = ((px - x1) * vx + (py - y1) * vy) / lenSq;
    t = Math.max(0, Math.min(1, t));
    const projX = x1 + t * vx;
    const projY = y1 + t * vy;
    const dx = px - projX;
    const dy = py - projY;
    return dx * dx + dy * dy;
  }

  function circleSegmentOverlap(cx, cy, cr, x1, y1, x2, y2) {
    return pointToSegmentDistSq(cx, cy, x1, y1, x2, y2) <= cr * cr;
  }

  function getNodeTargetPos(node) {
    if (node.nextNodeId !== null && node.nextNodeId !== undefined) {
      const next = state.nodes.find((n) => n.id === node.nextNodeId);
      if (next) return { x: next.x, y: next.y };
    }
    if (node.cisternId !== null && node.cisternId !== undefined) {
      const cis = state.cisterns.find((c) => c.id === node.cisternId);
      if (cis) return { x: cis.x, y: cis.y + cis.h * 0.35 };
    }
    return { x: node.x, y: node.y - 80 };
  }

  function computeEffectiveAngles() {
    for (const rig of state.rigs) {
      let offset = 0;
      let hitStorm = false;

      // Check rig circle vs active storm circles, and its outgoing tube segments
      const ownedNodes = state.nodes.filter((n) => n.rigId === rig.id);
      for (const st of state.storms) {
        if (!st.active) continue;
        let overlaps = circleCircleOverlap(rig.x, rig.y, CONFIG.rigHitRadius * 0.7, st.x, st.y, st.radius);
        if (!overlaps) {
          for (const nd of ownedNodes) {
            const tgt = getNodeTargetPos(nd);
            if (circleSegmentOverlap(st.x, st.y, st.radius, nd.x, nd.y, tgt.x, tgt.y)) {
              overlaps = true;
              break;
            }
          }
        }
        if (overlaps) {
          offset += st.declination;
          hitStorm = true;
        }
      }

      rig.declinationOffset = offset;
      rig.inStorm = hitStorm;
      rig.effectiveAngle = normalizeAngle360(rig.needleAngle + offset);
    }
  }

  function spawnParticles(x, y, count, color, speedMin, speedMax) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = speedMin + Math.random() * (speedMax - speedMin);
      state.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 20,
        radius: 2.2 + Math.random() * 2.8,
        color,
        life: 0.45 + Math.random() * 0.45,
        maxLife: 0.9
      });
    }
  }

  function updateRigs(dt) {
    const tol = LEVELS[state.level].tolerance;

    for (let i = 0; i < state.rigs.length; i++) {
      const rig = state.rigs[i];
      const room = getRigRoom(rig);
      const isZeroFriction = room && room.friction === "ZERO";

      let dir = 0;
      if (i === state.selectedRig) {
        if (input.keysDown.has("KeyA") || input.keysDown.has("ArrowLeft")) dir -= 1;
        if (input.keysDown.has("KeyD") || input.keysDown.has("ArrowRight")) dir += 1;
      }

      if (isZeroFriction) {
        if (dir !== 0) {
          rig.angularVelocity += dir * CONFIG.zeroFrictionAccel * dt;
        }
        rig.needleAngle = normalizeAngle360(rig.needleAngle + rig.angularVelocity * dt);
        rig.angularVelocity *= Math.pow(CONFIG.zeroFrictionDamping, dt * 60);
        rig.wobblePhase += dt * (4 + Math.abs(rig.angularVelocity) * 0.05);
      } else {
        if (dir !== 0) {
          rig.needleAngle = normalizeAngle360(rig.needleAngle + dir * CONFIG.highFrictionRotateSpeed * dt);
        }
        rig.angularVelocity = 0;
        rig.wobblePhase = 0;
      }

      // Track misalignment time for Level 2 faint tick aid
      const activeNode = state.nodes.find((n) => n.rigId === rig.id && n.hasParcel);
      if (activeNode) {
        const err = Math.abs(shortestAngleDiff(rig.effectiveAngle, activeNode.targetBearing));
        if (err > tol) {
          rig.misalignedTime += dt;
        } else {
          rig.misalignedTime = 0;
          if (i === state.selectedRig) {
            state.tutorialFlags.alignedNeedle = true;
          }
        }
      } else {
        rig.misalignedTime = 0;
      }
    }

    computeEffectiveAngles();
  }

  function updateRooms(dt) {
    for (const room of state.rooms) {
      if (room.cooldown > 0) {
        room.cooldown = Math.max(0, room.cooldown - dt);
      }
      if (room.flipAnim > 0) {
        room.flipAnim = Math.max(0, room.flipAnim - dt);
      }
    }
  }

  function updateStorms(dt) {
    const lvl = LEVELS[state.level];
    const elapsed = lvl.timeLimit - state.timer;

    for (const st of state.storms) {
      st.swirlPhase += dt * 3.4;

      if (!st.active && elapsed >= st.spawnAtElapsed) {
        if (st.telegraphTimer === 0) {
          sound.stormAlert();
          addToast("Declination storm incoming!");
        }
        st.telegraphTimer += dt;
        if (st.telegraphTimer >= CONFIG.stormTelegraphDuration) {
          st.active = true;
          st.telegraphTimer = 0;
          addToast("Storm active — watch ghost needle!");
          if (state.level === 1) {
            state.tutorialFlags.sawStormOrCompleted = true;
          }
        }
      }

      if (st.active && st.waypoints && st.waypoints.length > 0) {
        const wp = st.waypoints[st.waypointIndex];
        const dx = wp.x - st.x;
        const dy = wp.y - st.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 4) {
          st.waypointIndex = (st.waypointIndex + 1) % st.waypoints.length;
        } else {
          const step = Math.min(dist, st.speed * dt);
          st.vx = (dx / dist) * st.speed;
          st.vy = (dy / dist) * st.speed;
          st.x += (dx / dist) * step;
          st.y += (dy / dist) * step;
        }
      }
    }
  }

  function sloshParcel(node, px, py, reason) {
    node.parcelProgress = 0;
    state.lost += 1;
    state.screenShake = 9;
    sound.slosh();
    spawnParticles(px, py, 16, "#3b8fb8", 40, 140);
    addToast(reason || "Parcel sloshed! (-1 parcel)");

    if (state.lost >= LEVELS[state.level].maxLost) {
      state.phase = "LOSE";
      sound.lose();
      syncUI();
    }
  }

  function updateParcels(dt) {
    const lvl = LEVELS[state.level];
    const tol = lvl.tolerance;

    for (const node of state.nodes) {
      if (!node.hasParcel) {
        if (node.respawnTimer > 0) {
          node.respawnTimer -= dt;
          if (node.respawnTimer <= 0) {
            node.respawnTimer = 0;
            node.hasParcel = true;
            node.parcelProgress = 0;
          }
        }
        continue;
      }

      const rig = state.rigs[node.rigId];
      const room = rig ? getRigRoom(rig) : null;
      const isZero = room && room.friction === "ZERO";
      const diff = Math.abs(shortestAngleDiff(rig.effectiveAngle, node.targetBearing));
      const aligned = diff <= tol;

      if (aligned) {
        const mult = isZero ? CONFIG.zeroFrictionLiftMult : 1.0;
        node.parcelProgress += CONFIG.baseLiftSpeed * mult * dt;
        node.helixPhase += dt * (isZero ? 22 : 11);
      } else if (isZero) {
        node.parcelProgress = Math.max(0, node.parcelProgress - CONFIG.zeroFrictionSlideBack * dt);
      }

      const tgt = getNodeTargetPos(node);
      const px = node.x + (tgt.x - node.x) * Math.min(1, node.parcelProgress);
      const py = node.y + (tgt.y - node.y) * Math.min(1, node.parcelProgress);

      // Storm vs parcel collision
      for (const st of state.storms) {
        if (!st.active) continue;
        if (circleCircleOverlap(px, py, CONFIG.parcelRadius, st.x, st.y, st.radius)) {
          sloshParcel(node, px, py, "Parcel sloshed by storm!");
          if (state.phase !== "PLAYING") return;
          break;
        }
      }

      if (node.parcelProgress >= 1) {
        node.hasParcel = false;
        node.parcelProgress = 0;

        if (node.nextNodeId !== null && node.nextNodeId !== undefined) {
          const nextNode = state.nodes.find((n) => n.id === node.nextNodeId);
          if (nextNode) {
            nextNode.hasParcel = true;
            nextNode.parcelProgress = 0;
          }
        } else if (node.cisternId !== null && node.cisternId !== undefined) {
          const cis = state.cisterns.find((c) => c.id === node.cisternId);
          if (cis) {
            // Check circle-rect overlap between parcel and cistern intake
            if (circleRectOverlap(tgt.x, tgt.y, CONFIG.parcelRadius + 4, cis.x - cis.w / 2, cis.y - cis.h / 2, cis.w, cis.h)) {
              if (cis.fillLevel < cis.capacity) {
                cis.fillLevel += 1;
                cis.flashTimer = 0.45;
              }
              state.delivered += 1;
              const bonus = Math.round(state.timer * CONFIG.speedBonusMultiplier);
              state.score += CONFIG.deliveryBasePoints + bonus;
              if (state.score > state.bestScores[state.level]) {
                state.bestScores[state.level] = state.score;
              }
              sound.deliver();
              spawnParticles(cis.x, cis.y + cis.h * 0.3, 18, "#459bc4", 35, 120);

              if (cis.fillLevel >= cis.capacity) {
                addToast(`${cis.label} full!`);
              } else {
                addToast(`Delivered! +${CONFIG.deliveryBasePoints + bonus} pts`);
              }

              // Respawn new parcel at starting node of this chain
              const chainStart = state.nodes.find((n) => n.rigId === node.rigId && n.id === getChainRootId(node.rigId));
              if (chainStart) {
                chainStart.respawnTimer = CONFIG.parcelRespawnDelay;
              }

              if (state.delivered >= lvl.requiredParcels) {
                state.tutorialFlags.sawStormOrCompleted = true;
                state.phase = "WIN";
                sound.win();
                syncUI();
                return;
              }
            }
          }
        }
      }
    }
  }

  function getChainRootId(rigId) {
    const owned = state.nodes.filter((n) => n.rigId === rigId);
    if (owned.length === 0) return 0;
    return Math.min(...owned.map((n) => n.id));
  }

  function updateParticlesAndToasts(dt) {
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 120 * dt;
      p.life -= dt;
      if (p.life <= 0) {
        state.particles.splice(i, 1);
      }
    }

    let toastsChanged = false;
    for (let i = state.toasts.length - 1; i >= 0; i--) {
      state.toasts[i].ttl -= dt;
      if (state.toasts[i].ttl <= 0) {
        state.toasts.splice(i, 1);
        toastsChanged = true;
      }
    }
    if (toastsChanged) syncToasts();

    if (state.screenShake > 0) {
      state.screenShake = Math.max(0, state.screenShake - dt * 28);
    }

    for (const cis of state.cisterns) {
      if (cis.flashTimer > 0) {
        cis.flashTimer = Math.max(0, cis.flashTimer - dt);
      }
    }
  }

  function updateTutorial(dt) {
    if (state.level !== 1) return;
    const steps = LEVELS[1].tutorialSteps;
    while (state.tutorialStep < steps.length && steps[state.tutorialStep].check(state)) {
      state.tutorialStep += 1;
      syncTutorialScroll();
    }
    if (state.tutorialStep === steps.length - 1) {
      const elapsed = LEVELS[1].timeLimit - state.timer;
      if (elapsed >= 97) {
        state.tutorialFlags.sawStormOrCompleted = true;
        syncTutorialScroll();
      }
    }
  }

  function update(dt) {
    state.roseAngle = normalizeAngle360(state.roseAngle + dt * 2.5);

    if (state.phase !== "PLAYING") {
      updateParticlesAndToasts(dt);
      return;
    }

    state.timer -= dt;
    if (state.timer <= 0) {
      state.timer = 0;
      state.phase = "LOSE";
      sound.lose();
      syncUI();
      return;
    }

    updateRooms(dt);
    updateStorms(dt);
    updateRigs(dt);
    updateParcels(dt);
    updateParticlesAndToasts(dt);
    updateTutorial(dt);
    syncHudValues();
  }

  // ------------------------------------------------------------------------
  // 6. RENDER & HUD
  // ------------------------------------------------------------------------
  function drawSeaChartBackground() {
    // Aged parchment base gradient
    const grad = ctx.createRadialGradient(480, 300, 80, 480, 300, 620);
    grad.addColorStop(0, "#f5e9cf");
    grad.addColorStop(0.65, "#e6d2ab");
    grad.addColorStop(1, "#cbb184");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, CONFIG.canvasWidth, CONFIG.canvasHeight);

    // Muted teal sea insets in outer corners
    ctx.save();
    ctx.fillStyle = "rgba(61, 111, 115, 0.16)";
    ctx.beginPath();
    ctx.arc(70, 540, 120, 0, Math.PI * 2);
    ctx.arc(895, 535, 130, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Procedural parchment grain speckles (deterministic pattern feel)
    ctx.save();
    ctx.fillStyle = "rgba(74, 53, 37, 0.045)";
    for (let y = 12; y < CONFIG.canvasHeight; y += 18) {
      for (let x = 14; x < CONFIG.canvasWidth; x += 22) {
        const jx = x + ((y * 7) % 9) - 4;
        const jy = y + ((x * 5) % 7) - 3;
        ctx.fillRect(jx, jy, 2, 1.5);
      }
    }
    ctx.restore();

    // Latitude / Longitude cartographic grid
    ctx.save();
    ctx.strokeStyle = "rgba(74, 53, 37, 0.14)";
    ctx.lineWidth = 1;
    for (let x = 120; x < CONFIG.canvasWidth; x += 120) {
      ctx.beginPath();
      ctx.moveTo(x, 96);
      ctx.lineTo(x, CONFIG.canvasHeight - 16);
      ctx.stroke();
    }
    for (let y = 140; y < CONFIG.canvasHeight; y += 90) {
      ctx.beginPath();
      ctx.moveTo(24, y);
      ctx.lineTo(CONFIG.canvasWidth - 24, y);
      ctx.stroke();
    }

    // Hand-drawn-looking dashed rhumb lines radiating from compass rose
    const roseX = 855;
    const roseY = 152;
    ctx.setLineDash([6, 6]);
    ctx.strokeStyle = "rgba(140, 98, 35, 0.25)";
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      ctx.beginPath();
      ctx.moveTo(roseX, roseY);
      ctx.lineTo(roseX + Math.cos(a) * 820, roseY + Math.sin(a) * 520);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // Rotating Compass Rose decoration
    ctx.translate(roseX, roseY);
    ctx.rotate((state.roseAngle * Math.PI) / 180);
    ctx.strokeStyle = "rgba(74, 53, 37, 0.45)";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, 0, 28, 0, Math.PI * 2);
    ctx.stroke();

    for (let p = 0; p < 8; p++) {
      ctx.save();
      ctx.rotate((p * Math.PI) / 4);
      const len = p % 2 === 0 ? 34 : 22;
      ctx.fillStyle = p % 2 === 0 ? "rgba(158, 47, 36, 0.45)" : "rgba(74, 53, 37, 0.35)";
      ctx.beginPath();
      ctx.moveTo(0, -len);
      ctx.lineTo(5, 0);
      ctx.lineTo(-5, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  function drawRooms() {
    for (const rm of state.rooms) {
      const { x, y, w, h } = rm.bounds;
      const isZero = rm.friction === "ZERO";
      const flipScaleX = rm.flipAnim > 0
        ? Math.max(0.25, Math.abs(Math.cos((rm.flipAnim / CONFIG.roomFlipAnimDuration) * Math.PI)))
        : 1;

      ctx.save();
      const cx = x + w / 2;
      const cy = y + h / 2;
      ctx.translate(cx, cy);
      ctx.scale(flipScaleX, 1);
      ctx.translate(-cx, -cy);

      ctx.fillStyle = isZero
        ? "rgba(43, 110, 125, 0.14)"
        : "rgba(124, 77, 43, 0.11)";
      ctx.fillRect(x, y, w, h);

      ctx.strokeStyle = isZero ? "rgba(43, 110, 125, 0.65)" : "rgba(124, 77, 43, 0.65)";
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, w, h);

      // Room header badge inside top-left of room
      ctx.fillStyle = isZero ? "#2b6e7d" : "#7c4d2b";
      ctx.font = "bold 11px Georgia, serif";
      const modeTag = isZero ? "ZERO-FRICTION (2.5x · DRIFT)" : "HIGH-FRICTION (1.0x · STEADY)";
      const linkTag = rm.linkedTo ? ` · LINKED(${rm.linkedTo.toUpperCase()})` : "";
      ctx.fillText(`${rm.name.toUpperCase()} · ${modeTag}${linkTag}`, x + 10, y + 17);

      // Cooldown radial indicator
      if (rm.cooldown > 0) {
        const ratio = rm.cooldown / CONFIG.roomToggleCooldown;
        const cdX = x + w - 22;
        const cdY = y + 18;
        ctx.beginPath();
        ctx.arc(cdX, cdY, 9, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(36, 25, 17, 0.35)";
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(cdX, cdY);
        ctx.arc(cdX, cdY, 9, -Math.PI / 2, -Math.PI / 2 + ratio * Math.PI * 2);
        ctx.closePath();
        ctx.fillStyle = "rgba(158, 47, 36, 0.78)";
        ctx.fill();
      }

      ctx.restore();
    }
  }

  function drawScrewHelix(x1, y1, x2, y2, phase, active) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    if (len < 1) return;
    const angle = Math.atan2(dy, dx);

    ctx.save();
    ctx.translate(x1, y1);
    ctx.rotate(angle);

    // Outer brass/sepia tube casing
    ctx.strokeStyle = "#4a3525";
    ctx.lineWidth = 12;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(len, 0);
    ctx.stroke();

    ctx.strokeStyle = active ? "#d4a349" : "#b89c72";
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(len, 0);
    ctx.stroke();

    // Rotating Archimedes screw threads
    ctx.strokeStyle = active ? "#241911" : "rgba(36, 25, 17, 0.35)";
    ctx.lineWidth = 2;
    const spacing = 12;
    const offset = ((phase % 1) + 1) % 1 * spacing;
    for (let d = offset; d < len - 4; d += spacing) {
      ctx.beginPath();
      ctx.moveTo(d, -4);
      ctx.lineTo(d + 5, 4);
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawAqueductNetwork() {
    const tol = LEVELS[state.level].tolerance;

    // Draw tubes & parcels
    for (const nd of state.nodes) {
      const tgt = getNodeTargetPos(nd);
      const rig = state.rigs[nd.rigId];
      const aligned = rig && Math.abs(shortestAngleDiff(rig.effectiveAngle, nd.targetBearing)) <= tol;
      drawScrewHelix(nd.x, nd.y, tgt.x, tgt.y, nd.helixPhase, aligned && nd.hasParcel);

      // Draw water parcel if present
      if (nd.hasParcel) {
        const px = nd.x + (tgt.x - nd.x) * Math.min(1, nd.parcelProgress);
        const py = nd.y + (tgt.y - nd.y) * Math.min(1, nd.parcelProgress);

        ctx.save();
        ctx.fillStyle = "#2f7fa3";
        ctx.strokeStyle = "#183e52";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(px, py, CONFIG.parcelRadius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Highlight specular dot
        ctx.fillStyle = "#bfe6f7";
        ctx.beginPath();
        ctx.arc(px - 3, py - 3, 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    // Draw node rings and target bearing badges
    for (const nd of state.nodes) {
      ctx.save();
      ctx.fillStyle = "#f4e8cf";
      ctx.strokeStyle = "#4a3525";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(nd.x, nd.y, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Bearing label near node
      ctx.fillStyle = "#241911";
      ctx.font = "bold 10px Georgia, serif";
      ctx.fillText(`${nd.targetBearing}°`, nd.x + 12, nd.y + 4);
      ctx.restore();
    }
  }

  function drawCisterns() {
    for (const cis of state.cisterns) {
      const x = cis.x - cis.w / 2;
      const y = cis.y - cis.h / 2;
      const ratio = Math.max(0, Math.min(1, cis.fillLevel / cis.capacity));

      ctx.save();
      // Cistern stone/brass vessel
      ctx.fillStyle = cis.flashTimer > 0 ? "#fff6dc" : "#e8d6b2";
      ctx.fillRect(x, y, cis.w, cis.h);

      // Animated water fill level
      const fillH = (cis.h - 6) * ratio;
      if (fillH > 0) {
        ctx.fillStyle = "rgba(47, 127, 163, 0.72)";
        ctx.fillRect(x + 3, y + cis.h - 3 - fillH, cis.w - 6, fillH);
      }

      ctx.strokeStyle = "#241911";
      ctx.lineWidth = 2.5;
      ctx.strokeRect(x, y, cis.w, cis.h);

      ctx.fillStyle = "#241911";
      ctx.font = "bold 11px Georgia, serif";
      ctx.textAlign = "center";
      ctx.fillText(`${cis.label}: ${cis.fillLevel}/${cis.capacity}`, cis.x, y + cis.h / 2 + 4);
      ctx.restore();
    }
  }

  function drawRigs() {
    const lvl = LEVELS[state.level];
    const tol = lvl.tolerance;

    for (let i = 0; i < state.rigs.length; i++) {
      const rg = state.rigs[i];
      const isSelected = i === state.selectedRig;
      const activeNode = state.nodes.find((n) => n.rigId === rg.id && n.hasParcel) || state.nodes.find((n) => n.rigId === rg.id);
      const targetDeg = activeNode ? activeNode.targetBearing : 0;

      ctx.save();
      ctx.translate(rg.x, rg.y);

      // Selection halo
      if (isSelected) {
        ctx.strokeStyle = "#d4a349";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, CONFIG.rigHitRadius + 6, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Compass dial body
      ctx.fillStyle = "#fbf2df";
      ctx.strokeStyle = "#241911";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, CONFIG.rigHitRadius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Target bearing aid (Level 1 glowing arc; Level 2 faint tick after 10s misalignment)
      const targetRad = ((targetDeg - 90) * Math.PI) / 180;
      const tolRad = (tol * Math.PI) / 180;
      if (lvl.showTargetArc) {
        ctx.strokeStyle = "rgba(47, 127, 163, 0.52)";
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.arc(0, 0, CONFIG.rigHitRadius - 5, targetRad - tolRad, targetRad + tolRad);
        ctx.stroke();
      } else if (lvl.showHintTickAfter !== null && rg.misalignedTime >= lvl.showHintTickAfter) {
        ctx.strokeStyle = "rgba(158, 47, 36, 0.55)";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(Math.cos(targetRad) * 20, Math.sin(targetRad) * 20);
        ctx.lineTo(Math.cos(targetRad) * 32, Math.sin(targetRad) * 32);
        ctx.stroke();
      }

      // Ghost needle when inside a storm
      if (rg.inStorm) {
        const effRad = ((rg.effectiveAngle - 90) * Math.PI) / 180;
        ctx.save();
        ctx.rotate(effRad);
        ctx.setLineDash([4, 3]);
        ctx.strokeStyle = "#2b6e7d";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(0, 8);
        ctx.lineTo(0, -28);
        ctx.stroke();
        ctx.restore();
      }

      // Real needle (with subtle wobble in zero-friction)
      const wobbleDeg = Math.sin(rg.wobblePhase) * 1.4;
      const realRad = ((rg.needleAngle + wobbleDeg - 90) * Math.PI) / 180;
      ctx.save();
      ctx.rotate(realRad);
      ctx.fillStyle = "#9e2f24";
      ctx.beginPath();
      ctx.moveTo(0, -29);
      ctx.lineTo(5, 0);
      ctx.lineTo(-5, 0);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = "#4a3525";
      ctx.beginPath();
      ctx.moveTo(0, 22);
      ctx.lineTo(4, 0);
      ctx.lineTo(-4, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Center brass pin
      ctx.fillStyle = "#d4a349";
      ctx.strokeStyle = "#241911";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Rig label below dial
      ctx.fillStyle = "#241911";
      ctx.font = "bold 11px Georgia, serif";
      ctx.textAlign = "center";
      ctx.fillText(rg.label, 0, CONFIG.rigHitRadius + 16);

      ctx.restore();
    }
  }

  function drawStorms() {
    for (const st of state.storms) {
      if (!st.active && st.telegraphTimer > 0) {
        // Dashed ink telegraph outline before storm activates
        ctx.save();
        ctx.setLineDash([7, 6]);
        ctx.strokeStyle = "#9e2f24";
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(st.x, st.y, st.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = "#9e2f24";
        ctx.font = "bold 11px Georgia, serif";
        ctx.textAlign = "center";
        ctx.fillText(`STORM ${Math.max(0, CONFIG.stormTelegraphDuration - st.telegraphTimer).toFixed(1)}s`, st.x, st.y);
        ctx.restore();
      } else if (st.active) {
        ctx.save();
        ctx.translate(st.x, st.y);

        // Swirling ink-cloud storm body
        ctx.fillStyle = "rgba(38, 46, 54, 0.34)";
        ctx.strokeStyle = "rgba(28, 34, 40, 0.78)";
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(0, 0, st.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Swirling inner ink arcs
        ctx.rotate(st.swirlPhase);
        ctx.strokeStyle = "rgba(24, 30, 36, 0.65)";
        ctx.lineWidth = 2;
        for (let s = 0; s < 3; s++) {
          ctx.rotate((Math.PI * 2) / 3);
          ctx.beginPath();
          ctx.arc(0, 0, st.radius * 0.55, 0, Math.PI * 1.1);
          ctx.stroke();
        }

        ctx.restore();

        // Declination tag
        ctx.save();
        ctx.fillStyle = "#1c2228";
        ctx.font = "bold 11px Georgia, serif";
        ctx.textAlign = "center";
        const sign = st.declination >= 0 ? "+" : "";
        ctx.fillText(`${sign}${st.declination}°`, st.x, st.y - st.radius - 6);
        ctx.restore();
      }
    }
  }

  function drawParticles() {
    for (const p of state.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function render() {
    ctx.save();
    if (state.screenShake > 0) {
      const sx = (Math.random() - 0.5) * state.screenShake;
      const sy = (Math.random() - 0.5) * state.screenShake;
      ctx.translate(sx, sy);
    }

    drawSeaChartBackground();
    if (state.phase !== "MENU") {
      drawRooms();
      drawAqueductNetwork();
      drawCisterns();
      drawStorms();
      drawRigs();
      drawParticles();
    }
    ctx.restore();
  }

  // ------------------------------------------------------------------------
  // 7. UI / SCREENS & LOOP
  // ------------------------------------------------------------------------
  const ui = {
    hudLevel: document.getElementById("hud-level"),
    hudParcels: document.getElementById("hud-parcels"),
    hudLost: document.getElementById("hud-lost"),
    hudTimer: document.getElementById("hud-timer"),
    hudScore: document.getElementById("hud-score"),
    hudRig: document.getElementById("hud-rig"),
    hudFriction: document.getElementById("hud-friction"),
    hudAngles: document.getElementById("hud-angles"),
    hudStorm: document.getElementById("hud-storm"),
    muteBtn: document.getElementById("mute-btn"),
    helpBtn: document.getElementById("help-btn"),
    closeHelpBtn: document.getElementById("close-help-btn"),
    helpDrawer: document.getElementById("help-drawer"),
    scrollPrompt: document.getElementById("scroll-prompt"),
    scrollTitle: document.getElementById("scroll-title"),
    scrollBody: document.getElementById("scroll-body"),
    scrollProgress: document.getElementById("scroll-progress"),
    toastStack: document.getElementById("toast-stack"),
    screenOverlay: document.getElementById("screen-overlay"),
    screenCard: document.getElementById("screen-card")
  };

  function formatClock(sec) {
    const s = Math.max(0, Math.ceil(sec));
    const mins = Math.floor(s / 60);
    const rem = s % 60;
    return `${String(mins).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
  }

  function syncHudValues() {
    const lvl = LEVELS[state.level] || LEVELS[1];
    ui.hudLevel.textContent = `LVL ${lvl.id} · ${lvl.name.toUpperCase()}`;
    ui.hudParcels.textContent = `PARCELS: ${state.delivered} / ${lvl.requiredParcels}`;
    ui.hudLost.textContent = `LOST: ${state.lost} / ${lvl.maxLost}`;
    ui.hudTimer.textContent = `TIME: ${formatClock(state.timer)}`;
    ui.hudScore.textContent = `SCORE: ${state.score}`;

    const rig = state.rigs[state.selectedRig];
    const room = rig ? getRigRoom(rig) : null;

    ui.hudRig.textContent = rig ? `RIG: ${rig.label}` : "RIG: —";
    if (room) {
      ui.hudFriction.textContent = `FRICTION: ${room.friction}`;
      ui.hudFriction.classList.remove("high-friction", "zero-friction");
      ui.hudFriction.classList.add(room.friction === "ZERO" ? "zero-friction" : "high-friction");
    } else {
      ui.hudFriction.textContent = "FRICTION: —";
    }

    if (rig) {
      const sign = rig.declinationOffset >= 0 ? "+" : "";
      ui.hudAngles.textContent = `NEEDLE: ${Math.round(rig.needleAngle)}° · EFF: ${Math.round(rig.effectiveAngle)}° · DECL: ${sign}${Math.round(rig.declinationOffset)}°`;
    }

    const incomingStorm = state.storms.find((st) => !st.active && st.telegraphTimer > 0);
    const activeStorms = state.storms.filter((st) => st.active);
    if (incomingStorm) {
      const rem = Math.max(0, CONFIG.stormTelegraphDuration - incomingStorm.telegraphTimer);
      ui.hudStorm.textContent = `STORM WARNING: ${rem.toFixed(1)}s`;
      ui.hudStorm.classList.remove("hidden");
    } else if (activeStorms.length > 0) {
      ui.hudStorm.textContent = `ACTIVE STORMS: ${activeStorms.length}`;
      ui.hudStorm.classList.remove("hidden");
    } else {
      ui.hudStorm.classList.add("hidden");
    }

    ui.muteBtn.textContent = sound.isMuted() ? "SFX: OFF" : "SFX: ON";
  }

  function syncTutorialScroll() {
    if (state.level !== 1 || state.phase === "MENU") {
      ui.scrollPrompt.classList.add("hidden");
      return;
    }
    const steps = LEVELS[1].tutorialSteps;
    const idx = Math.min(state.tutorialStep, steps.length - 1);
    const step = steps[idx];
    ui.scrollPrompt.classList.remove("hidden");
    ui.scrollTitle.textContent = step.title;
    ui.scrollBody.textContent = step.text;
    ui.scrollProgress.textContent = `Prompt ${idx + 1} of ${steps.length} · R = Restart · SPACE = Friction`;
  }

  function syncToasts() {
    ui.toastStack.innerHTML = "";
    for (const t of state.toasts) {
      const div = document.createElement("div");
      div.className = "toast-item";
      div.textContent = t.text;
      ui.toastStack.appendChild(div);
    }
  }

  function computeStarRating() {
    const lvl = LEVELS[state.level];
    const timeRatio = state.timer / Math.max(1, lvl.timeLimit);
    if (state.lost === 0 && timeRatio >= 0.35) return 3;
    if (state.lost <= Math.floor(lvl.maxLost / 2) && timeRatio >= 0.15) return 2;
    return 1;
  }

  function syncOverlayScreen() {
    if (state.phase === "PLAYING") {
      ui.screenOverlay.classList.add("hidden");
      return;
    }

    ui.screenOverlay.classList.remove("hidden");
    const lvl = LEVELS[state.level] || LEVELS[1];

    if (state.phase === "MENU") {
      ui.screenCard.innerHTML = `
        <div class="card-kicker">Archimedean Sea Chart Puzzle</div>
        <div class="card-title">Azimuth Aqueduct</div>
        <div class="card-subtitle">
          Align compass azimuth needles to drive screw pumps, flip room friction states, and compensate for declination storms to fill the upper cisterns.
        </div>
        <div class="card-stats">
          <span>Best L1: ${state.bestScores[1]}</span>
          <span>Best L2: ${state.bestScores[2]}</span>
        </div>
        <div class="btn-row">
          <button class="action-btn" id="btn-play-l1">Level 1: Calm Waters</button>
          <button class="action-btn secondary" id="btn-play-l2">Level 2: Storm Season</button>
        </div>
      `;
      document.getElementById("btn-play-l1").addEventListener("click", () => initLevel(1));
      document.getElementById("btn-play-l2").addEventListener("click", () => initLevel(2));
      return;
    }

    if (state.phase === "LEVEL_INTRO") {
      ui.screenCard.innerHTML = `
        <div class="card-kicker">Level ${lvl.id} Briefing</div>
        <div class="card-title">${lvl.name}</div>
        <div class="card-subtitle">${lvl.subtitle}</div>
        <div class="card-stats">
          <span>Goal: ${lvl.requiredParcels} Parcels</span>
          <span>Max Lost: ${lvl.maxLost}</span>
          <span>Limit: ${formatClock(lvl.timeLimit)}</span>
          <span>Window: ±${lvl.tolerance}°</span>
        </div>
        <div class="btn-row">
          <button class="action-btn" id="btn-start-level">Begin Chart (ENTER)</button>
        </div>
      `;
      document.getElementById("btn-start-level").addEventListener("click", () => {
        state.phase = "PLAYING";
        syncUI();
      });
      return;
    }

    if (state.phase === "PAUSED") {
      ui.screenCard.innerHTML = `
        <div class="card-kicker">Chart Suspended</div>
        <div class="card-title">Paused</div>
        <div class="card-subtitle">Level ${lvl.id} — ${lvl.name}</div>
        <div class="btn-row">
          <button class="action-btn" id="btn-resume">Resume (ESC)</button>
          <button class="action-btn secondary" id="btn-restart-pause">Restart (R)</button>
          <button class="action-btn secondary" id="btn-menu-pause">Main Menu</button>
        </div>
      `;
      document.getElementById("btn-resume").addEventListener("click", () => {
        state.phase = "PLAYING";
        syncUI();
      });
      document.getElementById("btn-restart-pause").addEventListener("click", () => initLevel(state.level));
      document.getElementById("btn-menu-pause").addEventListener("click", () => {
        state.phase = "MENU";
        syncUI();
      });
      return;
    }

    if (state.phase === "WIN") {
      const stars = computeStarRating();
      const starStr = "★".repeat(stars) + "☆".repeat(3 - stars);
      const isFinal = state.level >= 2;
      ui.screenCard.innerHTML = `
        <div class="card-kicker">Cisterns Filled</div>
        <div class="card-title">${isFinal ? "Aqueduct Complete!" : "Level Cleared!"}</div>
        <div class="star-row">${starStr}</div>
        <div class="card-subtitle">
          ${isFinal
            ? "You mastered both sea charts through calm waters and storm season."
            : "Proceed to Storm Season for multi-rig chains, linked friction rooms, and shifting storms."}
        </div>
        <div class="card-stats">
          <span>Delivered: ${state.delivered}/${lvl.requiredParcels}</span>
          <span>Lost: ${state.lost}/${lvl.maxLost}</span>
          <span>Time Left: ${formatClock(state.timer)}</span>
          <span>Score: ${state.score}</span>
        </div>
        <div class="btn-row">
          <button class="action-btn" id="btn-win-next">${isFinal ? "Main Menu (ENTER)" : "Next Level (ENTER)"}</button>
          <button class="action-btn secondary" id="btn-win-replay">Replay (R)</button>
        </div>
      `;
      document.getElementById("btn-win-next").addEventListener("click", () => {
        if (!isFinal) initLevel(state.level + 1);
        else {
          state.phase = "MENU";
          syncUI();
        }
      });
      document.getElementById("btn-win-replay").addEventListener("click", () => initLevel(state.level));
      return;
    }

    if (state.phase === "LOSE") {
      const reason = state.timer <= 0 ? "Timer expired before cisterns were filled." : "Too many water parcels were lost to storms.";
      ui.screenCard.innerHTML = `
        <div class="card-kicker">Chart Disrupted</div>
        <div class="card-title">Run Failed</div>
        <div class="card-subtitle">${reason}</div>
        <div class="card-stats">
          <span>Delivered: ${state.delivered}/${lvl.requiredParcels}</span>
          <span>Lost: ${state.lost}/${lvl.maxLost}</span>
          <span>Score: ${state.score}</span>
        </div>
        <div class="btn-row">
          <button class="action-btn" id="btn-try-again">Try Again (ENTER / R)</button>
          <button class="action-btn secondary" id="btn-lose-menu">Main Menu</button>
        </div>
      `;
      document.getElementById("btn-try-again").addEventListener("click", () => initLevel(state.level));
      document.getElementById("btn-lose-menu").addEventListener("click", () => {
        state.phase = "MENU";
        syncUI();
      });
    }
  }

  function syncUI() {
    syncHudValues();
    syncTutorialScroll();
    syncToasts();
    syncOverlayScreen();
  }

  // Help drawer & mute buttons
  ui.helpBtn.addEventListener("click", () => {
    ui.helpDrawer.classList.toggle("hidden");
  });
  ui.closeHelpBtn.addEventListener("click", () => {
    ui.helpDrawer.classList.add("hidden");
  });
  ui.muteBtn.addEventListener("click", () => {
    sound.toggleMute();
    syncHudValues();
  });

  // Fixed-timestep loop with clamped delta-time
  let lastTimestamp = 0;
  let accumulator = 0;

  function frame(timestamp) {
    if (!lastTimestamp) lastTimestamp = timestamp;
    const rawDt = (timestamp - lastTimestamp) / 1000;
    lastTimestamp = timestamp;
    const clampedDt = Math.max(0, Math.min(CONFIG.maxFrameDt, rawDt));

    accumulator += clampedDt;
    while (accumulator >= CONFIG.fixedDt) {
      update(CONFIG.fixedDt);
      accumulator -= CONFIG.fixedDt;
    }

    render();
    requestAnimationFrame(frame);
  }

  // Initial boot
  syncUI();
  requestAnimationFrame(frame);
})();
