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
    }
  };

})();
