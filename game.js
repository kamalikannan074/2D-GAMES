/**
 * G1287: ORRERY SPECTROSCOPE
 * Vanilla JavaScript HTML5 Canvas 2D Game Engine
 */
(function () {
  "use strict";

  const { BAND_ORDER, SPECTRAL_BANDS, SECTORS } = window.ORRERY_DATA;

  // Logical canvas coordinates (16:9-ish single-screen stage)
  const WIDTH = 1120;
  const HEIGHT = 620;
  const CX = WIDTH / 2;
  const CY = HEIGHT / 2;

  // DOM References
  const stageFrame = document.querySelector(".stage-frame");
  const canvasWrapper = document.querySelector(".canvas-wrapper");
  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");
  const spectroCanvas = document.getElementById("spectroCanvas");
  const spectroCtx = spectroCanvas.getContext("2d");

  const hudSectorLabel = document.getElementById("hudSectorLabel");
  const hudIntegrityText = document.getElementById("hudIntegrityText");
  const hudIntegrityBar = document.getElementById("hudIntegrityBar");
  const hudChargeText = document.getElementById("hudChargeText");
  const hudChargeBar = document.getElementById("hudChargeBar");
  const hudObjectiveText = document.getElementById("hudObjectiveText");
  const hudReceptorsText = document.getElementById("hudReceptorsText");
  const hudReceptorPips = document.getElementById("hudReceptorPips");
  const hudProgressText = document.getElementById("hudProgressText");
  const hudProgressBar = document.getElementById("hudProgressBar");
  const hudTimerText = document.getElementById("hudTimerText");
  const hudTimerMode = document.getElementById("hudTimerMode");
  const hudScoreText = document.getElementById("hudScoreText");
  const hudComboText = document.getElementById("hudComboText");
  const hudArmStatus = document.getElementById("hudArmStatus");
  const hudTideStatus = document.getElementById("hudTideStatus");
  const hudDashText = document.getElementById("hudDashText");
  const hudDashBar = document.getElementById("hudDashBar");
  const hudStatusFeed = document.getElementById("hudStatusFeed");

  const overlay = document.getElementById("gameOverlay");
  const menuView = document.getElementById("menuView");
  const howToPlayView = document.getElementById("howToPlayView");
  const levelSelectView = document.getElementById("levelSelectView");
  const statusModalView = document.getElementById("statusModalView");
  const exitView = document.getElementById("exitView");

  const btnStartGame = document.getElementById("btnStartGame");
  const btnHowToPlay = document.getElementById("btnHowToPlay");
  const btnLevelSelect = document.getElementById("btnLevelSelect");
  const btnMenuSound = document.getElementById("btnMenuSound");
  const btnExitGame = document.getElementById("btnExitGame");
  const btnHowToBack = document.getElementById("btnHowToBack");
  const btnHowToStart = document.getElementById("btnHowToStart");
  const levelGrid = document.getElementById("levelGrid");
  const btnLevelBack = document.getElementById("btnLevelBack");
  const btnExitBack = document.getElementById("btnExitBack");
  const btnExitResume = document.getElementById("btnExitResume");

  const overlayKicker = document.getElementById("overlayKicker");
  const overlayTitle = document.getElementById("overlayTitle");
  const overlayDesc = document.getElementById("overlayDesc");
  const overlayBriefing = document.getElementById("overlayBriefing");
  const overlayStats = document.getElementById("overlayStats");
  const btnPrimary = document.getElementById("btnPrimary");
  const btnSecondary = document.getElementById("btnSecondary");
  const btnReturnMenu = document.getElementById("btnReturnMenu");

  const btnAudio = document.getElementById("btnAudio");
  const audioIcon = document.getElementById("audioIcon");
  const btnPause = document.getElementById("btnPause");
  const pauseBtnText = document.getElementById("pauseBtnText");
  const btnRestart = document.getElementById("btnRestart");
  const btnHint = document.getElementById("btnHint");
  const bandButtons = Array.from(document.querySelectorAll(".band-btn"));

  // =========================================================================
  // 1. SPRITE ASSET LOADER
  // =========================================================================
  const SPRITE_MANIFEST = {
    probe: "assets/sprites/probe.svg",
    star_core: "assets/sprites/star_core.svg",
    receptor_HYDROGEN: "assets/sprites/receptor_hydrogen.svg",
    receptor_HELIUM: "assets/sprites/receptor_helium.svg",
    receptor_OXYGEN: "assets/sprites/receptor_oxygen.svg",
    receptor_CARBON: "assets/sprites/receptor_carbon.svg",
    receptor_locked: "assets/sprites/receptor_locked.svg",
    prism: "assets/sprites/prism.svg",
    asteroid: "assets/sprites/asteroid.svg",
    drone: "assets/sprites/drone.svg",
    photon: "assets/sprites/photon.svg"
  };

  const sprites = {};
  let assetsReady = false;

  function loadAllSprites() {
    const entries = Object.entries(SPRITE_MANIFEST);
    const promises = entries.map(([key, src]) => {
      return new Promise((resolve) => {
        const img = new Image();
        img.onload = () => {
          sprites[key] = { img, loaded: true };
          resolve();
        };
        img.onerror = () => {
          sprites[key] = { img: null, loaded: false };
          resolve();
        };
        img.src = src;
      });
    });

    return Promise.all(promises).then(() => {
      assetsReady = true;
    });
  }

  // =========================================================================
  // 2. WEB AUDIO SYNTHESIZER (Zero external audio files required)
  // =========================================================================
  const SoundFX = {
    ctx: null,
    muted: false,
    ambienceStarted: false,
    ambienceGain: null,

    ensureContext() {
      if (this.muted) return null;
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
        }
      }
      if (this.ctx && this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => { });
      }
      if (this.ctx && !this.ambienceStarted) {
        this.startAmbience();
      }
      return this.ctx;
    },

    startAmbience() {
      if (!this.ctx || this.ambienceStarted) return;
      this.ambienceStarted = true;
      try {
        const ac = this.ctx;
        const filter = ac.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.value = 260;

        const master = ac.createGain();
        master.gain.value = this.muted ? 0 : 0.024;
        this.ambienceGain = master;

        const osc1 = ac.createOscillator();
        osc1.type = "sine";
        osc1.frequency.value = 55;

        const osc2 = ac.createOscillator();
        osc2.type = "triangle";
        osc2.frequency.value = 82.41;

        osc1.connect(filter);
        osc2.connect(filter);
        filter.connect(master);
        master.connect(ac.destination);
        osc1.start();
        osc2.start();
      } catch (_err) {
        // Ignore Web Audio errors in headless environments
      }
    },

    setMuted(isMuted) {
      this.muted = isMuted;
      if (this.ambienceGain && this.ctx) {
        try {
          this.ambienceGain.gain.setTargetAtTime(isMuted ? 0 : 0.024, this.ctx.currentTime, 0.08);
        } catch (_err) {
          // Ignore
        }
      }
    },

    buttonClick() {
      this.playTone(780, 0.045, "triangle", 0.035, 420);
    },

    gameOver() {
      [293.66, 246.94, 174.61].forEach((f, idx) => {
        setTimeout(() => this.playTone(f, 0.28, "triangle", 0.075, f * 0.85), idx * 110);
      });
    },

    playTone(freq, duration, type = "sine", volume = 0.08, slideTo = null) {
      const ac = this.ensureContext();
      if (!ac) return;
      const now = ac.currentTime;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), now + duration);
      }
      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(now);
      osc.stop(now + duration);
    },

    fire(bandId) {
      const band = SPECTRAL_BANDS[bandId] || SPECTRAL_BANDS.OXYGEN;
      this.playTone(band.freqHz * 1.4, 0.11, "triangle", 0.06, band.freqHz * 0.75);
    },

    switchBand(bandId) {
      const band = SPECTRAL_BANDS[bandId];
      if (band) this.playTone(band.freqHz, 0.09, "sine", 0.05);
    },

    match(bandId) {
      const band = SPECTRAL_BANDS[bandId] || SPECTRAL_BANDS.OXYGEN;
      this.playTone(band.freqHz, 0.16, "sine", 0.09, band.freqHz * 1.25);
    },

    mismatch() {
      this.playTone(150, 0.14, "sawtooth", 0.05, 110);
    },

    refract() {
      this.playTone(660, 0.14, "sine", 0.07, 990);
      setTimeout(() => this.playTone(880, 0.14, "triangle", 0.05, 1320), 40);
    },

    lockReceptor() {
      [523.25, 659.25, 783.99].forEach((f, idx) => {
        setTimeout(() => this.playTone(f, 0.18, "triangle", 0.07), idx * 55);
      });
    },

    pickup() {
      this.playTone(740, 0.1, "sine", 0.06, 1080);
    },

    dash() {
      this.playTone(320, 0.16, "sine", 0.06, 680);
    },

    hit() {
      this.playTone(135, 0.22, "sawtooth", 0.09, 52);
    },

    sectorClear() {
      [392.0, 493.88, 587.33, 783.99].forEach((f, idx) => {
        setTimeout(() => this.playTone(f, 0.24, "triangle", 0.08), idx * 75);
      });
    },

    tideShift(phase) {
      if (phase === "FLOOD") {
        this.playTone(260, 0.22, "triangle", 0.07, 420);
      } else {
        this.playTone(420, 0.22, "triangle", 0.07, 230);
      }
    }
  };

  // =========================================================================
  // 3. SPRITE COLLISION GEOMETRY HELPERS
  // =========================================================================
  const Collision = {
    circleVsCircle(ax, ay, ar, bx, by, br) {
      const dx = bx - ax;
      const dy = by - ay;
      const sumR = ar + br;
      return dx * dx + dy * dy <= sumR * sumR;
    },

    segmentVsCircle(x1, y1, x2, y2, cx, cy, r) {
      const dx = x2 - x1;
      const dy = y2 - y1;
      const lenSq = dx * dx + dy * dy;
      if (lenSq === 0) return this.circleVsCircle(x1, y1, 0, cx, cy, r);
      let t = ((cx - x1) * dx + (cy - y1) * dy) / lenSq;
      t = Math.max(0, Math.min(1, t));
      const nearX = x1 + t * dx;
      const nearY = y1 + t * dy;
      const distX = cx - nearX;
      const distY = cy - nearY;
      return distX * distX + distY * distY <= r * r;
    },

    rayCircleDistance(ox, oy, angle, cx, cy, r, maxDist = 600) {
      const dx = Math.cos(angle);
      const dy = Math.sin(angle);
      const fx = ox - cx;
      const fy = oy - cy;
      const b = 2 * (fx * dx + fy * dy);
      const c = fx * fx + fy * fy - r * r;
      const disc = b * b - 4 * c;
      if (disc < 0) return null;
      const sqrtDisc = Math.sqrt(disc);
      const t1 = (-b - sqrtDisc) / 2;
      const t2 = (-b + sqrtDisc) / 2;
      if (t1 >= 0 && t1 <= maxDist) return t1;
      if (t2 >= 0 && t2 <= maxDist) return t2;
      return null;
    },

    clampToPlayfield(entity, margin) {
      let clamped = false;
      if (entity.x < margin) {
        entity.x = margin;
        entity.vx = Math.abs(entity.vx) * 0.4;
        clamped = true;
      } else if (entity.x > WIDTH - margin) {
        entity.x = WIDTH - margin;
        entity.vx = -Math.abs(entity.vx) * 0.4;
        clamped = true;
      }
      if (entity.y < margin) {
        entity.y = margin;
        entity.vy = Math.abs(entity.vy) * 0.4;
        clamped = true;
      } else if (entity.y > HEIGHT - margin) {
        entity.y = HEIGHT - margin;
        entity.vy = -Math.abs(entity.vy) * 0.4;
        clamped = true;
      }
      return clamped;
    }
  };

  // =========================================================================
  // 4. CUSTOM STATE VARIABLES & ENTITY COLLECTIONS
  // =========================================================================
  const state = {
    phase: "TITLE", // TITLE | HOW_TO_PLAY | LEVEL_SELECT | PLAYING | PAUSED | TUTORIAL_PREVIEW | SECTOR_CLEAR | GAME_OVER | VICTORY
    sectorIndex: 0,
    activeBand: "HYDROGEN",
    integrity: 100,
    maxIntegrity: 100,
    spectralCharge: 100,
    maxCharge: 100,
    score: 0,
    combo: 1.0,
    comboTimer: 0,
    dashCooldown: 0,
    dashMaxCooldown: 2.2,
    dashActive: 0,
    invulnTimer: 0,
    fireCooldown: 0,
    orreryClock: 0,
    photonSpawnTimer: 0,
    droneRespawnQueue: [],
    screenShake: 0,
    wavePhase: 0,
    shotsFired: 0,
    shotsMatched: 0,
    completedLocks: 0,
    totalLocks: 0,
    completedLockIds: [],
    completedByElement: { HYDROGEN: 0, HELIUM: 0, OXYGEN: 0, CARBON: 0 },
    campaignCompletedLocks: 0,
    incorrectAttempts: 0,
    lockWarningTimer: 0,
    lastWarningMessage: "",
    lossReason: "",
    beamHitTarget: null,
    tutorialPreviewTimer: 0,
    tutorialPreviewDuration: 3.8,
    tidePhase: "EBB",
    tideTimer: 0,
    tideDuration: 5.5,
    tideReversing: false,
    tideCycleCount: 1,
    tideTransitionFlash: 0,
    tideFromFactor: 1,
    tideTargetFactor: 1,
    tideRampProgress: 1,
    tideRampDuration: 0.55,
    epicyclePhase: 0,
    currentTideFactor: 1,
    dualNetworks: false,
    activeNetwork: "ALPHA",
    alphaCompleted: false,
    completedChannels: 0,
    totalChannels: 2,
    channels: {
      ALPHA: { completed: false, validated: false, completedLocks: 0, totalLocks: 0, flashTimer: 0, errorTimer: 0 },
      BETA: { completed: false, validated: false, completedLocks: 0, totalLocks: 0, flashTimer: 0, errorTimer: 0 }
    },
    corePuzzle: {
      enabled: false,
      currentStage: 1,
      totalStages: 5,
      stages: {
        stage1Aligned: false,
        stage2Aligned: false,
        stage3TideMatched: false,
        stage4LocksSealed: false,
        stage5CoreUnlocked: false
      },
      stageFlashTimer: 0
    },
    timeRemaining: null,
    maxAttempts: null,
    attemptsRemaining: null,
    wasBeamEclipsed: false,
    hintTimer: 0,
    levelTransitionTimer: 0,
    statusFeed: "STANDBY — READY FOR LAUNCH"
  };

  // Angle Math Utilities
  function normalizeAngle(a) {
    const twoPi = Math.PI * 2;
    return ((a % twoPi) + twoPi) % twoPi;
  }

  function shortestAngleDiff(from, to) {
    let diff = normalizeAngle(to) - normalizeAngle(from);
    if (diff > Math.PI) diff -= Math.PI * 2;
    if (diff < -Math.PI) diff += Math.PI * 2;
    return diff;
  }

  function radToDeg(rad) {
    return (normalizeAngle(rad) * 180) / Math.PI;
  }

  const spectroscope = {
    angle: -Math.PI / 2,
    targetAngle: -Math.PI / 2,
    angularVel: 0,
    maxAngularSpeed: 2.55,
    armLength: 288,
    alignmentTolerance: 0.135, // ~7.7 deg lock window
    alignedReceptor: null,
    nearestReceptor: null,
    nearestDiff: 0,
    confirmFlash: 0
  };

  const spectroscopeBeta = {
    angle: Math.PI / 2,
    targetAngle: Math.PI / 2,
    angularVel: 0,
    maxAngularSpeed: 2.55,
    armLength: 288,
    alignmentTolerance: 0.135,
    alignedReceptor: null,
    nearestReceptor: null,
    nearestDiff: 0,
    confirmFlash: 0
  };

  function getActiveArm() {
    return state.dualNetworks && state.activeNetwork === "BETA" ? spectroscopeBeta : spectroscope;
  }

  function switchActiveNetwork(nextNet = null) {
    if (!state.dualNetworks || state.phase !== "PLAYING") return;
    state.activeNetwork = nextNet || (state.activeNetwork === "ALPHA" ? "BETA" : "ALPHA");
    const label = state.activeNetwork === "ALPHA" ? "NETWORK ALPHA (CYAN)" : "NETWORK BETA (VIOLET)";
    SoundFX.switchBand(state.activeBand);
    setStatusFeed(`CONTROL FOCUS: ${label}`);
  }

  const probe = {
    x: CX,
    y: CY + 190,
    vx: 0,
    vy: 0,
    radius: 190,
    radialVel: 0,
    angle: -Math.PI / 2,
    size: 46,
    hitRadius: 17,
    thrusting: false,
    hitFlash: 0,
    trail: []
  };

  const input = {
    keys: new Set(),
    mouseX: CX,
    mouseY: CY - 100,
    mouseDown: false,
    dragging: false,
    dragMoved: false,
    dragStartX: 0,
    dragStartY: 0,
    lastDragAngle: 0
  };

  // Active sector dynamic entities
  let currentSector = SECTORS[0];
  let rings = [];
  let receptors = [];
  let prisms = [];
  let asteroids = [];
  let eclipses = [];
  let drones = [];
  let photons = [];
  let pulses = [];
  let sweepers = [];
  let particles = [];
  let shockwaves = [];
  let floatingTexts = [];
  let backgroundStars = [];
  let celestialDust = [];
  let shootingStars = [];
  let shootingStarTimer = 1.8;
  const clearedSectors = loadClearedSectors();

  function loadClearedSectors() {
    try {
      const rawProg = window.localStorage.getItem("g1287_progression");
      if (rawProg) {
        const prog = JSON.parse(rawProg);
        if (prog && Array.isArray(prog.completed)) {
          return new Set(prog.completed.map(Number).filter((n) => Number.isFinite(n) && n >= 1));
        }
      }
      const raw = window.localStorage.getItem("g1287_cleared_sectors");
      const parsed = raw ? JSON.parse(raw) : [];
      return new Set(Array.isArray(parsed) ? parsed.map(Number).filter((n) => Number.isFinite(n) && n >= 1) : []);
    } catch (_err) {
      return new Set();
    }
  }

  function isSectorUnlocked(sectorId) {
    if (sectorId <= 1) return true;
    return clearedSectors.has(sectorId - 1);
  }

  function getHighestUnlockedSector() {
    let highest = 1;
    for (let i = 2; i <= SECTORS.length; i++) {
      if (isSectorUnlocked(i)) highest = i;
      else break;
    }
    return highest;
  }

  function saveClearedSector(sectorId) {
    clearedSectors.add(sectorId);
    try {
      const completedArr = Array.from(clearedSectors).sort((a, b) => a - b);
      window.localStorage.setItem("g1287_cleared_sectors", JSON.stringify(completedArr));
      window.localStorage.setItem(
        "g1287_progression",
        JSON.stringify({
          completed: completedArr,
          highestUnlocked: getHighestUnlockedSector()
        })
      );
    } catch (_err) {
      // Ignore storage errors in restricted environments
    }
  }

  // =========================================================================
  // 5. BACKGROUND STARFIELD & SECTOR INITIALIZATION
  // =========================================================================
  function initBackgroundStars() {
    backgroundStars = [];
    for (let i = 0; i < 120; i++) {
      backgroundStars.push({
        x: Math.random() * WIDTH,
        y: Math.random() * HEIGHT,
        r: 0.6 + Math.random() * 1.7,
        alpha: 0.25 + Math.random() * 0.65,
        twinkleSpeed: 0.8 + Math.random() * 2.2,
        phase: Math.random() * Math.PI * 2
      });
    }

    celestialDust = [];
    for (let i = 0; i < 28; i++) {
      celestialDust.push({
        radius: 90 + Math.random() * 260,
        angle: Math.random() * Math.PI * 2,
        speed: (Math.random() > 0.5 ? 1 : -1) * (0.04 + Math.random() * 0.08),
        r: 1.0 + Math.random() * 1.6,
        alpha: 0.15 + Math.random() * 0.35
      });
    }
  }

  function loadSector(index) {
    state.sectorIndex = index;
    currentSector = SECTORS[index];
    state.orreryClock = 0;
    state.photonSpawnTimer = 0.8;
    state.droneRespawnQueue = [];
    state.dashCooldown = 0;
    state.dashActive = 0;
    state.invulnTimer = 1.0;
    state.fireCooldown = 0;
    state.spectralCharge = Math.max(state.spectralCharge, 75);
    state.shotsFired = 0;
    state.shotsMatched = 0;

    // Position probe & spectroscope arm(s) cleanly at sector start
    const startRadius = Math.min(245, currentSector.rings[currentSector.rings.length - 1].radius);
    spectroscope.angle = -Math.PI / 2;
    spectroscope.targetAngle = -Math.PI / 2;
    spectroscope.angularVel = 0;
    spectroscope.alignedReceptor = null;
    spectroscope.nearestReceptor = null;
    spectroscope.nearestDiff = 0;
    spectroscope.confirmFlash = 0;

    spectroscopeBeta.angle = Math.PI / 2;
    spectroscopeBeta.targetAngle = Math.PI / 2;
    spectroscopeBeta.angularVel = 0;
    spectroscopeBeta.alignedReceptor = null;
    spectroscopeBeta.nearestReceptor = null;
    spectroscopeBeta.nearestDiff = 0;
    spectroscopeBeta.confirmFlash = 0;

    state.dualNetworks = Boolean(currentSector.dualNetworks && currentSector.dualNetworks.enabled);
    state.activeNetwork = "ALPHA";
    state.alphaCompleted = false;
    state.completedChannels = 0;
    state.totalChannels = state.dualNetworks ? 2 : 1;
    state.channels = {
      ALPHA: { completed: false, validated: false, completedLocks: 0, totalLocks: 0, flashTimer: 0, errorTimer: 0 },
      BETA: { completed: false, validated: false, completedLocks: 0, totalLocks: 0, flashTimer: 0, errorTimer: 0 }
    };
    const isCoreLevel = Boolean(currentSector.celestialCore && currentSector.celestialCore.enabled);
    state.corePuzzle = {
      enabled: isCoreLevel,
      currentStage: 1,
      totalStages: 5,
      stages: {
        stage1Aligned: false,
        stage2Aligned: false,
        stage3TideMatched: false,
        stage4LocksSealed: false,
        stage5CoreUnlocked: false
      },
      stageFlashTimer: 0
    };

    probe.radius = startRadius;
    probe.radialVel = 0;
    probe.angle = spectroscope.angle;
    probe.x = CX + Math.cos(probe.angle) * probe.radius;
    probe.y = CY + Math.sin(probe.angle) * probe.radius;
    probe.vx = 0;
    probe.vy = 0;
    probe.hitFlash = 0;
    probe.trail = [];

    rings = currentSector.rings.map((r) => ({
      radius: r.radius,
      speed: r.speed,
      baseSpeed: r.speed,
      tickCount: r.tickCount,
      rotation: Math.random() * Math.PI * 2,
      flowAngle: Math.random() * Math.PI * 2
    }));

    const tide = currentSector.tide;
    const initFactor = tide && tide.enabled ? tide.ringMultiplierEbb : 1;
    state.tidePhase = "EBB";
    state.tideDuration = tide && tide.enabled ? tide.ebbDuration : 0;
    state.tideTimer = tide && tide.enabled ? tide.ebbDuration : 0;
    state.tideReversing = false;
    state.tideCycleCount = 1;
    state.tideTransitionFlash = 0;
    state.tideFromFactor = initFactor;
    state.tideTargetFactor = initFactor;
    state.tideRampProgress = 1;
    state.epicyclePhase = 0;
    state.currentTideFactor = initFactor;
    state.timeRemaining = typeof currentSector.timeLimit === "number" ? currentSector.timeLimit : null;
    state.maxAttempts = typeof currentSector.maxAttempts === "number" ? currentSector.maxAttempts : null;
    state.attemptsRemaining = state.maxAttempts;
    state.wasBeamEclipsed = false;
    state.hintTimer = 0;
    state.levelTransitionTimer = 0.75;
    rings.forEach((ring) => {
      ring.speed = ring.baseSpeed * state.currentTideFactor;
    });

    eclipses = (currentSector.eclipses || []).map((ec, idx) => ({
      id: idx,
      radius: ec.radius,
      angle: ec.angle,
      speed: ec.speed,
      baseSpeed: ec.speed,
      hitRadius: ec.hitRadius || 22,
      blockingFlash: 0,
      x: CX + Math.cos(ec.angle) * ec.radius,
      y: CY + Math.sin(ec.angle) * ec.radius
    }));

    state.incorrectAttempts = 0;
    state.lockWarningTimer = 0;
    state.lastWarningMessage = "";
    state.lossReason = "";
    state.beamHitTarget = null;
    state.tutorialPreviewTimer = 0;
    receptors = ElementalLockSystem.createSectorLocks(currentSector, rings);
    ElementalLockSystem.syncState();

    prisms = currentSector.prisms.map((p, idx) => {
      const ring = rings[p.ringIndex];
      return {
        id: idx,
        ringIndex: p.ringIndex,
        angle: p.angle,
        speedOffset: p.speedOffset || 0,
        spin: 0,
        size: 44,
        hitRadius: 20,
        pulseGlow: 0,
        x: CX + Math.cos(p.angle) * ring.radius,
        y: CY + Math.sin(p.angle) * ring.radius
      };
    });

    asteroids = currentSector.asteroids.map((a, idx) => {
      const ring = rings[a.ringIndex];
      return {
        id: idx,
        ringIndex: a.ringIndex,
        angle: a.angle,
        speedOffset: a.speedOffset || 0,
        size: a.size,
        hitRadius: a.size * 0.42,
        hp: a.hp,
        maxHp: a.hp,
        spin: Math.random() * Math.PI * 2,
        spinSpeed: (Math.random() - 0.5) * 1.6,
        hitFlash: 0,
        x: CX + Math.cos(a.angle) * ring.radius,
        y: CY + Math.sin(a.angle) * ring.radius
      };
    });

    drones = [];
    for (let i = 0; i < currentSector.drones.count; i++) {
      spawnDrone(i);
    }

    sweepers = [];
    for (let i = 0; i < currentSector.sweepers.count; i++) {
      sweepers.push({
        angle: (Math.PI * 2 * i) / currentSector.sweepers.count + 0.5,
        speed: currentSector.sweepers.speed,
        length: currentSector.sweepers.length
      });
    }

    photons = [];
    for (let i = 0; i < 3; i++) {
      spawnPhoton();
    }

    pulses = [];
    particles = [];
    shockwaves = [];
    floatingTexts = [];

    // Ensure starting band matches at least one receptor in sector
    if (receptors.length > 0) {
      setActiveBand(receptors[0].band, true);
    }

    buildReceptorPips();
    setStatusFeed(`SECTOR ${currentSector.roman}: ${currentSector.name}`);
    updateHUD();
  }

  function spawnDrone(slotIndex) {
    const angle = (Math.PI * 2 * (slotIndex + 0.5)) / Math.max(1, currentSector.drones.count);
    const dist = 240;
    drones.push({
      x: CX + Math.cos(angle) * dist,
      y: CY + Math.sin(angle) * dist,
      vx: 0,
      vy: 0,
      speed: currentSector.drones.speed,
      size: 38,
      hitRadius: 16,
      hp: 2,
      spin: 0,
      hitFlash: 0
    });
  }

  function spawnPhoton() {
    if (photons.length >= currentSector.maxPhotons) return;
    const minR = currentSector.starRadius + 46;
    const maxR = rings[rings.length - 1].radius + 26;
    const r = minR + Math.random() * (maxR - minR);
    const angle = Math.random() * Math.PI * 2;
    const bandId = BAND_ORDER[Math.floor(Math.random() * BAND_ORDER.length)];
    photons.push({
      x: CX + Math.cos(angle) * r,
      y: CY + Math.sin(angle) * r,
      baseRadius: r,
      angle: angle,
      orbitSpeed: (Math.random() > 0.5 ? 1 : -1) * (0.12 + Math.random() * 0.14),
      bobPhase: Math.random() * Math.PI * 2,
      size: 28,
      hitRadius: 14,
      band: bandId
    });
  }

  // =========================================================================
  // 6. HUD & OVERLAY MANAGEMENT
  // =========================================================================
  function setStatusFeed(msg) {
    state.statusFeed = msg;
    hudStatusFeed.textContent = msg;
  }

  function setActiveBand(bandId, silent = false) {
    if (!SPECTRAL_BANDS[bandId]) return;
    state.activeBand = bandId;
    bandButtons.forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.band === bandId);
    });
    if (!silent) {
      SoundFX.switchBand(bandId);
      const b = SPECTRAL_BANDS[bandId];
      setStatusFeed(`FILTER LOCKED: ${b.wavelengthNm}nm ${b.line} ${b.name}`);
    }
  }

  function cycleBand(direction) {
    const idx = BAND_ORDER.indexOf(state.activeBand);
    const nextIdx = (idx + direction + BAND_ORDER.length) % BAND_ORDER.length;
    setActiveBand(BAND_ORDER[nextIdx]);
  }

  function buildReceptorPips() {
    hudReceptorPips.innerHTML = "";
    receptors.forEach((rec) => {
      const pip = document.createElement("span");
      pip.className = "pip" + (rec.locked ? " locked" : "");
      pip.style.borderColor = SPECTRAL_BANDS[rec.band].color;
      hudReceptorPips.appendChild(pip);
    });
  }

  function formatTimer(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${String(mins).padStart(2, "0")}:${secs < 10 ? "0" : ""}${secs.toFixed(1)}`;
  }

  function updateHUD() {
    hudSectorLabel.textContent = `LEVEL ${currentSector.id} / ${SECTORS.length} — ${currentSector.name} (${currentSector.difficulty.toUpperCase()})`;

    const integrityPct = Math.max(0, Math.round((state.integrity / state.maxIntegrity) * 100));
    hudIntegrityText.textContent = `${integrityPct}%`;
    hudIntegrityBar.style.width = `${integrityPct}%`;
    hudIntegrityBar.classList.toggle("critical", integrityPct <= 30);

    const chargePct = Math.max(0, Math.round((state.spectralCharge / state.maxCharge) * 100));
    hudChargeText.textContent = `${chargePct}%`;
    hudChargeBar.style.width = `${chargePct}%`;

    const lockedCount = receptors.filter((r) => r.locked).length;
    const totalEnergy = receptors.reduce((acc, r) => acc + r.maxEnergy, 0) || 1;
    const currentEnergy = receptors.reduce((acc, r) => acc + r.energy, 0);
    const progressPct = Math.min(100, Math.round((currentEnergy / totalEnergy) * 100));

    hudReceptorsText.textContent = `${lockedCount} / ${receptors.length}`;
    if (state.corePuzzle.enabled) {
      const stageLabels = [
        "Stage 1/5 — Align Network Alpha [H, He]",
        "Stage 2/5 — Align Network Beta [O, C]",
        "Stage 3/5 — Match [H] in FLOOD Tide",
        "Stage 4/5 — Seal Final [O] Past Eclipses",
        "Stage 5/5 — Press [Enter] to Unlock Core",
        "5/5 Stages — Celestial Core Unlocked"
      ];
      hudObjectiveText.textContent = stageLabels[Math.min(5, state.corePuzzle.currentStage - 1)];
    } else if (state.dualNetworks) {
      hudObjectiveText.textContent = `Channels ${state.completedChannels}/${state.totalChannels} — ${state.completedChannels === state.totalChannels
        ? "Both Networks Validated"
        : state.channels.ALPHA.validated
          ? "Alpha Preserved · Solve Beta"
          : "Solve Network Alpha"
        }`;
    } else {
      const attSuffix =
        state.maxAttempts !== null ? ` · ${state.attemptsRemaining}/${state.maxAttempts} Att.` : "";
      hudObjectiveText.textContent =
        lockedCount === receptors.length
          ? "All Elemental Locks Sealed"
          : `Seal ${receptors.length - lockedCount} Lock${receptors.length - lockedCount === 1 ? "" : "s"}${attSuffix}`;
    }
    hudProgressText.textContent = `${progressPct}%`;
    hudProgressBar.style.width = `${progressPct}%`;

    const pips = hudReceptorPips.children;
    for (let i = 0; i < receptors.length && i < pips.length; i++) {
      pips[i].classList.toggle("locked", receptors[i].locked);
    }

    if (state.timeRemaining !== null) {
      hudTimerText.textContent = formatTimer(state.timeRemaining);
      hudTimerText.classList.toggle("critical", state.timeRemaining <= 15);
      hudTimerMode.textContent = "COUNTDOWN";
    } else {
      hudTimerText.textContent = formatTimer(state.orreryClock);
      hudTimerText.classList.remove("critical");
      hudTimerMode.textContent = "CLOCK";
    }

    if (currentSector.isTutorial) {
      hudArmStatus.textContent = "ARMS: STATIONARY";
    } else if (state.dualNetworks) {
      hudArmStatus.textContent = `ARMS: DUAL (${state.activeNetwork})`;
    } else {
      hudArmStatus.textContent = "ARMS: RETROGRADE";
    }

    if (currentSector.tide && currentSector.tide.enabled) {
      const isEbb = state.tidePhase === "EBB";
      hudTideStatus.textContent = isEbb ? "TIDE: ↺ EBB" : "TIDE: ↻ FLOOD";
      hudTideStatus.classList.toggle("ebb", isEbb);
      hudTideStatus.classList.toggle("flood", !isEbb);
    } else {
      hudTideStatus.textContent = "TIDE: NONE";
      hudTideStatus.classList.remove("ebb", "flood");
    }

    if (pauseBtnText) {
      pauseBtnText.textContent = state.phase === "PAUSED" ? "RESUME" : "PAUSE";
    }
    hudScoreText.textContent = String(Math.floor(state.score)).padStart(6, "0");
    hudComboText.textContent = `x${state.combo.toFixed(1)}`;

    const dashReadyPct =
      state.dashCooldown <= 0
        ? 100
        : Math.max(0, Math.round((1 - state.dashCooldown / state.dashMaxCooldown) * 100));
    hudDashBar.style.width = `${dashReadyPct}%`;
    hudDashText.textContent = state.dashCooldown <= 0 ? "READY" : `${state.dashCooldown.toFixed(1)}s`;
  }

  function renderLevelGrid() {
    levelGrid.innerHTML = "";
    SECTORS.forEach((sec, index) => {
      const uniqueBands = [];
      sec.receptors.forEach((rec) => {
        if (!uniqueBands.includes(rec.band)) uniqueBands.push(rec.band);
      });

      const isCleared = clearedSectors.has(sec.id);
      const isUnlocked = isSectorUnlocked(sec.id);
      const stateClass = isCleared ? "completed" : isUnlocked ? "unlocked" : "locked";
      const statusBadge = isCleared ? "COMPLETED ✓" : isUnlocked ? "UNLOCKED" : "LOCKED";
      const statusClass = isCleared ? "cleared" : isUnlocked ? "unlocked" : "locked";
      const actionLabel = isCleared
        ? `REPLAY LEVEL ${sec.id}`
        : isUnlocked
        ? `LAUNCH LEVEL ${sec.id}`
        : `LOCKED · CLEAR LVL ${sec.id - 1}`;

      const card = document.createElement("button");
      card.type = "button";
      card.className = `level-card ${stateClass}`;
      card.dataset.sectorIndex = String(index);
      card.dataset.sectorId = String(sec.id);
      card.dataset.state = stateClass;
      card.disabled = !isUnlocked;
      card.setAttribute("role", "listitem");
      card.setAttribute("aria-disabled", String(!isUnlocked));
      card.setAttribute("aria-label", `Level ${sec.id}: ${sec.name} (${statusBadge})`);

      const dotsHtml = uniqueBands
        .map((bandId) => {
          const b = SPECTRAL_BANDS[bandId];
          return `<span class="level-dot" title="${b.wavelengthNm}nm ${b.name}" style="background:${b.color}"></span>`;
        })
        .join("");

      const armMode = sec.isTutorial ? "Stationary Arms" : "Retrograde Arms";
      card.innerHTML = `
        <div class="level-card-head">
          <span class="level-num">LVL ${sec.id} · ${sec.difficulty.toUpperCase()}</span>
          <span class="level-status ${statusClass}">${statusBadge}</span>
        </div>
        <div class="level-name">${sec.name}</div>
        <div class="level-meta">
          ${armMode}<br/>
          ${sec.receptors.length} Elemental Locks
        </div>
        <div class="level-bands">${dotsHtml}</div>
        <div class="level-launch">${actionLabel}</div>
      `;

      card.addEventListener("click", () => {
        if (!isSectorUnlocked(sec.id)) return;
        startSector(index);
      });
      levelGrid.appendChild(card);
    });
  }

  function showOverlay(mode) {
    overlay.classList.add("visible");
    menuView.classList.add("hidden");
    howToPlayView.classList.add("hidden");
    levelSelectView.classList.add("hidden");
    statusModalView.classList.add("hidden");
    exitView.classList.add("hidden");

    if (mode === "TITLE") {
      menuView.classList.remove("hidden");
      return;
    }

    if (mode === "HOW_TO_PLAY") {
      howToPlayView.classList.remove("hidden");
      return;
    }

    if (mode === "LEVEL_SELECT") {
      renderLevelGrid();
      levelSelectView.classList.remove("hidden");
      return;
    }

    if (mode === "EXIT") {
      exitView.classList.remove("hidden");
      return;
    }

    statusModalView.classList.remove("hidden");
    overlayBriefing.classList.add("hidden");
    overlayStats.classList.add("hidden");
    btnSecondary.classList.add("hidden");
    btnReturnMenu.classList.add("hidden");

    if (mode === "PAUSED") {
      overlayKicker.textContent = `LEVEL ${currentSector.id} // TELEMETRY SUSPENDED`;
      overlayTitle.textContent = "CALIBRATION PAUSED";
      overlayDesc.textContent = currentSector.briefing;
      overlayBriefing.classList.remove("hidden");
      btnPrimary.textContent = "RESUME FLIGHT";
      btnSecondary.textContent = "RESTART LEVEL";
      btnSecondary.classList.remove("hidden");
      btnReturnMenu.classList.remove("hidden");
    } else if (mode === "SECTOR_CLEAR") {
      const nextSector = SECTORS[state.sectorIndex + 1];
      const acc = state.shotsFired > 0 ? Math.round((state.shotsMatched / state.shotsFired) * 100) : 100;
      overlayKicker.textContent = `${currentSector.name} // ALL ${state.totalLocks} LOCKS VALIDATED`;
      overlayTitle.textContent = `LEVEL ${currentSector.id} COMPLETED`;
      overlayDesc.textContent = nextSector
        ? `All absorption line and elemental lock matches verified. Next: Level ${nextSector.id} — ${nextSector.name} (${nextSector.difficulty}).`
        : "All levels calibrated.";
      overlayStats.innerHTML = `
        <div class="stat-box"><small>SCORE</small><strong>${Math.floor(state.score)}</strong></div>
        <div class="stat-box"><small>LOCKS / ACCURACY</small><strong>${state.completedLocks}/${state.totalLocks} (${acc}%)</strong></div>
        <div class="stat-box"><small>TIME</small><strong>${state.orreryClock.toFixed(1)}s</strong></div>
      `;
      overlayStats.classList.remove("hidden");
      btnPrimary.textContent = "CONTINUE";
      btnSecondary.textContent = "RESTART LEVEL";
      btnSecondary.classList.remove("hidden");
      btnReturnMenu.classList.remove("hidden");
    } else if (mode === "GAME_OVER") {
      SoundFX.gameOver();
      overlayKicker.textContent = `LEVEL ${currentSector.id} // CALIBRATION FAILED`;
      overlayTitle.textContent = `LEVEL ${currentSector.id} FAILED`;
      overlayDesc.textContent =
        state.lossReason ||
        `The G1287 Spectro-Probe lost calibration stability in Level ${currentSector.id} (${currentSector.name}).`;
      overlayStats.innerHTML = `
        <div class="stat-box"><small>LOCKS COMPLETED</small><strong>${state.completedLocks} / ${state.totalLocks}</strong></div>
        <div class="stat-box"><small>MISTAKES</small><strong>${state.incorrectAttempts}</strong></div>
        <div class="stat-box"><small>SCORE</small><strong>${Math.floor(state.score)}</strong></div>
      `;
      overlayStats.classList.remove("hidden");
      btnPrimary.textContent = "RESTART LEVEL";
      if (state.sectorIndex > 0) {
        btnSecondary.textContent = "RESTART CAMPAIGN";
        btnSecondary.classList.remove("hidden");
      }
      btnReturnMenu.classList.remove("hidden");
    } else if (mode === "VICTORY") {
      overlayKicker.textContent = "ALL 5 LEVELS COMPLETED // CELESTIAL CORE RESTORED";
      overlayTitle.textContent = "CELESTIAL CORE RESTORED";
      overlayDesc.textContent =
        "Spectroscopic resonance achieved across all 5 levels of the G1287 Orrery. The central Celestial Core is fully restored and harmonized!";
      overlayStats.innerHTML = `
        <div class="stat-box"><small>HULL REMAINING</small><strong>${Math.round(state.integrity)}%</strong></div>
        <div class="stat-box"><small>SECTORS CLEARED</small><strong>5 / 5</strong></div>
        <div class="stat-box"><small>FINAL SCORE</small><strong>${Math.floor(state.score)}</strong></div>
      `;
      overlayStats.classList.remove("hidden");
      btnPrimary.textContent = "PLAY NEW CAMPAIGN";
      btnReturnMenu.classList.remove("hidden");
    }
  }

  function hideOverlay() {
    overlay.classList.remove("visible");
  }

  function openMenuView(mode) {
    state.phase = mode;
    showOverlay(mode);
  }

  function returnToMainMenu() {
    input.mouseDown = false;
    input.dragging = false;
    loadSector(0);
    openMenuView("TITLE");
    setStatusFeed("MAIN MENU — OBSERVATORY STANDBY");
  }

  // =========================================================================
  // 7. GAMEPLAY ACTIONS & FEEDBACK HELPERS
  // =========================================================================
  function startSector(index) {
    if (!assetsReady) return;
    input.mouseDown = false;
    input.dragging = false;
    state.score = 0;
    state.combo = 1.0;
    state.comboTimer = 0;
    state.integrity = state.maxIntegrity;
    state.spectralCharge = state.maxCharge;
    loadSector(index);
    state.phase = "PLAYING";
    hideOverlay();
  }

  function startNewCampaign() {
    startSector(0);
  }

  function retryCurrentSector() {
    input.mouseDown = false;
    input.dragging = false;
    state.score = state.sectorIndex === 0 ? 0 : state.score;
    state.integrity = state.maxIntegrity;
    state.spectralCharge = state.maxCharge;
    state.combo = 1.0;
    loadSector(state.sectorIndex);
    state.phase = "PLAYING";
    hideOverlay();
    setStatusFeed(`LEVEL ${currentSector.id} RESTARTED`);
  }

  function togglePause() {
    if (state.phase === "PLAYING") {
      input.mouseDown = false;
      input.dragging = false;
      state.phase = "PAUSED";
      showOverlay("PAUSED");
    } else if (state.phase === "PAUSED") {
      state.phase = "PLAYING";
      hideOverlay();
    }
    updateHUD();
  }

  function showHint() {
    if (state.phase !== "PLAYING") return;
    state.hintTimer = 3.0;
    if (state.corePuzzle.enabled && state.corePuzzle.currentStage === 5) {
      setStatusFeed("HINT: ALL 6 LOCKS SEALED — PRESS [ENTER] TO UNLOCK CORE");
      addFloatingText(CX, CY - 78, "HINT: PRESS [ENTER]", "#fef08a");
      return;
    }
    const arm = getActiveArm();
    let near = arm.nearestReceptor;
    let diff = arm.nearestDiff;
    if (!near) {
      const evalRes = ElementalLockSystem.evaluateAlignment(
        arm.angle,
        receptors,
        state.dualNetworks ? state.activeNetwork : null
      );
      near = evalRes.nearestLock;
      diff = evalRes.nearestDiff;
    }
    if (!near) return;
    const band = SPECTRAL_BANDS[near.band];
    const dir = diff >= 0 ? "CW [D/►]" : "CCW [A/◄]";
    const extra =
      near.requireFloodTide && state.tidePhase !== "FLOOD"
        ? " (WAIT FOR FLOOD TIDE)"
        : state.beamHitTarget && state.beamHitTarget.type === "ECLIPSE"
        ? " (WAIT FOR ECLIPSE CLEAR)"
        : "";
    const msg = `HINT: ROTATE ${dir} TO [${band.key}] ${band.name}${extra}`;
    setStatusFeed(msg);
    addFloatingText(near.x, near.y - 34, `[${band.key}] ${band.name}`, band.core);
    SoundFX.switchBand(near.band);
  }

  function addFloatingText(x, y, text, color) {
    floatingTexts.push({
      x,
      y,
      vy: -36,
      text,
      color,
      life: 0.95,
      maxLife: 0.95
    });
  }

  function spawnBurst(x, y, color, count = 12, speed = 150) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = speed * (0.35 + Math.random() * 0.75);
      particles.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        r: 1.8 + Math.random() * 2.8,
        color,
        life: 0.35 + Math.random() * 0.35,
        maxLife: 0.7
      });
    }
  }

  function spawnShockwave(x, y, color, maxRadius = 64) {
    shockwaves.push({
      x,
      y,
      r: 8,
      maxRadius,
      color,
      life: 0.45,
      maxLife: 0.45
    });
  }

  function triggerDash() {
    if (state.phase !== "PLAYING" || state.dashCooldown > 0) return;

    let radialDir = 0;
    if (input.keys.has("KeyW") || input.keys.has("ArrowUp")) radialDir += 1;
    if (input.keys.has("KeyS") || input.keys.has("ArrowDown")) radialDir -= 1;

    if (radialDir !== 0) {
      probe.radialVel = radialDir * 480;
    } else {
      let rotDir = 0;
      if (input.keys.has("KeyA") || input.keys.has("ArrowLeft")) rotDir -= 1;
      if (input.keys.has("KeyD") || input.keys.has("ArrowRight")) rotDir += 1;
      if (rotDir !== 0) {
        spectroscope.angularVel = rotDir * 4.4;
      } else {
        probe.radialVel = probe.radius > 170 ? -420 : 420;
      }
    }

    state.dashActive = 0.28;
    state.invulnTimer = Math.max(state.invulnTimer, 0.38);
    state.dashCooldown = state.dashMaxCooldown;

    SoundFX.dash();
    const bandColor = SPECTRAL_BANDS[state.activeBand].color;
    spawnBurst(probe.x, probe.y, bandColor, 14, 180);
    setStatusFeed("PHASE-DASH ENGAGED");
  }

  // =========================================================================
  // 5B. REUSABLE ELEMENTAL LOCK SYSTEM (Shared across all 5 levels)
  // =========================================================================
  const ElementalLockSystem = {
    createSectorLocks(sectorConfig, sectorRings) {
      return sectorConfig.receptors.map((rec, idx) => {
        const ring = sectorRings[rec.ringIndex];
        const tolDeg = rec.toleranceDeg || 5.0;
        const startAng = rec.targetAngle !== undefined ? rec.targetAngle : rec.angle;
        const epiR = rec.epicycleRadius || 0;
        const epiAngle = startAng + Math.PI * 0.5;
        const dx = CX + Math.cos(startAng) * ring.radius;
        const dy = CY + Math.sin(startAng) * ring.radius;
        const px = dx + Math.cos(epiAngle) * epiR;
        const py = dy + Math.sin(epiAngle) * epiR;
        const actualAng = Math.atan2(py - CY, px - CX);
        return {
          id: idx,
          sectorId: sectorConfig.id,
          network: rec.network || "ALPHA",
          stage: rec.stage || 1,
          requireFloodTide: Boolean(rec.requireFloodTide),
          ringIndex: rec.ringIndex,
          deferentAngle: startAng,
          deferentX: dx,
          deferentY: dy,
          epicycleRadius: epiR,
          epicycleSpeed: rec.epicycleSpeed || 0,
          epicycleAngle: epiAngle,
          angle: actualAng,
          targetAngle: normalizeAngle(actualAng),
          toleranceDeg: tolDeg,
          toleranceRad: (tolDeg * Math.PI) / 180,
          band: rec.band,
          energy: 0,
          maxEnergy: rec.maxEnergy,
          locked: false,
          validatedBand: null,
          validatedErrorDeg: null,
          size: 46,
          hitRadius: 21,
          hitFlash: 0,
          activationGlow: 0,
          lockBurstTimer: 0,
          warningFlash: 0,
          x: px,
          y: py
        };
      });
    },

    validateChannel(channelId) {
      const chLocks = receptors.filter((r) => r.network === channelId);
      if (!chLocks.length) return false;
      return chLocks.every(
        (rec) =>
          rec.locked === true &&
          rec.energy >= rec.maxEnergy &&
          rec.validatedBand === rec.band &&
          rec.validatedErrorDeg !== null &&
          rec.validatedErrorDeg <= rec.toleranceDeg
      );
    },

    syncState() {
      const completed = receptors.filter((r) => r.locked);
      state.completedLocks = completed.length;
      state.totalLocks = receptors.length;
      state.completedLockIds = completed.map((r) => r.id);
      state.completedByElement = { HYDROGEN: 0, HELIUM: 0, OXYGEN: 0, CARBON: 0 };
      completed.forEach((r) => {
        if (state.completedByElement[r.band] !== undefined) {
          state.completedByElement[r.band] += 1;
        }
      });

      if (state.dualNetworks) {
        const wasAlphaValidated = state.channels.ALPHA.validated;
        ["ALPHA", "BETA"].forEach((chId) => {
          const chLocks = receptors.filter((r) => r.network === chId);
          const ch = state.channels[chId];
          ch.totalLocks = chLocks.length;
          ch.completedLocks = chLocks.filter((r) => r.locked).length;
          const isChValid = this.validateChannel(chId);
          // Preserve completed channel state once validated
          ch.completed = ch.completed || isChValid;
          ch.validated = ch.validated || isChValid;
        });
        state.alphaCompleted = state.channels.ALPHA.validated;
        state.completedChannels =
          (state.channels.ALPHA.validated ? 1 : 0) + (state.channels.BETA.validated ? 1 : 0);

        if (!state.corePuzzle.enabled && !wasAlphaValidated && state.channels.ALPHA.validated) {
          state.channels.ALPHA.flashTimer = 1.2;
          state.activeNetwork = "BETA";
          SoundFX.lockReceptor();
          spawnShockwave(CX, CY, "#38bdf8", 280);
          spawnShockwave(CX, CY, "#e879f9", 315);
          addFloatingText(CX, CY - 90, "CHANNEL 1/2 SOLVED — BETA ONLINE!", "#e879f9");
          setStatusFeed("CHANNEL ALPHA (1/2) PRESERVED — NETWORK BETA ONLINE!");
        }
      }

      if (state.corePuzzle.enabled) {
        const prevStage = state.corePuzzle.currentStage;
        const stageDone = (st) =>
          receptors
            .filter((r) => r.stage === st)
            .every((r) => r.locked && r.validatedBand === r.band && r.validatedErrorDeg <= r.toleranceDeg);
        const s1 = stageDone(1);
        const s2 = s1 && stageDone(2);
        const s3 = s2 && stageDone(3);
        const s4 = s3 && stageDone(4);
        const s5 = s4 && state.corePuzzle.stages.stage5CoreUnlocked;
        state.corePuzzle.stages.stage1Aligned = s1;
        state.corePuzzle.stages.stage2Aligned = s2;
        state.corePuzzle.stages.stage3TideMatched = s3;
        state.corePuzzle.stages.stage4LocksSealed = s4;
        state.corePuzzle.stages.stage5CoreUnlocked = s5;
        state.corePuzzle.currentStage = !s1 ? 1 : !s2 ? 2 : !s3 ? 3 : !s4 ? 4 : !s5 ? 5 : 6;
        state.alphaCompleted = s1;

        if (state.corePuzzle.currentStage > prevStage) {
          const nextSt = state.corePuzzle.currentStage;
          state.corePuzzle.stageFlashTimer = 1.3;
          SoundFX.lockReceptor();
          if (nextSt === 2) {
            state.activeNetwork = "BETA";
            spawnShockwave(CX, CY, "#e879f9", 300);
            addFloatingText(CX, CY - 92, "STAGE 1 COMPLETE — ALIGN BETA!", "#e879f9");
            setStatusFeed("STAGE 1 COMPLETE — STAGE 2: ALIGN NETWORK BETA");
          } else if (nextSt === 3) {
            state.activeNetwork = "ALPHA";
            spawnShockwave(CX, CY, "#38bdf8", 300);
            addFloatingText(CX, CY - 92, "STAGE 2 COMPLETE — MATCH IN FLOOD TIDE!", "#fb923c");
            setStatusFeed("STAGE 2 COMPLETE — STAGE 3: MATCH [H] IN FLOOD TIDE");
          } else if (nextSt === 4) {
            state.activeNetwork = "BETA";
            spawnShockwave(CX, CY, "#e879f9", 300);
            addFloatingText(CX, CY - 92, "STAGE 3 COMPLETE — SEAL FINAL LOCK!", "#e879f9");
            setStatusFeed("STAGE 3 COMPLETE — STAGE 4: SEAL FINAL [O] PAST ECLIPSES");
          } else if (nextSt === 5) {
            spawnShockwave(CX, CY, "#fef08a", 320);
            addFloatingText(CX, CY - 92, "STAGE 4 COMPLETE — UNLOCK CELESTIAL CORE!", "#fef08a");
            setStatusFeed("STAGE 5: PRESS [ENTER] TO UNLOCK CELESTIAL CORE!");
          }
        }
      }
    },

    evaluateAlignment(armAngle, locks, networkFilter = null) {
      let bestLock = null;
      let bestAbsDiff = Infinity;
      let bestSignedDiff = 0;

      locks.forEach((lock) => {
        if (lock.locked) return;
        if (networkFilter && lock.network !== networkFilter) return;
        if (state.corePuzzle.enabled && lock.stage > state.corePuzzle.currentStage) return;
        const diff = shortestAngleDiff(armAngle, lock.targetAngle);
        const absDiff = Math.abs(diff);
        if (absDiff < bestAbsDiff) {
          bestAbsDiff = absDiff;
          bestSignedDiff = diff;
          bestLock = lock;
        }
      });

      return {
        nearestLock: bestLock,
        nearestDiff: bestSignedDiff,
        alignedLock: bestLock && bestAbsDiff <= bestLock.toleranceRad ? bestLock : null
      };
    },

    updateBeamCollision(armAngle) {
      const startDist = currentSector.starRadius + 14;
      const ox = CX + Math.cos(armAngle) * startDist;
      const oy = CY + Math.sin(armAngle) * startDist;
      const maxBeamLen = spectroscope.armLength - startDist;

      let bestHit = null;
      let bestDist = maxBeamLen;

      const checkGroup = (items, type) => {
        items.forEach((item) => {
          const d = Collision.rayCircleDistance(ox, oy, armAngle, item.x, item.y, item.hitRadius, maxBeamLen);
          if (d !== null && d < bestDist) {
            bestDist = d;
            bestHit = {
              type,
              entity: item,
              dist: startDist + d,
              x: ox + Math.cos(armAngle) * d,
              y: oy + Math.sin(armAngle) * d
            };
          }
        });
      };

      checkGroup(eclipses, "ECLIPSE");
      checkGroup(receptors, "LOCK");
      checkGroup(prisms, "PRISM");
      checkGroup(asteroids, "ASTEROID");
      checkGroup(drones, "DRONE");

      state.beamHitTarget = bestHit;
    },

    updateLocks(dt) {
      receptors.forEach((rec) => {
        const ring = rings[rec.ringIndex];
        rec.deferentAngle += ring.speed * dt;
        rec.deferentX = CX + Math.cos(rec.deferentAngle) * ring.radius;
        rec.deferentY = CY + Math.sin(rec.deferentAngle) * ring.radius;
        if (rec.epicycleRadius > 0) {
          rec.epicycleAngle += rec.epicycleSpeed * state.currentTideFactor * dt;
          rec.x = rec.deferentX + Math.cos(rec.epicycleAngle) * rec.epicycleRadius;
          rec.y = rec.deferentY + Math.sin(rec.epicycleAngle) * rec.epicycleRadius;
          rec.angle = Math.atan2(rec.y - CY, rec.x - CX);
        } else {
          rec.angle = rec.deferentAngle;
          rec.x = rec.deferentX;
          rec.y = rec.deferentY;
        }
        rec.targetAngle = normalizeAngle(rec.angle);
        if (rec.hitFlash > 0) rec.hitFlash = Math.max(0, rec.hitFlash - dt);
        if (rec.activationGlow > 0) rec.activationGlow = Math.max(0, rec.activationGlow - dt * 0.9);
        if (rec.lockBurstTimer > 0) rec.lockBurstTimer = Math.max(0, rec.lockBurstTimer - dt);
        if (rec.warningFlash > 0) rec.warningFlash = Math.max(0, rec.warningFlash - dt);
      });

      if (state.dualNetworks) {
        ["ALPHA", "BETA"].forEach((chId) => {
          const ch = state.channels[chId];
          if (ch.flashTimer > 0) ch.flashTimer = Math.max(0, ch.flashTimer - dt);
          if (ch.errorTimer > 0) ch.errorTimer = Math.max(0, ch.errorTimer - dt);
        });

        const alphaEval = this.evaluateAlignment(spectroscope.angle, receptors, "ALPHA");
        spectroscope.nearestReceptor = alphaEval.nearestLock;
        spectroscope.nearestDiff = alphaEval.nearestDiff;
        spectroscope.alignedReceptor = alphaEval.alignedLock;

        const betaEval = this.evaluateAlignment(spectroscopeBeta.angle, receptors, "BETA");
        spectroscopeBeta.nearestReceptor = betaEval.nearestLock;
        spectroscopeBeta.nearestDiff = betaEval.nearestDiff;
        spectroscopeBeta.alignedReceptor = betaEval.alignedLock;
        this.updateBeamCollision(getActiveArm().angle);
      } else {
        const evalRes = this.evaluateAlignment(spectroscope.angle, receptors);
        spectroscope.nearestReceptor = evalRes.nearestLock;
        spectroscope.nearestDiff = evalRes.nearestDiff;
        spectroscope.alignedReceptor = evalRes.alignedLock;
        this.updateBeamCollision(spectroscope.angle);
      }
      this.syncState();
    },

    triggerWarning(lock, feedMessage, popupX, popupY, popupText, popupColor = "#fca5a5") {
      state.incorrectAttempts += 1;
      state.lockWarningTimer = 0.58;
      state.lastWarningMessage = feedMessage;
      state.combo = Math.max(1.0, state.combo - 0.25);
      state.screenShake = Math.max(state.screenShake, 4.5);

      const stabilityPenalty = 15;
      state.integrity = Math.max(0, state.integrity - stabilityPenalty);

      if (lock) {
        lock.warningFlash = 0.58;
      }
      if (state.dualNetworks) {
        const chId = lock ? lock.network : state.activeNetwork;
        if (state.channels[chId]) state.channels[chId].errorTimer = 0.65;
      }

      SoundFX.mismatch();
      spawnBurst(popupX, popupY, "#ef4444", 10, 145);
      addFloatingText(popupX, popupY - 22, `${popupText} (-${stabilityPenalty}% HULL)`, popupColor);
      setStatusFeed(feedMessage);

      if (state.integrity <= 0) {
        state.lossReason = "Calibration stability depleted from repeated alignment errors.";
        state.phase = "GAME_OVER";
        showOverlay("GAME_OVER");
      }
    },

    validateAllLocks() {
      if (state.integrity <= 0) return false;
      if (!receptors.length || receptors.length !== currentSector.receptors.length) return false;
      if (state.completedLocks !== state.totalLocks || state.completedLockIds.length !== state.totalLocks) {
        return false;
      }
      if (state.corePuzzle.enabled) {
        const st = state.corePuzzle.stages;
        return (
          st.stage1Aligned &&
          st.stage2Aligned &&
          st.stage3TideMatched &&
          st.stage4LocksSealed &&
          st.stage5CoreUnlocked &&
          receptors.every(
            (rec) =>
              rec.locked === true &&
              rec.energy >= rec.maxEnergy &&
              rec.validatedBand === rec.band &&
              rec.validatedErrorDeg !== null &&
              rec.validatedErrorDeg <= rec.toleranceDeg
          )
        );
      }
      if (state.dualNetworks) {
        return (
          this.validateChannel("ALPHA") &&
          this.validateChannel("BETA") &&
          state.channels.ALPHA.validated &&
          state.channels.BETA.validated
        );
      }
      return receptors.every(
        (rec) =>
          rec.locked === true &&
          rec.energy >= rec.maxEnergy &&
          rec.validatedBand === rec.band &&
          rec.validatedErrorDeg !== null &&
          rec.validatedErrorDeg <= rec.toleranceDeg
      );
    },

    attemptActivation(lock, bandId, power, isConfirmAction = false) {
      const activeArm = getActiveArm();
      if (!lock) {
        const near = activeArm.nearestReceptor;
        const errDeg = Math.abs((activeArm.nearestDiff * 180) / Math.PI).toFixed(1);
        const tolDeg = near ? near.toleranceDeg.toFixed(1) : "5.0";
        const tipX = CX + Math.cos(activeArm.angle) * (probe.radius + 26);
        const tipY = CY + Math.sin(activeArm.angle) * (probe.radius + 26);
        this.triggerWarning(
          near,
          `REJECTED: Δ${errDeg}° EXCEEDS ±${tolDeg}° TARGET TOLERANCE`,
          tipX,
          tipY,
          `OUTSIDE TOLERANCE Δ${errDeg}° > ±${tolDeg}°`
        );
        return false;
      }

      if (lock.locked) {
        spawnBurst(lock.x, lock.y, "#fde047", 6, 95);
        return true;
      }

      // Level 5 strict stage order & FLOOD tide reversal checks
      if (state.corePuzzle.enabled) {
        if (lock.stage > state.corePuzzle.currentStage) {
          this.triggerWarning(
            lock,
            `COMPLETE STAGE ${state.corePuzzle.currentStage} FIRST!`,
            lock.x,
            lock.y,
            `LOCKED UNTIL STAGE ${lock.stage}`,
            "#fbbf24"
          );
          return false;
        }
        if (lock.requireFloodTide && state.tidePhase !== "FLOOD") {
          this.triggerWarning(
            lock,
            "STAGE 3: WAIT FOR FLOOD TIDE REVERSAL!",
            lock.x,
            lock.y,
            "NEED FLOOD TIDE",
            "#fb923c"
          );
          return false;
        }
      }

      // 1. Verify defined target alignment tolerance strictly against the lock's network arm
      const lockArm = state.dualNetworks && lock.network === "BETA" ? spectroscopeBeta : spectroscope;
      const armDiff = Math.abs(shortestAngleDiff(lockArm.angle, lock.targetAngle));
      if (armDiff > lock.toleranceRad) {
        const errDeg = ((armDiff * 180) / Math.PI).toFixed(1);
        this.triggerWarning(
          lock,
          `REJECTED: ARM Δ${errDeg}° OUTSIDE ±${lock.toleranceDeg.toFixed(1)}° TOLERANCE`,
          lock.x,
          lock.y,
          `OFF TARGET Δ${errDeg}° > ±${lock.toleranceDeg.toFixed(1)}°`
        );
        return false;
      }

      // 1b. Prevent blocked light beams from activating elemental locks
      if (eclipses.length > 0) {
        const lockDist = Math.hypot(lock.x - CX, lock.y - CY);
        const lockAngle = Math.atan2(lock.y - CY, lock.x - CX);
        for (let e = 0; e < eclipses.length; e++) {
          const ec = eclipses[e];
          const d = Collision.rayCircleDistance(CX, CY, lockAngle, ec.x, ec.y, ec.hitRadius, lockDist);
          if (d !== null && d < lockDist - lock.hitRadius * 0.5) {
            ec.blockingFlash = 0.72;
            this.triggerWarning(
              lock,
              "BEAM ECLIPSED — WAIT FOR CLEAR PATH",
              ec.x,
              ec.y,
              "ECLIPSE BLOCKED",
              "#fbbf24"
            );
            return false;
          }
        }
      }

      // 2. Verify matching Elemental absorption line
      const needed = SPECTRAL_BANDS[lock.band];
      if (bandId !== lock.band && bandId !== "PRISMATIC") {
        this.triggerWarning(
          lock,
          `WRONG ELEMENT MATCH — SWITCH TO [${needed.key}] ${needed.name}`,
          lock.x,
          lock.y,
          `WRONG ELEMENT: NEED ${needed.name} [${needed.key}]`,
          needed.color
        );
        return false;
      }

      // 3. Valid Activation!
      state.shotsMatched += 1;
      state.lockWarningTimer = 0;
      lock.energy = Math.min(lock.maxEnergy, lock.energy + power);
      lock.hitFlash = 0.28;
      lock.activationGlow = 1.0;
      state.combo = Math.min(5.0, state.combo + (isConfirmAction ? 0.35 : 0.25));
      state.comboTimer = 5.5;

      if (isConfirmAction) {
        spectroscope.confirmFlash = 0.42;
      }

      const gain = Math.round((isConfirmAction ? 250 : 120 * power) * state.combo);
      state.score += gain;
      spawnShockwave(lock.x, lock.y, needed.color, 64);
      spawnBurst(lock.x, lock.y, needed.color, 15, 175);

      if (lock.energy >= lock.maxEnergy) {
        lock.locked = true;
        lock.validatedBand = bandId === "PRISMATIC" ? lock.band : bandId;
        lock.validatedErrorDeg = (armDiff * 180) / Math.PI;
        lock.lockBurstTimer = 1.15;
        state.campaignCompletedLocks += 1;
        state.score += Math.round(350 * state.combo);
        if (state.dualNetworks && state.channels[lock.network]) {
          state.channels[lock.network].flashTimer = 0.75;
        }
        this.syncState();
        SoundFX.lockReceptor();
        spawnShockwave(lock.x, lock.y, "#fde047", 92);
        spawnShockwave(lock.x, lock.y, needed.color, 68);
        spawnBurst(lock.x, lock.y, "#fde047", 24, 230);
        addFloatingText(lock.x, lock.y - 28, `${needed.name} LOCK ACTIVATED!`, "#fef08a");
        setStatusFeed(`ELEMENTAL LOCK SEALED (${state.completedLocks}/${state.totalLocks})`);
      } else {
        this.syncState();
        SoundFX.match(lock.band);
        addFloatingText(lock.x, lock.y - 24, `+${gain} ${needed.symbol} CHARGE`, needed.core);
        setStatusFeed(`${needed.name} RESONANCE — ${lock.energy}/${lock.maxEnergy}`);
      }
      return true;
    }
  };

  function confirmAlignment() {
    if (state.phase !== "PLAYING") return;

    // Level 5 Stage 5: Unlock the Central Celestial Core once Stages 1-4 are completed
    if (
      state.corePuzzle.enabled &&
      state.corePuzzle.currentStage === 5 &&
      !state.corePuzzle.stages.stage5CoreUnlocked
    ) {
      state.corePuzzle.stages.stage5CoreUnlocked = true;
      state.corePuzzle.currentStage = 6;
      state.corePuzzle.stageFlashTimer = 1.6;
      spawnShockwave(CX, CY, "#fef08a", 340);
      spawnBurst(CX, CY, "#fde047", 36, 260);
      setStatusFeed("CELESTIAL CORE UNLOCKED — RESONANCE COMPLETE!");
      return;
    }

    if (
      state.dualNetworks &&
      !state.corePuzzle.enabled &&
      state.activeNetwork === "BETA" &&
      !state.alphaCompleted
    ) {
      ElementalLockSystem.triggerWarning(
        spectroscopeBeta.alignedReceptor,
        "NETWORK BETA STANDBY — SOLVE NETWORK ALPHA FIRST",
        probe.x,
        probe.y,
        "SOLVE ALPHA FIRST",
        "#e879f9"
      );
      return;
    }

    if (state.attemptsRemaining !== null) {
      state.attemptsRemaining = Math.max(0, state.attemptsRemaining - 1);
    }

    // Check if a moving Eclipse obstacle is temporarily blocking the spectroscope light beam
    if (state.beamHitTarget && state.beamHitTarget.type === "ECLIPSE") {
      const ec = state.beamHitTarget.entity;
      ec.blockingFlash = 0.72;
      ElementalLockSystem.triggerWarning(
        null,
        "BEAM ECLIPSED — WAIT FOR CLEAR PATH",
        state.beamHitTarget.x,
        state.beamHitTarget.y,
        "ECLIPSE BLOCKED",
        "#fbbf24"
      );
      if (state.phase === "PLAYING" && state.attemptsRemaining !== null && state.attemptsRemaining <= 0) {
        state.lossReason = `Adjustment attempts exhausted in Level ${currentSector.id} (${currentSector.name}).`;
        state.phase = "GAME_OVER";
        showOverlay("GAME_OVER");
      }
      return;
    }

    const activeArm = getActiveArm();
    const rec = activeArm.alignedReceptor;
    if (!rec) {
      ElementalLockSystem.attemptActivation(null, state.activeBand, 0, true);
      if (state.phase === "PLAYING" && state.attemptsRemaining !== null && state.attemptsRemaining <= 0) {
        state.lossReason = `Adjustment attempts exhausted in Level ${currentSector.id} (${currentSector.name}).`;
        state.phase = "GAME_OVER";
        showOverlay("GAME_OVER");
      }
      return;
    }

    if (state.activeBand === rec.band && state.spectralCharge < 10) {
      ElementalLockSystem.triggerWarning(
        rec,
        "LOW SPECTRO-CHARGE — HARVEST PHOTONS",
        probe.x,
        probe.y,
        "LOW CHARGE"
      );
      if (state.phase === "PLAYING" && state.attemptsRemaining !== null && state.attemptsRemaining <= 0) {
        state.lossReason = `Adjustment attempts exhausted in Level ${currentSector.id} (${currentSector.name}).`;
        state.phase = "GAME_OVER";
        showOverlay("GAME_OVER");
      }
      return;
    }

    if (state.activeBand === rec.band) {
      state.spectralCharge = Math.max(0, state.spectralCharge - 10);
      state.shotsFired += 1;
    }
    const ok = ElementalLockSystem.attemptActivation(rec, state.activeBand, 3, true);
    if (ok && activeArm !== spectroscope) {
      activeArm.confirmFlash = 0.42;
    }
    if (
      state.phase === "PLAYING" &&
      state.attemptsRemaining !== null &&
      state.attemptsRemaining <= 0 &&
      !ElementalLockSystem.validateAllLocks()
    ) {
      state.lossReason = `Adjustment attempts exhausted in Level ${currentSector.id} (${currentSector.name}).`;
      state.phase = "GAME_OVER";
      SoundFX.hit();
      showOverlay("GAME_OVER");
    }
  }

  function firePulse() {
    if (state.fireCooldown > 0) return;
    if (state.spectralCharge < 6) {
      setStatusFeed("LOW SPECTRO-CHARGE — HARVEST PHOTONS");
      state.fireCooldown = 0.22;
      return;
    }

    state.spectralCharge -= 6;
    state.fireCooldown = 0.16;
    state.shotsFired += 1;

    const speed = 560;
    const muzzleDist = 24;
    const bandId = state.activeBand;
    pulses.push({
      x: probe.x + Math.cos(probe.angle) * muzzleDist,
      y: probe.y + Math.sin(probe.angle) * muzzleDist,
      vx: Math.cos(probe.angle) * speed + probe.vx * 0.18,
      vy: Math.sin(probe.angle) * speed + probe.vy * 0.18,
      band: bandId,
      hitRadius: 8,
      power: 1,
      life: 1.55,
      refractedPrismIds: new Set()
    });

    SoundFX.fire(bandId);
  }

  function damageProbe(amount, sourceX, sourceY, label) {
    if (state.invulnTimer > 0 || state.dashActive > 0) return;

    state.integrity = Math.max(0, state.integrity - amount);
    state.invulnTimer = 0.9;
    state.combo = 1.0;
    state.comboTimer = 0;
    state.screenShake = 11;
    probe.hitFlash = 0.32;

    const srcDist = Math.hypot(sourceX - CX, sourceY - CY);
    probe.radialVel += probe.radius >= srcDist ? 180 : -180;
    const hitDiff = shortestAngleDiff(Math.atan2(sourceY - CY, sourceX - CX), spectroscope.angle);
    spectroscope.angularVel += (hitDiff >= 0 ? 1 : -1) * 1.1;

    SoundFX.hit();
    spawnBurst(probe.x, probe.y, "#f43f5e", 18, 220);
    addFloatingText(probe.x, probe.y - 24, `-${amount} HULL (${label})`, "#fda4af");
    setStatusFeed(`WARNING: ${label} IMPACT!`);

    if (state.integrity <= 0) {
      state.lossReason = `${label} impact breached probe hull integrity.`;
      state.phase = "GAME_OVER";
      showOverlay("GAME_OVER");
    }
  }

  // =========================================================================
  // 8. MAIN UPDATE SIMULATION LOOP
  // =========================================================================
  function updateCelestialBackdrop(dt, animateOrrery) {
    celestialDust.forEach((dust) => {
      dust.angle += dust.speed * dt;
    });

    shootingStarTimer -= dt;
    if (shootingStarTimer <= 0) {
      shootingStarTimer = 2.6 + Math.random() * 3.2;
      const startX = Math.random() * WIDTH * 0.8 + WIDTH * 0.1;
      const startY = Math.random() * HEIGHT * 0.45;
      const angle = Math.PI * 0.15 + Math.random() * 0.25;
      shootingStars.push({
        x: startX,
        y: startY,
        vx: Math.cos(angle) * 420,
        vy: Math.sin(angle) * 420,
        life: 0.55,
        maxLife: 0.55
      });
    }

    for (let i = shootingStars.length - 1; i >= 0; i--) {
      const st = shootingStars[i];
      st.x += st.vx * dt;
      st.y += st.vy * dt;
      st.life -= dt;
      if (st.life <= 0) shootingStars.splice(i, 1);
    }

    if (!animateOrrery) return;

    rings.forEach((ring) => {
      ring.rotation += ring.speed * 0.55 * dt;
    });

    receptors.forEach((rec) => {
      const ring = rings[rec.ringIndex];
      rec.angle += ring.speed * 0.55 * dt;
      rec.x = CX + Math.cos(rec.angle) * ring.radius;
      rec.y = CY + Math.sin(rec.angle) * ring.radius;
    });

    prisms.forEach((prism) => {
      const ring = rings[prism.ringIndex];
      prism.angle += (ring.speed + prism.speedOffset) * 0.55 * dt;
      prism.spin += 0.6 * dt;
      prism.x = CX + Math.cos(prism.angle) * ring.radius;
      prism.y = CY + Math.sin(prism.angle) * ring.radius;
    });

    asteroids.forEach((ast) => {
      const ring = rings[ast.ringIndex];
      ast.angle += (ring.speed + ast.speedOffset) * 0.55 * dt;
      ast.spin += ast.spinSpeed * dt;
      ast.x = CX + Math.cos(ast.angle) * ring.radius;
      ast.y = CY + Math.sin(ast.angle) * ring.radius;
    });

    photons.forEach((ph) => {
      ph.angle += ph.orbitSpeed * dt;
      ph.bobPhase += dt * 2.4;
      const r = ph.baseRadius + Math.sin(ph.bobPhase) * 6;
      ph.x = CX + Math.cos(ph.angle) * r;
      ph.y = CY + Math.sin(ph.angle) * r;
    });
  }

  function update(dt) {
    state.wavePhase += dt * 4.5;

    const isMenuState =
      state.phase === "TITLE" ||
      state.phase === "HOW_TO_PLAY" ||
      state.phase === "LEVEL_SELECT" ||
      state.phase === "EXIT";
    updateCelestialBackdrop(dt, isMenuState);

    if (state.phase === "TUTORIAL_PREVIEW") {
      state.tutorialPreviewTimer -= dt;
      const elapsed = state.tutorialPreviewDuration - Math.max(0, state.tutorialPreviewTimer);
      const ramp = Math.min(1, elapsed / 1.4);
      if (rings[0]) rings[0].speed = 0.24 * ramp;
      if (rings[1]) rings[1].speed = -0.17 * ramp;
      rings.forEach((ring) => {
        ring.rotation += ring.speed * dt;
      });
      ElementalLockSystem.updateLocks(dt);
      for (let i = shockwaves.length - 1; i >= 0; i--) {
        const sw = shockwaves[i];
        sw.life -= dt;
        const progress = 1 - sw.life / sw.maxLife;
        sw.r = 8 + (sw.maxRadius - 8) * progress;
        if (sw.life <= 0) shockwaves.splice(i, 1);
      }
      for (let i = particles.length - 1; i >= 0; i--) {
        const pt = particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.life -= dt;
        if (pt.life <= 0) particles.splice(i, 1);
      }
      if (state.tutorialPreviewTimer <= 0) {
        state.phase = "SECTOR_CLEAR";
        showOverlay("SECTOR_CLEAR");
      }
      updateHUD();
      return;
    }

    if (state.phase !== "PLAYING") return;

    state.orreryClock += dt;
    if (state.screenShake > 0) state.screenShake = Math.max(0, state.screenShake - dt * 28);

    // High-pressure countdown clock for timed challenge levels (e.g. Level 2)
    if (state.timeRemaining !== null) {
      state.timeRemaining = Math.max(0, state.timeRemaining - dt);
      if (state.timeRemaining <= 0) {
        state.lossReason = `Tidal Resonance Window Expired in Level ${currentSector.id} (${currentSector.name}).`;
        state.phase = "GAME_OVER";
        SoundFX.hit();
        showOverlay("GAME_OVER");
        return;
      }
    }

    // Ebb & Flood Tide Interval cycling (Level 2 predictable periodic direction reversal)
    if (state.tideTransitionFlash > 0) {
      state.tideTransitionFlash = Math.max(0, state.tideTransitionFlash - dt * 1.25);
    }
    const tide = currentSector.tide;
    if (tide && tide.enabled) {
      state.tideTimer -= dt;
      while (state.tideTimer <= 0) {
        state.tidePhase = state.tidePhase === "EBB" ? "FLOOD" : "EBB";
        if (state.tidePhase === "EBB") state.tideCycleCount += 1;
        state.tideDuration = state.tidePhase === "EBB" ? tide.ebbDuration : tide.floodDuration;
        state.tideTimer += state.tideDuration;
        state.tideTransitionFlash = 1.0;

        // Start C1 cosine-eased velocity ramp from current factor to new tide factor (zero jump)
        state.tideFromFactor = state.currentTideFactor;
        state.tideTargetFactor = state.tidePhase === "EBB" ? tide.ringMultiplierEbb : tide.ringMultiplierFlood;
        state.tideRampProgress = 0;

        const isFlood = state.tidePhase === "FLOOD";
        const waveColor = isFlood ? "#fb923c" : "#38bdf8";
        const dirDesc = isFlood
          ? "FLOOD TIDE — ORBITAL DIRECTION REVERSED"
          : "EBB TIDE — CONFIGURED ORBITAL DIRECTION";

        SoundFX.tideShift(state.tidePhase);
        spawnShockwave(CX, CY, waveColor, 305);
        setStatusFeed(dirDesc);
        addFloatingText(CX, CY - 92, dirDesc, waveColor);
      }
      state.tideReversing = state.tideTimer <= tide.warningWindow;
      if (state.tideRampProgress < 1) {
        state.tideRampProgress = Math.min(1, state.tideRampProgress + dt / state.tideRampDuration);
        const smoothT = 0.5 - 0.5 * Math.cos(Math.PI * state.tideRampProgress);
        state.currentTideFactor =
          state.tideFromFactor + (state.tideTargetFactor - state.tideFromFactor) * smoothT;
      } else {
        state.currentTideFactor = state.tideTargetFactor;
      }
      state.epicyclePhase += dt * state.currentTideFactor * 1.1;
      rings.forEach((ring) => {
        ring.speed = ring.baseSpeed * state.currentTideFactor;
      });
    } else {
      state.tideReversing = false;
      state.tideTransitionFlash = 0;
      state.currentTideFactor = 1;
      state.epicyclePhase += dt * 1.1;
    }
    if (state.levelTransitionTimer > 0) state.levelTransitionTimer = Math.max(0, state.levelTransitionTimer - dt);
    if (state.hintTimer > 0) state.hintTimer = Math.max(0, state.hintTimer - dt);
    if (state.invulnTimer > 0) state.invulnTimer = Math.max(0, state.invulnTimer - dt);
    if (state.dashActive > 0) state.dashActive = Math.max(0, state.dashActive - dt);
    if (state.dashCooldown > 0) state.dashCooldown = Math.max(0, state.dashCooldown - dt);
    if (state.fireCooldown > 0) state.fireCooldown = Math.max(0, state.fireCooldown - dt);
    if (state.lockWarningTimer > 0) state.lockWarningTimer = Math.max(0, state.lockWarningTimer - dt);
    if (probe.hitFlash > 0) probe.hitFlash = Math.max(0, probe.hitFlash - dt);

    if (state.combo > 1.0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) {
        state.combo = Math.max(1.0, state.combo - 0.5);
        state.comboTimer = 3.0;
      }
    }

    // Passive Spectro-Charge regen (faster near the central Star Core)
    const distFromCore = Math.hypot(probe.x - CX, probe.y - CY);
    const coreBonus = distFromCore < 155 ? 14 : 7.5;
    state.spectralCharge = Math.min(state.maxCharge, state.spectralCharge + coreBonus * dt);

    // 1. Update Spectroscope Arm Rotation (Smooth Keyboard A/D/Arrows + Mouse Drag + Independent Beta J/L)
    function updateSpectroscopeArm(arm, rotDir, useDrag, stepDt) {
      if (arm.confirmFlash > 0) {
        arm.confirmFlash = Math.max(0, arm.confirmFlash - stepDt);
      }
      if (useDrag) {
        const followDiff = shortestAngleDiff(arm.angle, arm.targetAngle);
        const step = followDiff * Math.min(1, stepDt * 18);
        arm.angle += step;
        arm.angularVel = step / Math.max(stepDt, 0.001);
      } else if (rotDir !== 0) {
        arm.angularVel += rotDir * 7.8 * stepDt;
        arm.angularVel = Math.max(-arm.maxAngularSpeed, Math.min(arm.maxAngularSpeed, arm.angularVel));
        arm.angle += arm.angularVel * stepDt;
        arm.targetAngle = arm.angle;
      } else {
        arm.angularVel *= Math.pow(0.004, stepDt);
        if (Math.abs(arm.angularVel) < 0.002) arm.angularVel = 0;
        arm.angle += arm.angularVel * stepDt;
        arm.targetAngle = arm.angle;
      }
      if (tide && tide.enabled && !useDrag && rotDir === 0) {
        const torqueDir = state.tidePhase === "EBB" ? -1 : 1;
        arm.angle += torqueDir * tide.driftTorque * Math.abs(state.currentTideFactor) * 0.45 * stepDt;
      }
      arm.angle = normalizeAngle(arm.angle);
    }

    let rotInput = 0;
    if (input.keys.has("KeyA") || input.keys.has("ArrowLeft")) rotInput -= 1;
    if (input.keys.has("KeyD") || input.keys.has("ArrowRight")) rotInput += 1;

    let betaDirectRot = 0;
    if (input.keys.has("KeyJ")) betaDirectRot -= 1;
    if (input.keys.has("KeyL")) betaDirectRot += 1;

    if (state.dualNetworks) {
      const alphaRot = state.activeNetwork === "ALPHA" ? rotInput : 0;
      const betaRot = Math.max(-1, Math.min(1, (state.activeNetwork === "BETA" ? rotInput : 0) + betaDirectRot));
      updateSpectroscopeArm(spectroscope, alphaRot, state.activeNetwork === "ALPHA" && input.dragging, dt);
      updateSpectroscopeArm(spectroscopeBeta, betaRot, state.activeNetwork === "BETA" && input.dragging, dt);
    } else {
      updateSpectroscopeArm(spectroscope, rotInput, input.dragging, dt);
    }

    const activeArm = getActiveArm();

    // Radial Probe Collector control along active Spectroscope Arm (W/S or Up/Down)
    let radialInput = 0;
    if (input.keys.has("KeyW") || input.keys.has("ArrowUp")) radialInput += 1;
    if (input.keys.has("KeyS") || input.keys.has("ArrowDown")) radialInput -= 1;

    probe.thrusting = radialInput !== 0 || rotInput !== 0 || betaDirectRot !== 0 || input.dragging;
    if (radialInput !== 0 && state.dashActive <= 0) {
      probe.radialVel += radialInput * 680 * dt;
    }
    probe.radialVel *= state.dashActive > 0 ? Math.pow(0.18, dt) : Math.pow(0.015, dt);
    probe.radialVel = Math.max(-480, Math.min(480, probe.radialVel));
    probe.radius += probe.radialVel * dt;

    const minProbeR = currentSector.starRadius + 28;
    const maxProbeR = 286;
    if (probe.radius < minProbeR) {
      probe.radius = minProbeR;
      probe.radialVel = 0;
    } else if (probe.radius > maxProbeR) {
      probe.radius = maxProbeR;
      probe.radialVel = 0;
    }

    const prevX = probe.x;
    const prevY = probe.y;
    probe.angle = activeArm.angle;
    probe.x = CX + Math.cos(probe.angle) * probe.radius;
    probe.y = CY + Math.sin(probe.angle) * probe.radius;
    probe.vx = (probe.x - prevX) / Math.max(dt, 0.001);
    probe.vy = (probe.y - prevY) / Math.max(dt, 0.001);

    // Trail history for Phase-Dash & thrust
    probe.trail.unshift({ x: probe.x, y: probe.y, angle: probe.angle, alpha: state.dashActive > 0 ? 0.65 : 0.25 });
    if (probe.trail.length > 8) probe.trail.pop();

    // Firing (F key or quick click handled on mouseup; holding F fires continuously)
    if (input.keys.has("KeyF")) {
      firePulse();
    }

    // 2. Update Concentric Rings & Orbital Entities (via Reusable ElementalLockSystem)
    rings.forEach((ring) => {
      ring.rotation += ring.speed * dt;
      ring.flowAngle += ring.speed * 1.45 * dt;
    });

    ElementalLockSystem.updateLocks(dt);

    prisms.forEach((prism) => {
      const ring = rings[prism.ringIndex];
      prism.angle += (ring.speed + prism.speedOffset) * dt;
      prism.spin += 0.9 * dt;
      prism.x = CX + Math.cos(prism.angle) * ring.radius;
      prism.y = CY + Math.sin(prism.angle) * ring.radius;
      if (prism.pulseGlow > 0) prism.pulseGlow = Math.max(0, prism.pulseGlow - dt);
    });

    asteroids.forEach((ast) => {
      const ring = rings[ast.ringIndex];
      ast.angle += (ring.speed + ast.speedOffset) * dt;
      ast.spin += ast.spinSpeed * dt;
      ast.x = CX + Math.cos(ast.angle) * ring.radius;
      ast.y = CY + Math.sin(ast.angle) * ring.radius;
      if (ast.hitFlash > 0) ast.hitFlash = Math.max(0, ast.hitFlash - dt);
    });

    eclipses.forEach((ec) => {
      ec.speed = ec.baseSpeed * state.currentTideFactor;
      ec.angle += ec.speed * dt;
      ec.x = CX + Math.cos(ec.angle) * ec.radius;
      ec.y = CY + Math.sin(ec.angle) * ec.radius;
      if (ec.blockingFlash > 0) ec.blockingFlash = Math.max(0, ec.blockingFlash - dt);
    });

    const isBeamEclipsedNow = Boolean(state.beamHitTarget && state.beamHitTarget.type === "ECLIPSE");
    if (!state.wasBeamEclipsed && isBeamEclipsedNow) {
      const ec = state.beamHitTarget.entity;
      ec.blockingFlash = 0.75;
      spawnShockwave(ec.x, ec.y, "#fbbf24", 58);
      addFloatingText(ec.x, ec.y - 24, "ECLIPSE INTERRUPTING BEAM!", "#fbbf24");
      setStatusFeed("WARNING: ECLIPSE BLOCKING BEAM PATH");
    }
    state.wasBeamEclipsed = isBeamEclipsedNow;

    // 3. Update Coronal Sweepers
    sweepers.forEach((sw) => {
      sw.angle += sw.speed * dt;
      const x1 = CX + Math.cos(sw.angle) * (currentSector.starRadius + 6);
      const y1 = CY + Math.sin(sw.angle) * (currentSector.starRadius + 6);
      const x2 = CX + Math.cos(sw.angle) * sw.length;
      const y2 = CY + Math.sin(sw.angle) * sw.length;

      if (Collision.segmentVsCircle(x1, y1, x2, y2, probe.x, probe.y, probe.hitRadius - 2)) {
        damageProbe(16, CX, CY, "CORONAL BEAM");
      }
    });

    // 4. Update Interference Drones & Respawns
    for (let i = state.droneRespawnQueue.length - 1; i >= 0; i--) {
      state.droneRespawnQueue[i] -= dt;
      if (state.droneRespawnQueue[i] <= 0) {
        state.droneRespawnQueue.splice(i, 1);
        spawnDrone(i);
      }
    }

    drones.forEach((drone) => {
      const toProbeX = probe.x - drone.x;
      const toProbeY = probe.y - drone.y;
      const dist = Math.hypot(toProbeX, toProbeY) || 1;
      // Gentle pursuit + slight orbital tangent
      const tangentX = -toProbeY / dist;
      const tangentY = toProbeX / dist;
      drone.vx = (toProbeX / dist) * drone.speed * 0.85 + tangentX * drone.speed * 0.45;
      drone.vy = (toProbeY / dist) * drone.speed * 0.85 + tangentY * drone.speed * 0.45;
      drone.x += drone.vx * dt;
      drone.y += drone.vy * dt;
      drone.spin += 2.6 * dt;
      if (drone.hitFlash > 0) drone.hitFlash = Math.max(0, drone.hitFlash - dt);
    });

    // 5. Update Photons
    state.photonSpawnTimer -= dt;
    if (state.photonSpawnTimer <= 0) {
      state.photonSpawnTimer = currentSector.photonInterval;
      spawnPhoton();
    }

    photons.forEach((ph) => {
      ph.angle += ph.orbitSpeed * dt;
      ph.bobPhase += dt * 3.2;
      const r = ph.baseRadius + Math.sin(ph.bobPhase) * 6;
      ph.x = CX + Math.cos(ph.angle) * r;
      ph.y = CY + Math.sin(ph.angle) * r;
    });

    // 6. Sprite-vs-Sprite Collisions (Probe vs World)
    // Probe vs Star Core
    if (Collision.circleVsCircle(probe.x, probe.y, probe.hitRadius, CX, CY, currentSector.starRadius - 4)) {
      const pushAngle = Math.atan2(probe.y - CY, probe.x - CX);
      probe.x = CX + Math.cos(pushAngle) * (currentSector.starRadius + probe.hitRadius + 2);
      probe.y = CY + Math.sin(pushAngle) * (currentSector.starRadius + probe.hitRadius + 2);
      damageProbe(12, CX, CY, "SOLAR CORE");
    }

    // Probe vs Photons
    for (let i = photons.length - 1; i >= 0; i--) {
      const ph = photons[i];
      if (Collision.circleVsCircle(probe.x, probe.y, probe.hitRadius + 4, ph.x, ph.y, ph.hitRadius)) {
        state.spectralCharge = Math.min(state.maxCharge, state.spectralCharge + 22);
        const pts = Math.round(50 * state.combo);
        state.score += pts;
        state.combo = Math.min(5.0, state.combo + 0.1);
        state.comboTimer = 4.5;
        SoundFX.pickup();
        spawnBurst(ph.x, ph.y, SPECTRAL_BANDS[ph.band].color, 10, 130);
        addFloatingText(ph.x, ph.y - 12, `+${pts} PHOTON`, "#bae6fd");
        photons.splice(i, 1);
      }
    }

    // Probe vs Asteroids
    for (let i = 0; i < asteroids.length; i++) {
      const ast = asteroids[i];
      if (Collision.circleVsCircle(probe.x, probe.y, probe.hitRadius, ast.x, ast.y, ast.hitRadius)) {
        damageProbe(18, ast.x, ast.y, "ASTEROID");
        break;
      }
    }

    // Probe vs Drones
    for (let i = drones.length - 1; i >= 0; i--) {
      const d = drones[i];
      if (Collision.circleVsCircle(probe.x, probe.y, probe.hitRadius, d.x, d.y, d.hitRadius)) {
        state.spectralCharge = Math.max(0, state.spectralCharge - 12);
        damageProbe(14, d.x, d.y, "INTERFERENCE DRONE");
        break;
      }
    }

    // 7. Update Pulses & Pulse-vs-Sprite Collisions
    for (let i = pulses.length - 1; i >= 0; i--) {
      const p = pulses[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;

      if (p.life <= 0 || p.x < -20 || p.x > WIDTH + 20 || p.y < -20 || p.y > HEIGHT + 20) {
        pulses.splice(i, 1);
        continue;
      }

      // Pulse vs Star Core (absorbed)
      if (Collision.circleVsCircle(p.x, p.y, p.hitRadius, CX, CY, currentSector.starRadius - 8)) {
        spawnBurst(p.x, p.y, "#fde047", 5, 90);
        pulses.splice(i, 1);
        continue;
      }

      // Pulse vs Prism (Refract & Split!)
      let consumed = false;
      for (let j = 0; j < prisms.length; j++) {
        const prism = prisms[j];
        if (
          !p.refractedPrismIds.has(prism.id) &&
          Collision.circleVsCircle(p.x, p.y, p.hitRadius, prism.x, prism.y, prism.hitRadius)
        ) {
          p.refractedPrismIds.add(prism.id);
          p.band = "PRISMATIC";
          p.power = 2;
          p.vx *= 1.18;
          p.vy *= 1.18;
          p.life = Math.max(p.life, 1.1);
          prism.pulseGlow = 0.5;

          // Spawn twin angled refracted bolt
          const baseAngle = Math.atan2(p.vy, p.vx);
          const speed = Math.hypot(p.vx, p.vy);
          const splitAngle = baseAngle + (Math.random() > 0.5 ? 0.24 : -0.24);
          const cloneSet = new Set(p.refractedPrismIds);
          pulses.push({
            x: prism.x + Math.cos(splitAngle) * 22,
            y: prism.y + Math.sin(splitAngle) * 22,
            vx: Math.cos(splitAngle) * speed,
            vy: Math.sin(splitAngle) * speed,
            band: "PRISMATIC",
            hitRadius: 9,
            power: 2,
            life: 1.0,
            refractedPrismIds: cloneSet
          });

          SoundFX.refract();
          spawnShockwave(prism.x, prism.y, "#e0f2fe", 52);
          addFloatingText(prism.x, prism.y - 22, "REFRACTED x2!", "#fef08a");
          setStatusFeed("PRISM REFRACTION — FULL SPECTRUM SPLIT");
          break;
        }
      }

      // Pulse vs Eclipses (Temporary Light Beam Blockage — prevents lock activation)
      for (let j = 0; j < eclipses.length; j++) {
        const ec = eclipses[j];
        if (Collision.circleVsCircle(p.x, p.y, p.hitRadius, ec.x, ec.y, ec.hitRadius)) {
          consumed = true;
          ec.blockingFlash = 0.65;
          SoundFX.mismatch();
          spawnBurst(p.x, p.y, "#fbbf24", 8, 120);
          addFloatingText(ec.x, ec.y - 22, "BEAM ECLIPSED!", "#fbbf24");
          setStatusFeed("BEAM ECLIPSED — PULSE BLOCKED");
          break;
        }
      }
      if (consumed) {
        pulses.splice(i, 1);
        continue;
      }

      // Pulse vs Receptors (Delegated to Reusable ElementalLockSystem)
      for (let j = 0; j < receptors.length; j++) {
        const rec = receptors[j];
        if (Collision.circleVsCircle(p.x, p.y, p.hitRadius, rec.x, rec.y, rec.hitRadius)) {
          consumed = true;
          ElementalLockSystem.attemptActivation(rec, p.band, p.power, false);
          break;
        }
      }
      if (consumed) {
        pulses.splice(i, 1);
        continue;
      }

      // Pulse vs Asteroids
      for (let j = asteroids.length - 1; j >= 0; j--) {
        const ast = asteroids[j];
        if (Collision.circleVsCircle(p.x, p.y, p.hitRadius, ast.x, ast.y, ast.hitRadius)) {
          consumed = true;
          ast.hp -= p.power;
          ast.hitFlash = 0.18;
          spawnBurst(p.x, p.y, "#94a3b8", 8, 120);
          if (ast.hp <= 0) {
            const pts = Math.round(140 * state.combo);
            state.score += pts;
            spawnShockwave(ast.x, ast.y, "#cbd5e1", 52);
            spawnBurst(ast.x, ast.y, "#fbbf24", 16, 175);
            addFloatingText(ast.x, ast.y - 18, `+${pts} SHATTER`, "#fde68a");
            // Drop a bonus photon
            photons.push({
              x: ast.x,
              y: ast.y,
              baseRadius: Math.hypot(ast.x - CX, ast.y - CY),
              angle: Math.atan2(ast.y - CY, ast.x - CX),
              orbitSpeed: 0.12,
              bobPhase: 0,
              size: 28,
              hitRadius: 14,
              band: state.activeBand
            });
            asteroids.splice(j, 1);
          }
          break;
        }
      }
      if (consumed) {
        pulses.splice(i, 1);
        continue;
      }

      // Pulse vs Drones
      for (let j = drones.length - 1; j >= 0; j--) {
        const d = drones[j];
        if (Collision.circleVsCircle(p.x, p.y, p.hitRadius, d.x, d.y, d.hitRadius)) {
          consumed = true;
          d.hp -= p.power;
          d.hitFlash = 0.18;
          spawnBurst(p.x, p.y, "#ec4899", 9, 140);
          if (d.hp <= 0) {
            const pts = Math.round(200 * state.combo);
            state.score += pts;
            spawnShockwave(d.x, d.y, "#f472b6", 56);
            addFloatingText(d.x, d.y - 18, `+${pts} DRONE CLEARED`, "#fbcfe8");
            drones.splice(j, 1);
            state.droneRespawnQueue.push(9.5);
          }
          break;
        }
      }
      if (consumed) {
        pulses.splice(i, 1);
      }
    }

    // 8. Update Visual FX (Particles, Shockwaves, Floating Text)
    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= Math.pow(0.15, dt);
      pt.vy *= Math.pow(0.15, dt);
      pt.life -= dt;
      if (pt.life <= 0) particles.splice(i, 1);
    }

    for (let i = shockwaves.length - 1; i >= 0; i--) {
      const sw = shockwaves[i];
      sw.life -= dt;
      const progress = 1 - sw.life / sw.maxLife;
      sw.r = 8 + (sw.maxRadius - 8) * progress;
      if (sw.life <= 0) shockwaves.splice(i, 1);
    }

    for (let i = floatingTexts.length - 1; i >= 0; i--) {
      const ft = floatingTexts[i];
      ft.y += ft.vy * dt;
      ft.life -= dt;
      if (ft.life <= 0) floatingTexts.splice(i, 1);
    }

    // 9. Check Sector Win Condition with strict alignment & element validation
    if (ElementalLockSystem.validateAllLocks()) {
      saveClearedSector(currentSector.id);
      const timeBonus = state.timeRemaining !== null ? Math.round(state.timeRemaining * 10) : 0;
      state.score += Math.round(500 + state.integrity * 5 + timeBonus);
      SoundFX.sectorClear();
      if (currentSector.isTutorial && state.sectorIndex + 1 < SECTORS.length) {
        state.phase = "TUTORIAL_PREVIEW";
        state.tutorialPreviewTimer = state.tutorialPreviewDuration;
        setStatusFeed("TRAINING COMPLETE — PREVIEWING LEVEL 2 CYCLING ARMS");
      } else if (state.sectorIndex + 1 < SECTORS.length) {
        state.phase = "SECTOR_CLEAR";
        showOverlay("SECTOR_CLEAR");
      } else {
        state.phase = "VICTORY";
        showOverlay("VICTORY");
      }
    }

    updateHUD();
  }

  // =========================================================================
  // 9. CANVAS RENDERER
  // =========================================================================
  function drawSprite(key, x, y, size, angle = 0) {
    const entry = sprites[key];
    if (entry && entry.loaded && entry.img) {
      ctx.save();
      ctx.translate(x, y);
      if (angle !== 0) ctx.rotate(angle);
      ctx.drawImage(entry.img, -size / 2, -size / 2, size, size);
      ctx.restore();
      return true;
    }
    return false;
  }

  function drawBrassGear(x, y, radius, teeth, angle, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = "#d97706";
    ctx.fillStyle = "rgba(120, 53, 15, 0.25)";
    ctx.lineWidth = 1.6;

    const innerR = radius * 0.82;
    const outerR = radius;
    ctx.beginPath();
    for (let i = 0; i < teeth; i++) {
      const a0 = (Math.PI * 2 * i) / teeth;
      const a1 = a0 + (Math.PI * 2) / (teeth * 4);
      const a2 = a0 + (Math.PI * 2) / (teeth * 2);
      const a3 = a0 + (Math.PI * 2 * 3) / (teeth * 4);
      if (i === 0) ctx.moveTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
      else ctx.lineTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
      ctx.lineTo(Math.cos(a1) * outerR, Math.sin(a1) * outerR);
      ctx.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
      ctx.lineTo(Math.cos(a3) * innerR, Math.sin(a3) * innerR);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner hub & spokes
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.56, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.18, 0, Math.PI * 2);
    ctx.stroke();
    for (let s = 0; s < 4; s++) {
      const sa = (Math.PI * 2 * s) / 4;
      ctx.beginPath();
      ctx.moveTo(Math.cos(sa) * radius * 0.18, Math.sin(sa) * radius * 0.18);
      ctx.lineTo(Math.cos(sa) * radius * 0.56, Math.sin(sa) * radius * 0.56);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawAntiqueBrassMachinery(nowSec, isBackdropRich) {
    const gearAlpha = isBackdropRich ? 0.36 : 0.14;
    drawBrassGear(96, 94, 74, 18, nowSec * 0.18, gearAlpha);
    drawBrassGear(184, 54, 42, 12, -nowSec * 0.27 + 0.2, gearAlpha * 0.9);
    drawBrassGear(WIDTH - 96, HEIGHT - 94, 82, 20, -nowSec * 0.15, gearAlpha);
    drawBrassGear(WIDTH - 196, HEIGHT - 56, 44, 12, nowSec * 0.28, gearAlpha * 0.9);
    drawBrassGear(WIDTH - 86, 86, 54, 14, nowSec * 0.2, gearAlpha * 0.75);
    drawBrassGear(88, HEIGHT - 86, 56, 14, -nowSec * 0.22, gearAlpha * 0.75);

    // Outer astrolabe calibrated azimuth ring
    ctx.save();
    ctx.translate(CX, CY);
    ctx.rotate(nowSec * 0.03);
    ctx.strokeStyle = isBackdropRich ? "rgba(251, 191, 36, 0.22)" : "rgba(217, 119, 6, 0.1)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, 298, 0, Math.PI * 2);
    ctx.stroke();
    for (let d = 0; d < 72; d++) {
      const a = (Math.PI * 2 * d) / 72;
      const len = d % 6 === 0 ? 10 : 4;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 293, Math.sin(a) * 293);
      ctx.lineTo(Math.cos(a) * (293 + len), Math.sin(a) * (293 + len));
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawSpectrumGlow(nowSec, isBackdropRich) {
    const alphaScale = isBackdropRich ? 1.0 : 0.28;
    const baseAngle = nowSec * 0.12;
    const spectrumColors = [
      { color: "rgba(239, 68, 68, 0.18)", spread: -0.21 },   // Hydrogen Red
      { color: "rgba(250, 204, 21, 0.16)", spread: -0.07 },  // Helium Yellow
      { color: "rgba(34, 197, 94, 0.17)", spread: 0.07 },    // Carbon Green
      { color: "rgba(59, 130, 246, 0.18)", spread: 0.21 }    // Oxygen Blue
    ];

    ctx.save();
    ctx.globalAlpha = alphaScale;
    ctx.globalCompositeOperation = "screen";
    spectrumColors.forEach((band) => {
      const a = baseAngle + band.spread;
      const grad = ctx.createLinearGradient(CX, CY, CX + Math.cos(a) * 520, CY + Math.sin(a) * 520);
      grad.addColorStop(0, band.color);
      grad.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(CX, CY);
      ctx.arc(CX, CY, 520, a - 0.065, a + 0.065);
      ctx.closePath();
      ctx.fill();
    });
    ctx.restore();
  }

  function drawCelestialPlanets(nowSec, isBackdropRich) {
    const planets = [
      { orbitR: 158, speed: 0.14, phase: 0.6, r: 13, c1: "#fde68a", c2: "#b45309", ring: false },
      { orbitR: 236, speed: -0.09, phase: 2.5, r: 19, c1: "#bae6fd", c2: "#0369a1", ring: true },
      { orbitR: 292, speed: 0.06, phase: 4.3, r: 16, c1: "#e9d5ff", c2: "#6b21a8", ring: false },
      { orbitR: 342, speed: -0.045, phase: 5.5, r: 11, c1: "#fda4af", c2: "#9f1239", ring: false }
    ];

    const animT = currentSector.isTutorial ? 0 : nowSec;
    ctx.save();
    ctx.globalAlpha = isBackdropRich ? 0.85 : 0.3;
    planets.forEach((pl) => {
      const a = pl.phase + animT * pl.speed;
      const px = CX + Math.cos(a) * pl.orbitR;
      const py = CY + Math.sin(a) * (pl.orbitR * 0.72);

      // Subtle atmospheric halo
      const halo = ctx.createRadialGradient(px, py, pl.r * 0.4, px, py, pl.r * 2.1);
      halo.addColorStop(0, pl.c1);
      halo.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(px, py, pl.r * 2.1, 0, Math.PI * 2);
      ctx.fill();

      // Planet sphere
      const sphere = ctx.createRadialGradient(px - pl.r * 0.35, py - pl.r * 0.35, 2, px, py, pl.r);
      sphere.addColorStop(0, pl.c1);
      sphere.addColorStop(1, pl.c2);
      ctx.fillStyle = sphere;
      ctx.beginPath();
      ctx.arc(px, py, pl.r, 0, Math.PI * 2);
      ctx.fill();

      // Planetary ring for ringed gas giant
      if (pl.ring) {
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(-0.38);
        ctx.strokeStyle = "rgba(253, 230, 138, 0.65)";
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.ellipse(0, 0, pl.r * 1.85, pl.r * 0.52, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    });
    ctx.restore();
  }

  function drawObservatoryDome(nowSec, isBackdropRich) {
    ctx.save();
    ctx.strokeStyle = isBackdropRich ? "rgba(217, 119, 6, 0.2)" : "rgba(217, 119, 6, 0.11)";
    ctx.lineWidth = 1.2;

    // Observatory dome meridian ribs & equatorial curves
    [-1, 1].forEach((dir) => {
      ctx.beginPath();
      ctx.ellipse(CX, CY, 440, 275, dir * 0.22, 0, Math.PI * 2);
      ctx.stroke();
    });

    // Outer engraved observatory brass bezel corners
    ctx.strokeStyle = "rgba(251, 191, 36, 0.32)";
    ctx.lineWidth = 2;
    const pad = 12;
    const arm = 26;
    [
      [pad, pad, 1, 1],
      [WIDTH - pad, pad, -1, 1],
      [pad, HEIGHT - pad, 1, -1],
      [WIDTH - pad, HEIGHT - pad, -1, -1]
    ].forEach(([x, y, sx, sy]) => {
      ctx.beginPath();
      ctx.moveTo(x + sx * arm, y);
      ctx.lineTo(x, y);
      ctx.lineTo(x, y + sy * arm);
      ctx.stroke();
    });

    // Subtle astrolabe crosshairs
    ctx.strokeStyle = "rgba(217, 119, 6, 0.14)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(CX, 16);
    ctx.lineTo(CX, HEIGHT - 16);
    ctx.moveTo(40, CY);
    ctx.lineTo(WIDTH - 40, CY);
    ctx.stroke();
    ctx.restore();
  }

  function getRequiredTutorialLock() {
    if (!currentSector.isTutorial) return null;
    return receptors.find((r) => !r.locked) || null;
  }

  function drawEpicycleArms(nowSec) {
    const reqLock = state.phase === "PLAYING" ? getRequiredTutorialLock() : null;
    ctx.save();
    // Draw mechanical brass epicycle linkage arms connecting the central spectroscope to each Receptor & Prism
    receptors.forEach((rec, idx) => {
      const ring = rings[rec.ringIndex];
      const midR = ring.radius * 0.56;
      const isStaticTutorial = currentSector.isTutorial && state.phase !== "TUTORIAL_PREVIEW";
      let jx;
      let jy;
      let subWheelR = 14;
      if (rec.epicycleRadius > 0) {
        jx = rec.deferentX;
        jy = rec.deferentY;
        subWheelR = rec.epicycleRadius;
      } else {
        const sway = isStaticTutorial ? 0 : Math.sin(state.epicyclePhase + idx * 1.1) * 0.14;
        const jointAngle = rec.angle - 0.28 * state.currentTideFactor + sway;
        jx = CX + Math.cos(jointAngle) * midR;
        jy = CY + Math.sin(jointAngle) * midR;
      }

      const isRequiredArm = reqLock && reqLock.id === rec.id;
      const band = SPECTRAL_BANDS[rec.band];

      // Primary radial brass arm (brightly highlighted when it is the required tutorial arm)
      if (isRequiredArm) {
        ctx.save();
        ctx.shadowColor = band.color;
        ctx.shadowBlur = 12;
        ctx.strokeStyle = band.color;
        ctx.lineWidth = 4.6;
        ctx.beginPath();
        ctx.moveTo(CX, CY);
        ctx.lineTo(jx, jy);
        ctx.lineTo(rec.x, rec.y);
        ctx.stroke();
        ctx.restore();
      } else {
        ctx.strokeStyle = "rgba(217, 119, 6, 0.34)";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(CX, CY);
        ctx.lineTo(jx, jy);
        ctx.lineTo(rec.x, rec.y);
        ctx.stroke();
      }

      // Highlight edge on linkage arm
      ctx.strokeStyle = isRequiredArm ? "#ffffff" : "rgba(253, 230, 138, 0.24)";
      ctx.lineWidth = isRequiredArm ? 1.4 : 1;
      ctx.beginPath();
      ctx.moveTo(CX, CY);
      ctx.lineTo(jx, jy);
      ctx.lineTo(rec.x, rec.y);
      ctx.stroke();

      // Secondary epicycle sub-wheel around pivot joint
      ctx.strokeStyle = isRequiredArm ? band.color : "rgba(251, 191, 36, 0.22)";
      ctx.lineWidth = isRequiredArm ? 1.8 : 1.2;
      ctx.beginPath();
      ctx.arc(jx, jy, subWheelR, 0, Math.PI * 2);
      ctx.stroke();

      // Brass pivot rivet
      ctx.fillStyle = isRequiredArm ? band.core : "#d97706";
      ctx.beginPath();
      ctx.arc(jx, jy, isRequiredArm ? 4.5 : 3.5, 0, Math.PI * 2);
      ctx.fill();

      if (isRequiredArm) {
        ctx.fillStyle = band.core;
        ctx.font = "bold 9px Consolas, monospace";
        ctx.textAlign = "center";
        ctx.fillText("REQUIRED ARM", jx, jy - 18);
      }
    });

    // Subtle epicycle ring guides around prisms
    prisms.forEach((prism) => {
      ctx.strokeStyle = "rgba(125, 211, 252, 0.2)";
      ctx.lineWidth = 1.2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(prism.x, prism.y, 28, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    });
    ctx.restore();
  }

  function drawCentralSpectroscope(nowSec) {
    const activeBand = SPECTRAL_BANDS[state.activeBand];
    const rOuter = currentSector.starRadius + 16;

    ctx.save();
    ctx.translate(CX, CY);

    // Rotating antique brass collimator ring
    ctx.save();
    ctx.rotate(-nowSec * 0.4);
    ctx.strokeStyle = "rgba(251, 191, 36, 0.65)";
    ctx.lineWidth = 2.5;
    ctx.setLineDash([12, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, rOuter, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // Central spectroscope optical slit & aperture pointing along spectroscope arm
    const aimAngle =
      state.phase === "PLAYING" || state.phase === "PAUSED" ? spectroscope.angle : nowSec * 0.55;
    ctx.save();
    ctx.rotate(aimAngle);
    ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
    ctx.strokeStyle = activeBand.color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.rect(rOuter - 8, -7, 16, 14);
    ctx.fill();
    ctx.stroke();

    // Optical collimator beam flare
    const beamGrad = ctx.createLinearGradient(rOuter + 6, 0, rOuter + 44, 0);
    beamGrad.addColorStop(0, activeBand.glow);
    beamGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(rOuter + 8, -4);
    ctx.lineTo(rOuter + 46, -12);
    ctx.lineTo(rOuter + 46, 12);
    ctx.lineTo(rOuter + 8, 4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.restore();

    // Central Star Core Sprite (+ Celestial Core Restoration stage ring on Level 5)
    const coreSize = currentSector.starRadius * 2.35;
    if (!drawSprite("star_core", CX, CY, coreSize, nowSec * 0.25)) {
      ctx.fillStyle = "#fbbf24";
      ctx.beginPath();
      ctx.arc(CX, CY, currentSector.starRadius, 0, Math.PI * 2);
      ctx.fill();
    }

    if (currentSector.celestialCore && currentSector.celestialCore.enabled) {
      const doneStages = Math.max(0, state.corePuzzle.currentStage - 1);
      const corePct = state.corePuzzle.enabled ? doneStages / state.corePuzzle.totalStages : 0;
      const stageDisplay = Math.min(5, state.corePuzzle.currentStage);
      const coreR = currentSector.starRadius + 6;
      ctx.save();
      // Dimmed fractured overlay until restored
      if (corePct < 1) {
        ctx.fillStyle = `rgba(2, 6, 23, ${(0.58 * (1 - corePct)).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(CX, CY, currentSector.starRadius - 4, 0, Math.PI * 2);
        ctx.fill();
      }
      // Stage restoration progress ring around the large core
      ctx.strokeStyle = "rgba(148, 163, 184, 0.25)";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(CX, CY, coreR, 0, Math.PI * 2);
      ctx.stroke();

      if (corePct > 0) {
        ctx.strokeStyle = stageDisplay >= 5 ? "#fef08a" : stageDisplay >= 2 ? "#e879f9" : "#38bdf8";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(CX, CY, coreR, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * corePct);
        ctx.stroke();
      }

      if (state.corePuzzle.currentStage === 5 && state.phase === "PLAYING") {
        const pulse = 0.55 + 0.45 * Math.sin(nowSec * 10);
        ctx.strokeStyle = `rgba(254, 240, 138, ${pulse.toFixed(2)})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(CX, CY, coreR + 7, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = "#fef08a";
        ctx.font = "bold 10px Consolas, monospace";
        ctx.textAlign = "center";
        ctx.fillText("STAGE 5: PRESS [ENTER] TO UNLOCK CORE", CX, CY - currentSector.starRadius - 36);
      }

      ctx.fillStyle = stageDisplay >= 5 ? "#fef08a" : state.alphaCompleted ? "#f5d0fe" : "#bae6fd";
      ctx.font = "bold 9px Consolas, monospace";
      ctx.textAlign = "center";
      ctx.fillText(
        `CORE STAGE ${stageDisplay}/5 · ${Math.round(corePct * 100)}%`,
        CX,
        CY + currentSector.starRadius + 24
      );
      ctx.restore();
    }
  }

  function drawTargetAlignmentMarkers(nowSec) {
    ctx.save();
    receptors.forEach((rec) => {
      if (rec.locked) return;
      const ring = rings[rec.ringIndex];
      const lockRadius = Math.hypot(rec.x - CX, rec.y - CY) || ring.radius;
      const band = SPECTRAL_BANDS[rec.band];
      const netArm = state.dualNetworks && rec.network === "BETA" ? spectroscopeBeta : spectroscope;
      const isBetaStandby = state.dualNetworks && rec.network === "BETA" && !state.alphaCompleted;
      const diff = shortestAngleDiff(netArm.angle, rec.targetAngle);
      const absDiff = Math.abs(diff);
      const inTol = !isBetaStandby && absDiff <= rec.toleranceRad;
      const nearTol = !isBetaStandby && !inTol && absDiff <= rec.toleranceRad * 2.6;

      // Tolerance wedge zone anchored to the lock's exact target alignment
      const startA = rec.targetAngle - rec.toleranceRad;
      const endA = rec.targetAngle + rec.toleranceRad;
      ctx.fillStyle = inTol
        ? "rgba(74, 222, 128, 0.22)"
        : nearTol
          ? "rgba(251, 191, 36, 0.14)"
          : isBetaStandby
            ? "rgba(232, 121, 249, 0.04)"
            : "rgba(148, 163, 184, 0.06)";
      ctx.beginPath();
      ctx.moveTo(CX, CY);
      ctx.arc(CX, CY, lockRadius + 26, startA, endA);
      ctx.closePath();
      ctx.fill();

      // Target alignment boundary ticks at the lock's live orbital radius
      [startA, endA].forEach((boundA) => {
        ctx.strokeStyle = inTol ? "#4ade80" : band.color;
        ctx.lineWidth = inTol ? 2.2 : 1.5;
        ctx.beginPath();
        ctx.moveTo(CX + Math.cos(boundA) * (lockRadius - 16), CY + Math.sin(boundA) * (lockRadius - 16));
        ctx.lineTo(CX + Math.cos(boundA) * (lockRadius + 16), CY + Math.sin(boundA) * (lockRadius + 16));
        ctx.stroke();
      });

      // Exact center target alignment marker pin
      const mx = CX + Math.cos(rec.targetAngle) * (lockRadius + 24);
      const my = CY + Math.sin(rec.targetAngle) * (lockRadius + 24);
      ctx.fillStyle = inTol ? "#ffffff" : band.color;
      ctx.beginPath();
      ctx.arc(mx, my, inTol ? 4.5 : 3.2, 0, Math.PI * 2);
      ctx.fill();

      if (nearTol && state.phase === "PLAYING") {
        const errDeg = ((absDiff * 180) / Math.PI).toFixed(1);
        ctx.fillStyle = "rgba(253, 230, 138, 0.85)";
        ctx.font = "bold 9px Consolas, monospace";
        ctx.textAlign = "center";
        ctx.fillText(`CLOSE Δ${errDeg}° (>±${rec.toleranceDeg.toFixed(1)}°)`, rec.x, rec.y - 34);
      }
    });
    ctx.restore();
  }

  function drawSpectrumDisplay() {
    // Engraved brass Absorption Spectrum Analyzer (top-left of playfield)
    const boxX = 16;
    const boxY = 14;
    const boxW = 316;
    const boxH = state.dualNetworks ? 98 : 74;

    const hasWarn = state.lockWarningTimer > 0;
    const beamHitLock = state.beamHitTarget && state.beamHitTarget.type === "LOCK" ? state.beamHitTarget.entity : null;
    const beamEclipsed = state.beamHitTarget && state.beamHitTarget.type === "ECLIPSE";
    const activeArm = getActiveArm();

    ctx.save();
    ctx.fillStyle = hasWarn ? "rgba(42, 10, 16, 0.92)" : "rgba(8, 12, 24, 0.9)";
    ctx.strokeStyle = hasWarn ? "#ef4444" : "rgba(217, 119, 6, 0.62)";
    ctx.lineWidth = hasWarn ? 2.2 : 1.5;
    ctx.beginPath();
    ctx.roundRect(boxX, boxY, boxW, boxH, 7);
    ctx.fill();
    ctx.stroke();

    // Header
    ctx.fillStyle = hasWarn ? "#fca5a5" : "#fde68a";
    ctx.font = "bold 9px Consolas, monospace";
    ctx.textAlign = "left";
    ctx.fillText(
      hasWarn
        ? "! WARNING: INCORRECT LOCK ALIGNMENT !"
        : state.dualNetworks
          ? `DUAL SPECTRUM // CHANNELS ${state.completedChannels}/${state.totalChannels} (LOCKS ${state.completedLocks}/${state.totalLocks})`
          : `ABSORPTION SPECTRUM // LOCKS ${state.completedLocks}/${state.totalLocks}`,
      boxX + 9,
      boxY + 13
    );

    // Continuous visible spectrum bar (single or dual-network stacked absorption bars)
    const barX = boxX + 10;
    const barW = boxW - 20;

    if (state.dualNetworks) {
      const patterns = [
        { id: "ALPHA", label: "ALPHA [A]", color: "#38bdf8", y: boxY + 24, h: 12 },
        { id: "BETA", label: "BETA [B]", color: "#e879f9", y: boxY + 49, h: 12 }
      ];
      patterns.forEach((pat) => {
        const isNetActive = state.activeNetwork === pat.id;
        ctx.fillStyle = isNetActive ? pat.color : "#64748b";
        ctx.font = "bold 8px Consolas, monospace";
        ctx.textAlign = "left";
        ctx.fillText(pat.label, barX, pat.y - 2);

        const grad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
        grad.addColorStop(0.0, "#1d4ed8");
        grad.addColorStop(0.22, "#3b82f6");
        grad.addColorStop(0.42, "#22c55e");
        grad.addColorStop(0.66, "#facc15");
        grad.addColorStop(0.88, "#ef4444");
        grad.addColorStop(1.0, "#991b1b");
        ctx.fillStyle = grad;
        ctx.fillRect(barX, pat.y, barW, pat.h);

        ctx.fillStyle = isNetActive ? "rgba(3, 6, 15, 0.36)" : "rgba(3, 6, 15, 0.65)";
        ctx.fillRect(barX, pat.y, barW, pat.h);

        ctx.strokeStyle = isNetActive ? pat.color : "rgba(148, 163, 184, 0.28)";
        ctx.lineWidth = isNetActive ? 1.5 : 1;
        ctx.strokeRect(barX, pat.y, barW, pat.h);

        // Network-specific absorption line notches & pins
        receptors
          .filter((r) => r.network === pat.id)
          .forEach((rec) => {
            const band = SPECTRAL_BANDS[rec.band];
            const lx = barX + band.spectrumPos * barW;
            ctx.fillStyle = rec.locked ? "#fde047" : band.color;
            ctx.fillRect(lx - 1.5, pat.y, 3, pat.h);
            if (!rec.locked) {
              ctx.fillStyle = "#02040a";
              ctx.fillRect(lx - 0.8, pat.y + 2, 1.6, pat.h - 4);
            }
          });
      });

      const activeBandObj = SPECTRAL_BANDS[state.activeBand];
      const activeLx = barX + activeBandObj.spectrumPos * barW;
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.moveTo(activeLx, boxY + 62);
      ctx.lineTo(activeLx - 4, boxY + 68);
      ctx.lineTo(activeLx + 4, boxY + 68);
      ctx.closePath();
      ctx.fill();
    } else {
      const barY = boxY + 23;
      const barH = 16;
      const grad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
      grad.addColorStop(0.0, "#1d4ed8");
      grad.addColorStop(0.22, "#3b82f6"); // Oxygen Blue
      grad.addColorStop(0.42, "#22c55e"); // Carbon Green
      grad.addColorStop(0.66, "#facc15"); // Helium Yellow
      grad.addColorStop(0.88, "#ef4444"); // Hydrogen Red
      grad.addColorStop(1.0, "#991b1b");
      ctx.fillStyle = grad;
      ctx.fillRect(barX, barY, barW, barH);

      // Subtle dark overlay so bright coloured elemental spectral lines pop clearly
      ctx.fillStyle = "rgba(3, 6, 15, 0.42)";
      ctx.fillRect(barX, barY, barW, barH);

      // Visible coloured spectral lines for all 4 elements + active target alignment markers
      BAND_ORDER.forEach((bandId) => {
        const band = SPECTRAL_BANDS[bandId];
        const lx = barX + band.spectrumPos * barW;

        // Glowing coloured spectral line
        ctx.save();
        ctx.shadowColor = band.color;
        ctx.shadowBlur = state.activeBand === bandId ? 10 : 5;
        ctx.fillStyle = band.color;
        ctx.fillRect(lx - 1.5, barY, 3, barH);
        ctx.restore();

        // Selected filter alignment marker (bottom triangle)
        if (state.activeBand === bandId) {
          ctx.fillStyle = "#ffffff";
          ctx.beginPath();
          ctx.moveTo(lx, barY + barH + 1);
          ctx.lineTo(lx - 4, barY + barH + 7);
          ctx.lineTo(lx + 4, barY + barH + 7);
          ctx.closePath();
          ctx.fill();
        }
      });

      // Dark absorption notches + top target alignment markers for current sector's Elemental Locks
      const reqLock = state.phase === "PLAYING" ? getRequiredTutorialLock() : null;
      receptors.forEach((rec) => {
        const band = SPECTRAL_BANDS[rec.band];
        const lx = barX + band.spectrumPos * barW;

        // Dark absorption line notch inside spectrum
        if (!rec.locked) {
          ctx.fillStyle = "#02040a";
          ctx.fillRect(lx - 1, barY + 2, 2, barH - 4);
        }

        // Top target alignment marker pin
        ctx.fillStyle = rec.locked ? "#fde047" : band.color;
        ctx.beginPath();
        ctx.moveTo(lx, barY - 1);
        ctx.lineTo(lx - 4, barY - 7);
        ctx.lineTo(lx + 4, barY - 7);
        ctx.closePath();
        ctx.fill();

        // Highlight required target line during tutorial OR glowing bridge when spectroscope beam connects
        if ((reqLock && reqLock.id === rec.id) || (beamHitLock && beamHitLock.id === rec.id)) {
          const isConnected = beamHitLock && beamHitLock.id === rec.id;
          ctx.strokeStyle = isConnected
            ? rec.band === state.activeBand
              ? "#4ade80"
              : "#ef4444"
            : "#ffffff";
          ctx.lineWidth = 1.8;
          ctx.strokeRect(lx - 5, barY - 3, 10, barH + 6);

          if (reqLock && reqLock.id === rec.id && !rec.locked) {
            ctx.fillStyle = "#ffffff";
            ctx.font = "bold 8px Consolas, monospace";
            ctx.textAlign = "center";
            ctx.fillText("TARGET", lx, barY - 8);
          }
        }
      });
    }

    // Alignment tolerance status footer inside Spectrum Display
    const near = activeArm.nearestReceptor;
    const aligned = activeArm.alignedReceptor;
    let statusText = "ALL LOCKS SEALED";
    let statusColor = "#fde047";
    if (hasWarn && state.lastWarningMessage) {
      statusText = state.lastWarningMessage.slice(0, 44);
      statusColor = "#fca5a5";
    } else if (beamEclipsed) {
      statusText = "BEAM ECLIPSED — WAIT FOR CLEAR PATH";
      statusColor = "#fbbf24";
    } else if (near) {
      const errDeg = Math.abs((activeArm.nearestDiff * 180) / Math.PI).toFixed(1);
      const tolDeg = near.toleranceDeg.toFixed(1);
      const nearBand = SPECTRAL_BANDS[near.band];
      if (aligned && state.activeBand === aligned.band) {
        statusText = `MATCHED: ${nearBand.name} (Δ${errDeg}° ≤ ±${tolDeg}°)`;
        statusColor = "#4ade80";
      } else if (aligned) {
        statusText = `ALIGNED Δ${errDeg}° — NEED [${nearBand.key}] ${nearBand.name}`;
        statusColor = nearBand.color;
      } else {
        statusText = `TARGET: ${nearBand.name} Δ${errDeg}° (TOL ±${tolDeg}°)`;
        statusColor = Math.abs(activeArm.nearestDiff) <= near.toleranceRad * 2.5 ? "#fde68a" : "#94a3b8";
      }
    }

    ctx.fillStyle = statusColor;
    ctx.font = "bold 10px Consolas, monospace";
    ctx.textAlign = "left";
    ctx.fillText(statusText, boxX + 9, boxY + (state.dualNetworks ? 88 : 63));

    ctx.restore();
  }

  function drawTutorialGuide(nowSec) {
    if (!currentSector.isTutorial) return;

    if (state.phase === "TUTORIAL_PREVIEW") {
      // Short preview banner while stationary arms begin cycling clockwise & retrograde for Level 2
      const secsLeft = Math.max(0, state.tutorialPreviewTimer).toFixed(1);
      ctx.save();
      ctx.fillStyle = "rgba(8, 12, 24, 0.9)";
      ctx.strokeStyle = "#fbbf24";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(CX - 285, 16, 570, 62, 10);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#4ade80";
      ctx.font = "bold 10px Consolas, monospace";
      ctx.textAlign = "center";
      ctx.fillText("TRAINING ROOM MASTERED // INITIALIZING LEVEL 2 PREVIEW", CX, 34);

      ctx.fillStyle = "#fef3c7";
      ctx.font = "bold 14px Georgia, serif";
      ctx.fillText("RETROGRADE PLANETARY ARMS CYCLING...", CX, 53);

      ctx.fillStyle = "#93c5fd";
      ctx.font = "10px Consolas, monospace";
      ctx.fillText(`Observe prograde & retrograde orbits (${secsLeft}s) · Press [SPACE/ENTER] to continue`, CX, 69);
      ctx.restore();
      return;
    }

    if (state.phase !== "PLAYING") return;

    const boxX = WIDTH - 346;
    const boxY = 14;
    const boxW = 330;
    const boxH = 154;

    const reqLock = getRequiredTutorialLock();
    const aligned = spectroscope.alignedReceptor;
    let stepTitle = "TRAINING COMPLETE";
    let stepAction = "All 3 objectives complete!";
    let accent = "#4ade80";

    if (reqLock) {
      const needed = SPECTRAL_BANDS[reqLock.band];
      const diffToReq = shortestAngleDiff(spectroscope.angle, reqLock.targetAngle);
      const isAlignedOnReq = aligned && aligned.id === reqLock.id;
      if (!isAlignedOnReq) {
        const dirLabel = diffToReq >= 0 ? "CLOCKWISE [D / ►]" : "ANTICLOCKWISE [A / ◄]";
        stepTitle = `STEP 1 // ROTATE SPECTROSCOPE`;
        stepAction = `Drag Mouse or turn ${dirLabel} to ${needed.name}`;
        accent = "#fde68a";
      } else if (state.activeBand !== reqLock.band) {
        stepTitle = `STEP 2 // IDENTIFY ABSORPTION LINE`;
        stepAction = `Target line highlighted! Press [${needed.key}] ${needed.name}`;
        accent = needed.color;
      } else {
        stepTitle = `STEP 3 // MATCH ELEMENTAL LOCK`;
        stepAction = `Aligned & matched! Press [ENTER] to seal lock`;
        accent = "#4ade80";
      }
    }

    ctx.save();
    ctx.fillStyle = "rgba(8, 12, 24, 0.92)";
    ctx.strokeStyle = "rgba(217, 119, 6, 0.68)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(boxX, boxY, boxW, boxH, 7);
    ctx.fill();
    ctx.stroke();

    // Header + Live Objective Progress
    ctx.fillStyle = accent;
    ctx.font = "bold 9px Consolas, monospace";
    ctx.textAlign = "left";
    ctx.fillText(`TRAINING GUIDE (EASY) // ${stepTitle}`, boxX + 10, boxY + 15);

    ctx.fillStyle = "#f8fafc";
    ctx.font = "bold 11px Consolas, monospace";
    ctx.fillText(stepAction, boxX + 10, boxY + 33);

    // Step-by-step quick reference
    ctx.fillStyle = "#94a3b8";
    ctx.font = "10px Consolas, monospace";
    ctx.fillText("1. Rotate: Drag / [A][D]   2. Line: [1-3]   3. Lock: [ENTER]", boxX + 10, boxY + 50);

    // Divider
    ctx.strokeStyle = "rgba(217, 119, 6, 0.35)";
    ctx.beginPath();
    ctx.moveTo(boxX + 10, boxY + 58);
    ctx.lineTo(boxX + boxW - 10, boxY + 58);
    ctx.stroke();

    // Alignment Objectives & Progress Bar
    ctx.fillStyle = "#fde68a";
    ctx.font = "bold 9px Consolas, monospace";
    ctx.fillText(`TUTORIAL OBJECTIVES (${state.completedLocks} / ${state.totalLocks} COMPLETE)`, boxX + 10, boxY + 72);

    receptors.forEach((rec, idx) => {
      const band = SPECTRAL_BANDS[rec.band];
      const isCurrent = reqLock && reqLock.id === rec.id;
      const yPos = boxY + 89 + idx * 17;
      const marker = rec.locked ? "[✓]" : isCurrent ? "[▶]" : "[ ]";
      ctx.fillStyle = rec.locked ? "#4ade80" : isCurrent ? band.color : "#64748b";
      ctx.font = isCurrent ? "bold 10px Consolas, monospace" : "10px Consolas, monospace";
      ctx.fillText(`${marker} Obj ${idx + 1}: Align & Lock ${band.name} [${band.key}]`, boxX + 10, yPos);
    });

    // Mini objective progress bar along bottom of guide
    const progW = boxW - 20;
    const progPct = state.totalLocks > 0 ? state.completedLocks / state.totalLocks : 0;
    ctx.fillStyle = "rgba(30, 41, 59, 0.9)";
    ctx.fillRect(boxX + 10, boxY + boxH - 11, progW, 5);
    ctx.fillStyle = "#4ade80";
    ctx.fillRect(boxX + 10, boxY + boxH - 11, progW * progPct, 5);

    ctx.restore();
  }

  function drawTideCurrents(nowSec) {
    const tide = currentSector.tide;
    if (!tide || !tide.enabled || state.phase !== "PLAYING") return;

    const isEbb = state.tidePhase === "EBB";
    const flash = state.tideTransitionFlash;
    const flowAlpha = Math.min(0.85, 0.34 + flash * 0.42);
    const flowColor = isEbb
      ? `rgba(56, 189, 248, ${flowAlpha.toFixed(2)})`
      : `rgba(251, 146, 60, ${flowAlpha.toFixed(2)})`;
    const chevronColor = isEbb ? "#7dd3fc" : "#fdba74";

    ctx.save();

    // Expanding/contracting tide-shift ripple animation during phase transitions
    if (flash > 0.01) {
      const rippleProgress = 1 - flash;
      const rippleR = isEbb ? 290 - rippleProgress * 220 : 70 + rippleProgress * 220;
      ctx.strokeStyle = isEbb
        ? `rgba(56, 189, 248, ${(flash * 0.72).toFixed(2)})`
        : `rgba(251, 146, 60, ${(flash * 0.72).toFixed(2)})`;
      ctx.lineWidth = 4 * flash;
      ctx.beginPath();
      ctx.arc(CX, CY, rippleR, 0, Math.PI * 2);
      ctx.stroke();
    }

    rings.forEach((ring, idx) => {
      const flowR = ring.radius + (idx % 2 === 0 ? 15 : -15);
      const ringDir = ring.speed >= 0 ? 1 : -1;
      const rot = ring.flowAngle;

      ctx.strokeStyle = flowColor;
      ctx.lineWidth = state.tideReversing || flash > 0.1 ? 2.6 : 1.8;
      ctx.setLineDash([14, 18]);
      ctx.lineDashOffset = -rot * 42;
      ctx.beginPath();
      ctx.arc(CX, CY, flowR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Directional flow arrows anchored to each planetary ring's live direction (reversing on FLOOD)
      const glyphCount = 4 + idx;
      for (let g = 0; g < glyphCount; g++) {
        const a = rot + (g * Math.PI * 2) / glyphCount;
        const gx = CX + Math.cos(a) * flowR;
        const gy = CY + Math.sin(a) * flowR;
        const tangent = a + (ringDir >= 0 ? Math.PI / 2 : -Math.PI / 2);

        ctx.save();
        ctx.translate(gx, gy);
        ctx.rotate(tangent);
        ctx.strokeStyle = flash > 0.2 ? "#ffffff" : chevronColor;
        ctx.fillStyle = chevronColor;
        ctx.lineWidth = 1.8;

        // Arrow shaft + crisp arrowhead pointing along actual planetary travel direction
        ctx.beginPath();
        ctx.moveTo(-7, 0);
        ctx.lineTo(3, 0);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(6, 0);
        ctx.lineTo(-1, -4);
        ctx.lineTo(-1, 4);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    });
    ctx.restore();
  }

  function drawTideTelemetry(nowSec) {
    const tide = currentSector.tide;
    if (!tide || !tide.enabled || state.phase !== "PLAYING") return;

    const boxW = 304;
    const boxH = 122;
    const boxX = WIDTH - boxW - 16;
    const boxY = 14;
    const isEbb = state.tidePhase === "EBB";
    const accent = isEbb ? "#38bdf8" : "#fb923c";
    const flash = state.tideTransitionFlash;
    const pulseWarn = state.tideReversing ? 0.55 + 0.45 * Math.sin(nowSec * 14) : 0;

    ctx.save();
    ctx.fillStyle = flash > 0.15
      ? isEbb
        ? `rgba(8, 30, 52, ${(0.86 + flash * 0.1).toFixed(2)})`
        : `rgba(48, 22, 10, ${(0.86 + flash * 0.1).toFixed(2)})`
      : "rgba(6, 9, 19, 0.86)";
    ctx.strokeStyle = flash > 0.1
      ? accent
      : state.tideReversing
        ? `rgba(251, 191, 36, ${(0.55 + pulseWarn * 0.45).toFixed(2)})`
        : "rgba(217, 119, 6, 0.58)";
    ctx.lineWidth = state.tideReversing || flash > 0.1 ? 2.2 : 1.5;
    ctx.beginPath();
    ctx.roundRect(boxX, boxY, boxW, boxH, 8);
    ctx.fill();
    ctx.stroke();

    // Header: Cycle & Tide Cycle Timer countdown
    ctx.fillStyle = "#fde68a";
    ctx.font = "bold 9px Consolas, monospace";
    ctx.textAlign = "left";
    ctx.fillText(`TIDE CYCLE #${state.tideCycleCount} // ${tide.ebbDuration.toFixed(1)}s INTERVAL`, boxX + 10, boxY + 16);

    ctx.textAlign = "right";
    ctx.fillStyle = state.tideReversing ? "#fbbf24" : "#cbd5e1";
    ctx.fillText(
      state.tideReversing
        ? `⚠ REVERSING IN ${state.tideTimer.toFixed(1)}s`
        : `TIDE REVERSAL: ${state.tideTimer.toFixed(1)}s`,
      boxX + boxW - 10,
      boxY + 16
    );

    // Clear Status Pill (EBB vs FLOOD) + Movement Label
    const badgeW = 86;
    const badgeH = 18;
    ctx.fillStyle = isEbb ? "rgba(56, 189, 248, 0.2)" : "rgba(251, 146, 60, 0.22)";
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(boxX + 10, boxY + 25, badgeW, badgeH, 4);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.fillStyle = accent;
    ctx.font = "bold 10px Consolas, monospace";
    ctx.fillText(isEbb ? "◀ EBB TIDE" : "FLOOD TIDE ▶", boxX + 10 + badgeW / 2, boxY + 38);

    ctx.textAlign = "left";
    ctx.fillStyle = flash > 0.15 ? "#ffffff" : "#f8fafc";
    ctx.font = "bold 10px Consolas, monospace";
    ctx.fillText(
      flash > 0.15
        ? isEbb
          ? "RESTORING CONFIGURED ORBIT"
          : "REVERSING PLANETARY ARMS!"
        : isEbb
          ? "ORBITS: CONFIGURED DIR"
          : "ORBITS: REVERSED DIR",
      boxX + badgeW + 18,
      boxY + 38
    );

    // Tide cycle progress bar with EBB / FLOOD labels
    const barX = boxX + 10;
    const barY = boxY + 54;
    const barW = boxW - 20;
    const barH = 8;
    const pct = state.tideDuration > 0 ? Math.max(0, Math.min(1, 1 - state.tideTimer / state.tideDuration)) : 0;
    ctx.fillStyle = "rgba(30, 41, 59, 0.92)";
    ctx.fillRect(barX, barY, barW, barH);
    ctx.fillStyle = state.tideReversing ? "#facc15" : accent;
    ctx.fillRect(barX, barY, barW * pct, barH);
    ctx.strokeStyle = "rgba(148, 163, 184, 0.35)";
    ctx.lineWidth = 1;
    ctx.strokeRect(barX, barY, barW, barH);

    // Direction arrows + level timer footer
    ctx.fillStyle = "#cbd5e1";
    ctx.font = "10px Consolas, monospace";
    const driftStr = isEbb ? "CURRENT: ↺ EBB DRIFT" : "CURRENT: ↻ FLOOD DRIFT";
    const winStr = state.timeRemaining !== null ? `TIME: ${formatTimer(state.timeRemaining)}` : "";
    ctx.fillText(`${driftStr}  |  ${winStr}`, boxX + 10, boxY + 80);

    ctx.fillStyle = "#94a3b8";
    ctx.font = "9px Consolas, monospace";
    const attText =
      state.maxAttempts !== null
        ? `ATTEMPTS: ${state.attemptsRemaining}/${state.maxAttempts}`
        : `NEXT: ${isEbb ? "FLOOD (REVERSE)" : "EBB (CONFIGURED)"}`;
    const eclText =
      eclipses.length > 0 && state.beamHitTarget && state.beamHitTarget.type === "ECLIPSE"
        ? "  |  ⚠ BEAM ECLIPSED"
        : `  |  FACTOR: ${state.currentTideFactor >= 0 ? "+" : ""}${state.currentTideFactor.toFixed(2)}x`;
    ctx.fillStyle =
      eclipses.length > 0 && state.beamHitTarget && state.beamHitTarget.type === "ECLIPSE"
        ? "#fbbf24"
        : state.attemptsRemaining !== null && state.attemptsRemaining <= 3
          ? "#fb7185"
          : "#94a3b8";
    ctx.fillText(`${attText}${eclText}`, boxX + 10, boxY + 95);

    // Objective progress chips for each Elemental Lock in Level 2
    const chipStartX = boxX + 10;
    const chipY = boxY + 103;
    const chipW = Math.floor((boxW - 20 - (receptors.length - 1) * 6) / Math.max(1, receptors.length));
    receptors.forEach((rec, idx) => {
      const band = SPECTRAL_BANDS[rec.band];
      const cx = chipStartX + idx * (chipW + 6);
      ctx.fillStyle = rec.locked ? "rgba(74, 222, 128, 0.22)" : "rgba(15, 23, 42, 0.85)";
      ctx.strokeStyle = rec.locked ? "#4ade80" : band.color;
      ctx.lineWidth = rec.locked ? 1.4 : 1;
      ctx.beginPath();
      ctx.roundRect(cx, chipY, chipW, 13, 3);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = rec.locked ? "#86efac" : band.core;
      ctx.font = "bold 8px Consolas, monospace";
      ctx.textAlign = "center";
      ctx.fillText(rec.locked ? `✓ ${band.symbol}` : `[${band.key}] ${band.symbol}`, cx + chipW / 2, chipY + 9.5);
    });

    ctx.restore();
  }

  function drawDualNetworkTelemetry(nowSec) {
    if (!state.dualNetworks || state.phase !== "PLAYING") return;

    const cfg = currentSector.dualNetworks;
    const boxW = 310;
    const boxH = 122;
    const boxX = WIDTH - boxW - 16;
    const boxY = currentSector.tide && currentSector.tide.enabled ? 144 : 14;

    const alphaLocks = receptors.filter((r) => r.network === "ALPHA");
    const betaLocks = receptors.filter((r) => r.network === "BETA");
    const alphaDoneCount = alphaLocks.filter((r) => r.locked).length;
    const betaDoneCount = betaLocks.filter((r) => r.locked).length;

    ctx.save();
    ctx.fillStyle = "rgba(6, 9, 19, 0.88)";
    ctx.strokeStyle = state.alphaCompleted ? "rgba(232, 121, 249, 0.72)" : "rgba(56, 189, 248, 0.72)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(boxX, boxY, boxW, boxH, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#fde68a";
    ctx.font = "bold 9px Consolas, monospace";
    ctx.textAlign = "left";
    ctx.fillText(
      state.corePuzzle.enabled
        ? `STAGE ${Math.min(5, state.corePuzzle.currentStage)}/5  //  LVL ${currentSector.id}`
        : `CHANNELS: ${state.completedChannels}/${state.totalChannels}  //  LVL ${currentSector.id}`,
      boxX + 10,
      boxY + 16
    );

    ctx.textAlign = "right";
    ctx.fillStyle = state.timeRemaining !== null && state.timeRemaining <= 15 ? "#fb7185" : "#cbd5e1";
    ctx.fillText(
      state.timeRemaining !== null ? `TIME: ${formatTimer(state.timeRemaining)}` : "",
      boxX + boxW - 10,
      boxY + 16
    );

    const rows = [
      {
        id: "ALPHA",
        label: "ALPHA [A]",
        color: cfg.alpha.color,
        locks: alphaLocks,
        done: alphaDoneCount,
        status: state.alphaCompleted ? "SOLVED ✓" : state.activeNetwork === "ALPHA" ? "ACTIVE" : "PAUSED",
        y: boxY + 26
      },
      {
        id: "BETA",
        label: "BETA  [B]",
        color: cfg.beta.color,
        locks: betaLocks,
        done: betaDoneCount,
        status:
          betaDoneCount === betaLocks.length
            ? "SOLVED ✓"
            : !state.alphaCompleted
              ? "STANDBY"
              : state.activeNetwork === "BETA"
                ? "ACTIVE"
                : "READY",
        y: boxY + 61
      }
    ];

    rows.forEach((row) => {
      const chState = state.channels[row.id];
      const hasErr = chState && chState.errorTimer > 0;
      const hasFlash = chState && chState.flashTimer > 0;
      const isFocused = state.activeNetwork === row.id;
      ctx.fillStyle = hasErr
        ? "rgba(69, 10, 10, 0.9)"
        : hasFlash
          ? "rgba(6, 78, 59, 0.72)"
          : isFocused
            ? "rgba(30, 41, 59, 0.9)"
            : "rgba(15, 23, 42, 0.72)";
      ctx.strokeStyle = hasErr
        ? "#ef4444"
        : hasFlash
          ? "#4ade80"
          : isFocused
            ? row.color
            : "rgba(148, 163, 184, 0.25)";
      ctx.lineWidth = hasErr || hasFlash || isFocused ? 1.8 : 1;
      ctx.beginPath();
      ctx.roundRect(boxX + 10, row.y, boxW - 20, 29, 5);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = "left";
      ctx.fillStyle = row.color;
      ctx.font = "bold 10px Consolas, monospace";
      ctx.fillText(`${row.label} (${row.done}/${row.locks.length})`, boxX + 18, row.y + 12);

      ctx.textAlign = "right";
      ctx.fillStyle = row.status.includes("SOLVED")
        ? "#4ade80"
        : row.status === "ACTIVE"
          ? "#fde047"
          : "#94a3b8";
      ctx.font = "bold 9px Consolas, monospace";
      ctx.fillText(row.status, boxX + boxW - 18, row.y + 12);

      // Pattern chips for this network
      let chipX = boxX + 18;
      row.locks.forEach((rec) => {
        const b = SPECTRAL_BANDS[rec.band];
        ctx.fillStyle = rec.locked ? "#4ade80" : b.core;
        ctx.font = "bold 9px Consolas, monospace";
        ctx.textAlign = "left";
        const tag = rec.locked ? `✓${b.symbol}` : `[${b.key}]${b.symbol}`;
        ctx.fillText(tag, chipX, row.y + 24);
        chipX += 42;
      });
    });

    ctx.textAlign = "left";
    ctx.fillStyle = "#94a3b8";
    ctx.font = "8.5px Consolas, monospace";
    ctx.fillText("ACTIVE: A/D/DRAG  |  BETA: J/L  |  SWITCH: TAB", boxX + 10, boxY + 111);

    ctx.restore();
  }

  function render() {
    ctx.save();
    ctx.clearRect(0, 0, WIDTH, HEIGHT);

    // Camera shake offset
    if (state.screenShake > 0.2) {
      const sx = (Math.random() - 0.5) * state.screenShake;
      const sy = (Math.random() - 0.5) * state.screenShake;
      ctx.translate(sx, sy);
    }

    // Deep space background gradient
    const bgGrad = ctx.createRadialGradient(CX, CY, 30, CX, CY, 620);
    bgGrad.addColorStop(0, "#151d3b");
    bgGrad.addColorStop(0.45, "#0a0f22");
    bgGrad.addColorStop(1, "#040711");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Twinkling starfield
    const nowSec = performance.now() * 0.001;
    backgroundStars.forEach((s) => {
      const alpha = s.alpha * (0.65 + 0.35 * Math.sin(nowSec * s.twinkleSpeed + s.phase));
      ctx.fillStyle = `rgba(226, 232, 240, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    });

    // Orbiting golden celestial dust motes
    celestialDust.forEach((dust) => {
      const dx = CX + Math.cos(dust.angle) * dust.radius;
      const dy = CY + Math.sin(dust.angle) * dust.radius;
      ctx.fillStyle = `rgba(251, 191, 36, ${dust.alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(dx, dy, dust.r, 0, Math.PI * 2);
      ctx.fill();
    });

    // Occasional shooting stars across the observatory sky
    shootingStars.forEach((st) => {
      const alpha = Math.max(0, st.life / st.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha * 0.85;
      ctx.strokeStyle = "#fde68a";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(st.x, st.y);
      ctx.lineTo(st.x - st.vx * 0.08, st.y - st.vy * 0.08);
      ctx.stroke();
      ctx.restore();
    });

    const isBackdropRich = state.phase !== "PLAYING";
    drawObservatoryDome(nowSec, isBackdropRich);
    drawAntiqueBrassMachinery(nowSec, isBackdropRich);
    drawSpectrumGlow(nowSec, isBackdropRich);
    drawCelestialPlanets(nowSec, isBackdropRich);
    drawEpicycleArms(nowSec);
    drawTideCurrents(nowSec);

    // Mechanical Brass Orrery Rings
    rings.forEach((ring, idx) => {
      ctx.save();
      ctx.translate(CX, CY);
      ctx.rotate(ring.rotation);

      // Primary brass track
      ctx.strokeStyle = idx % 2 === 0 ? "rgba(217, 119, 6, 0.34)" : "rgba(251, 191, 36, 0.22)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, ring.radius, 0, Math.PI * 2);
      ctx.stroke();

      // Inner mechanical tick marks
      ctx.strokeStyle = "rgba(251, 191, 36, 0.25)";
      ctx.lineWidth = 1.2;
      for (let t = 0; t < ring.tickCount; t++) {
        const a = (Math.PI * 2 * t) / ring.tickCount;
        const r1 = ring.radius - 5;
        const r2 = ring.radius + 5;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r1, Math.sin(a) * r1);
        ctx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2);
        ctx.stroke();
      }
      ctx.restore();
    });

    // Target Alignment Markers & Tolerance Wedges for each Elemental Lock
    drawTargetAlignmentMarkers(nowSec);

    // Coronal Sweeper Beams
    sweepers.forEach((sw) => {
      const x1 = CX + Math.cos(sw.angle) * (currentSector.starRadius + 4);
      const y1 = CY + Math.sin(sw.angle) * (currentSector.starRadius + 4);
      const x2 = CX + Math.cos(sw.angle) * sw.length;
      const y2 = CY + Math.sin(sw.angle) * sw.length;

      // Outer corona glow
      ctx.strokeStyle = "rgba(251, 146, 60, 0.28)";
      ctx.lineWidth = 14;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      // Core plasma beam
      ctx.strokeStyle = "#fef08a";
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    });

    // Central Spectroscope Assembly & Star Core
    drawCentralSpectroscope(nowSec);

    // Photons
    photons.forEach((ph) => {
      const band = SPECTRAL_BANDS[ph.band];
      ctx.save();
      ctx.fillStyle = band.glow;
      ctx.beginPath();
      ctx.arc(ph.x, ph.y, 13, 0, Math.PI * 2);
      ctx.fill();
      if (!drawSprite("photon", ph.x, ph.y, ph.size, nowSec * 1.4)) {
        ctx.fillStyle = band.color;
        ctx.beginPath();
        ctx.arc(ph.x, ph.y, 7, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    });

    // Prisms
    prisms.forEach((prism) => {
      if (prism.pulseGlow > 0) {
        ctx.fillStyle = `rgba(224, 242, 254, ${prism.pulseGlow})`;
        ctx.beginPath();
        ctx.arc(prism.x, prism.y, 30, 0, Math.PI * 2);
        ctx.fill();
      }
      if (!drawSprite("prism", prism.x, prism.y, prism.size, prism.spin)) {
        ctx.fillStyle = "#7dd3fc";
        ctx.beginPath();
        ctx.arc(prism.x, prism.y, 16, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    // Receptors + Glowing Activation Animations + Warning Feedback
    receptors.forEach((rec) => {
      const band = SPECTRAL_BANDS[rec.band];

      // Glowing lock activation halo & harmonic seal burst animation
      if (rec.activationGlow > 0 || rec.lockBurstTimer > 0 || rec.locked) {
        const pulseAmt = rec.locked ? 0.35 + 0.12 * Math.sin(nowSec * 3.5 + rec.id) : rec.activationGlow * 0.65;
        const glowRadius = rec.lockBurstTimer > 0 ? 48 + (1 - rec.lockBurstTimer) * 26 : 38;
        const glowGrad = ctx.createRadialGradient(rec.x, rec.y, 6, rec.x, rec.y, glowRadius);
        glowGrad.addColorStop(0, rec.locked ? "rgba(253, 224, 71, 0.72)" : band.glow);
        glowGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.save();
        ctx.globalAlpha = Math.min(1, pulseAmt);
        ctx.fillStyle = glowGrad;
        ctx.beginPath();
        ctx.arc(rec.x, rec.y, glowRadius, 0, Math.PI * 2);
        ctx.fill();

        if (rec.lockBurstTimer > 0) {
          ctx.translate(rec.x, rec.y);
          ctx.rotate(nowSec * 3.2);
          ctx.strokeStyle = "#fde047";
          ctx.lineWidth = 2.2;
          ctx.setLineDash([7, 5]);
          ctx.beginPath();
          ctx.arc(0, 0, 34, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Red warning feedback ring on incorrect alignment / wrong element
      if (rec.warningFlash > 0) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, rec.warningFlash * 1.6);
        ctx.strokeStyle = "#ef4444";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(rec.x, rec.y, 31 + Math.sin(nowSec * 28) * 2, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      const spriteKey = rec.locked ? "receptor_locked" : `receptor_${rec.band}`;
      if (!drawSprite(spriteKey, rec.x, rec.y, rec.size, 0)) {
        ctx.fillStyle = rec.locked ? "#4ade80" : band.color;
        ctx.beginPath();
        ctx.arc(rec.x, rec.y, 18, 0, Math.PI * 2);
        ctx.fill();
      }

      // Calibration progress arc around receptor
      if (!rec.locked) {
        const pct = rec.energy / rec.maxEnergy;
        ctx.strokeStyle = "rgba(255,255,255,0.16)";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(rec.x, rec.y, 26, 0, Math.PI * 2);
        ctx.stroke();

        if (pct > 0) {
          ctx.strokeStyle = band.color;
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(rec.x, rec.y, 26, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pct);
          ctx.stroke();
        }

        // Elemental Lock & band key tag near receptor
        ctx.fillStyle = band.core;
        ctx.font = "bold 11px Consolas, monospace";
        ctx.textAlign = "center";
        ctx.fillText(`[${band.key}] ${band.name}`, rec.x, rec.y + 39);
      } else {
        ctx.fillStyle = "#fef08a";
        ctx.font = "bold 10px Consolas, monospace";
        ctx.textAlign = "center";
        ctx.fillText("SEALED", rec.x, rec.y + 38);
      }

      if (rec.hitFlash > 0) {
        ctx.fillStyle = `rgba(255, 255, 255, ${rec.hitFlash * 2.5})`;
        ctx.beginPath();
        ctx.arc(rec.x, rec.y, 22, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    // Asteroids
    asteroids.forEach((ast) => {
      if (!drawSprite("asteroid", ast.x, ast.y, ast.size, ast.spin)) {
        ctx.fillStyle = "#64748b";
        ctx.beginPath();
        ctx.arc(ast.x, ast.y, ast.hitRadius, 0, Math.PI * 2);
        ctx.fill();
      }
      if (ast.hitFlash > 0) {
        ctx.fillStyle = `rgba(255, 255, 255, ${ast.hitFlash * 2.5})`;
        ctx.beginPath();
        ctx.arc(ast.x, ast.y, ast.hitRadius, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    // Interference Drones
    drones.forEach((d) => {
      if (!drawSprite("drone", d.x, d.y, d.size, d.spin)) {
        ctx.fillStyle = "#ec4899";
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.hitRadius, 0, Math.PI * 2);
        ctx.fill();
      }
      if (d.hitFlash > 0) {
        ctx.fillStyle = `rgba(255, 255, 255, ${d.hitFlash * 2.5})`;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.hitRadius, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    // Moving Eclipse Obstacles (shadow discs + solar corona rim + outward shadow cone)
    eclipses.forEach((ec) => {
      const angToStar = Math.atan2(ec.y - CY, ec.x - CX);
      const halfSpan = Math.asin(Math.min(0.85, ec.hitRadius / Math.max(ec.radius, 30)));
      const coneR = 305;

      ctx.save();
      // Subtle dashed orbital track for predictability
      ctx.strokeStyle = "rgba(148, 163, 184, 0.14)";
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 8]);
      ctx.beginPath();
      ctx.arc(CX, CY, ec.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Umbra shadow cone cast outward away from central star
      const gradCone = ctx.createRadialGradient(ec.x, ec.y, ec.hitRadius * 0.6, CX, CY, coneR);
      gradCone.addColorStop(0, "rgba(2, 6, 23, 0.68)");
      gradCone.addColorStop(1, "rgba(2, 6, 23, 0.08)");
      ctx.fillStyle = gradCone;
      ctx.beginPath();
      ctx.moveTo(ec.x + Math.cos(angToStar - Math.PI / 2) * ec.hitRadius, ec.y + Math.sin(angToStar - Math.PI / 2) * ec.hitRadius);
      ctx.arc(CX, CY, coneR, angToStar - halfSpan, angToStar + halfSpan);
      ctx.lineTo(ec.x + Math.cos(angToStar + Math.PI / 2) * ec.hitRadius, ec.y + Math.sin(angToStar + Math.PI / 2) * ec.hitRadius);
      ctx.closePath();
      ctx.fill();

      // Eclipse umbra core + animated solar corona rim
      const coronaPulse = 2 + Math.sin(nowSec * 5.2 + ec.id * 1.4) * 1.6;
      ctx.strokeStyle = ec.blockingFlash > 0 ? "rgba(239, 68, 68, 0.75)" : "rgba(251, 191, 36, 0.35)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(ec.x, ec.y, ec.hitRadius + coronaPulse, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = "#020617";
      ctx.strokeStyle = ec.blockingFlash > 0 ? "#ef4444" : "rgba(251, 191, 36, 0.85)";
      ctx.lineWidth = ec.blockingFlash > 0 ? 3 : 2;
      ctx.beginPath();
      ctx.arc(ec.x, ec.y, ec.hitRadius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = ec.blockingFlash > 0 ? "#fca5a5" : "rgba(253, 230, 138, 0.82)";
      ctx.font = "bold 8px Consolas, monospace";
      ctx.textAlign = "center";
      ctx.fillText(ec.blockingFlash > 0 ? "⚠ BLOCKED" : "ECLIPSE", ec.x, ec.y + 3);
      ctx.restore();
    });

    // Spectral Pulses
    pulses.forEach((p) => {
      const band = SPECTRAL_BANDS[p.band];
      ctx.save();
      ctx.shadowColor = band.color;
      ctx.shadowBlur = p.band === "PRISMATIC" ? 18 : 12;
      ctx.fillStyle = band.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.hitRadius, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = band.core;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.hitRadius * 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // Spectroscope Optical Arm(s), Target-Angle Arc & Probe Collector
    if (state.phase === "PLAYING" || state.phase === "PAUSED") {
      const activeBand = SPECTRAL_BANDS[state.activeBand];
      const activeArm = getActiveArm();

      const drawSingleSpectroscopeArm = (arm, networkId, isPrimaryControlled) => {
        const aligned = arm.alignedReceptor;
        const isBandMatched = aligned && aligned.band === state.activeBand;
        const netColor = networkId === "BETA" ? "#e879f9" : "#38bdf8";

        // 1. Target-Angle Arc toward nearest unlocked Receptor in this network
        if (arm.nearestReceptor && (isPrimaryControlled || state.dualNetworks)) {
          const arcR = networkId === "BETA" ? 64 : 76;
          const startA = arm.angle;
          const endA = arm.angle + arm.nearestDiff;
          ctx.save();
          ctx.globalAlpha = isPrimaryControlled ? 1 : 0.45;
          ctx.strokeStyle = aligned
            ? isBandMatched
              ? "#4ade80"
              : SPECTRAL_BANDS[aligned.band].color
            : state.dualNetworks
              ? netColor
              : "rgba(251, 191, 36, 0.55)";
          ctx.lineWidth = aligned ? 3.5 : 2;
          ctx.beginPath();
          ctx.arc(CX, CY, arcR, startA, endA, arm.nearestDiff < 0);
          ctx.stroke();

          if (isPrimaryControlled) {
            const degStr = `${Math.round(radToDeg(arm.angle))}°`;
            const errDeg = Math.abs((arm.nearestDiff * 180) / Math.PI).toFixed(1);
            const tolDeg = arm.nearestReceptor.toleranceDeg.toFixed(1);
            const dirHint =
              currentSector.isTutorial && !aligned
                ? arm.nearestDiff >= 0
                  ? " ↻ D"
                  : " ↺ A"
                : "";
            const netPrefix = state.dualNetworks ? `[${networkId === "BETA" ? "B" : "A"}] ` : "";
            ctx.fillStyle = aligned ? "#86efac" : "#fde68a";
            ctx.font = "bold 11px Consolas, monospace";
            ctx.textAlign = "center";
            ctx.fillText(
              aligned
                ? `${netPrefix}${degStr} IN TOL (±${tolDeg}°)`
                : `${netPrefix}${degStr} (Δ${errDeg}° / ±${tolDeg}°)${dirHint}`,
              CX,
              CY - currentSector.starRadius - 26
            );
          }
          ctx.restore();
        }

        // 2. Twin Antique Brass Spectroscope Rails
        ctx.save();
        ctx.globalAlpha = isPrimaryControlled ? 1 : 0.62;
        ctx.translate(CX, CY);
        ctx.rotate(arm.angle);

        const railStart = currentSector.starRadius + 14;
        const railEnd = arm.armLength;

        ctx.strokeStyle = state.dualNetworks ? netColor : "rgba(217, 119, 6, 0.52)";
        ctx.lineWidth = isPrimaryControlled ? 2.2 : 1.6;
        ctx.beginPath();
        ctx.moveTo(railStart, -5);
        ctx.lineTo(railEnd, -3);
        ctx.moveTo(railStart, 5);
        ctx.lineTo(railEnd, 3);
        ctx.stroke();

        // Optical calibration beam clipped cleanly at sprite collision point (or arm tip)
        const beamEnd = isPrimaryControlled && state.beamHitTarget ? state.beamHitTarget.dist : railEnd;
        ctx.strokeStyle =
          isPrimaryControlled && state.lockWarningTimer > 0
            ? "#ef4444"
            : isBandMatched
              ? "#4ade80"
              : aligned
                ? SPECTRAL_BANDS[aligned.band].color
                : state.dualNetworks
                  ? netColor
                  : activeBand.glow;
        ctx.lineWidth = arm.confirmFlash > 0 ? 7 : isBandMatched ? 3.2 : 1.8;
        if (!isBandMatched && arm.confirmFlash <= 0) {
          ctx.setLineDash([6, 6]);
        }
        ctx.beginPath();
        ctx.moveTo(railStart, 0);
        ctx.lineTo(beamEnd, 0);
        ctx.stroke();
        ctx.setLineDash([]);

        if (isPrimaryControlled && state.beamHitTarget) {
          const isEclHit = state.beamHitTarget.type === "ECLIPSE";
          ctx.fillStyle = isEclHit ? "#ef4444" : isBandMatched ? "#4ade80" : activeBand.core;
          ctx.beginPath();
          ctx.arc(beamEnd, 0, isEclHit ? 6 : 4.5, 0, Math.PI * 2);
          ctx.fill();
          if (isEclHit) {
            ctx.fillStyle = "#fca5a5";
            ctx.font = "bold 9px Consolas, monospace";
            ctx.textAlign = "center";
            ctx.fillText("BLOCKED PATH", beamEnd, -11);
          }
        }

        if (state.dualNetworks) {
          ctx.fillStyle = netColor;
          ctx.font = "bold 9px Consolas, monospace";
          ctx.textAlign = "center";
          ctx.fillText(networkId === "BETA" ? "[B]" : "[A]", railEnd - 14, -10);
        }

        // Vernier tick marks along brass arm
        ctx.strokeStyle = "rgba(253, 230, 138, 0.35)";
        ctx.lineWidth = 1;
        for (let r = railStart + 20; r < railEnd; r += 26) {
          ctx.beginPath();
          ctx.moveTo(r, -4);
          ctx.lineTo(r, 4);
          ctx.stroke();
        }
        ctx.restore();
      };

      if (state.dualNetworks) {
        drawSingleSpectroscopeArm(spectroscope, "ALPHA", state.activeNetwork === "ALPHA");
        drawSingleSpectroscopeArm(spectroscopeBeta, "BETA", state.activeNetwork === "BETA");
      } else {
        drawSingleSpectroscopeArm(spectroscope, "ALPHA", true);
      }

      const aligned = activeArm.alignedReceptor;
      const isBandMatched = aligned && aligned.band === state.activeBand;

      // 3. Target-Angle Lock Brackets around aligned Receptor (+ Safe/Blocked path indicator)
      if (aligned) {
        const isEclBlocked = Boolean(state.beamHitTarget && state.beamHitTarget.type === "ECLIPSE");
        const lockColor = isEclBlocked
          ? "#fbbf24"
          : isBandMatched
          ? "#4ade80"
          : SPECTRAL_BANDS[aligned.band].color;
        ctx.save();
        ctx.strokeStyle = lockColor;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(aligned.x, aligned.y, 32 + Math.sin(nowSec * 10) * 2.5, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = lockColor;
        ctx.font = "bold 11px Consolas, monospace";
        ctx.textAlign = "center";
        const prompt = isEclBlocked
          ? "BLOCKED BY ECLIPSE — WAIT"
          : isBandMatched
          ? eclipses.length > 0
            ? "SAFE PATH — PRESS ENTER"
            : "ALIGNED — PRESS ENTER"
          : `ALIGNED — PRESS [${SPECTRAL_BANDS[aligned.band].key}]`;
        ctx.fillText(prompt, aligned.x, aligned.y - 38);
        ctx.restore();
      }

      // Afterimage trail
      probe.trail.forEach((tr, idx) => {
        const fade = (1 - idx / probe.trail.length) * (state.dashActive > 0 ? 0.5 : 0.16);
        ctx.save();
        ctx.globalAlpha = fade;
        ctx.fillStyle = activeBand.color;
        ctx.beginPath();
        ctx.arc(tr.x, tr.y, 12 - idx * 0.9, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      // Probe Sprite (blinks during invuln)
      const blinkSkip = state.invulnTimer > 0 && Math.floor(nowSec * 18) % 2 === 0 && state.dashActive <= 0;
      if (!blinkSkip) {
        // Active spectral aura around probe
        ctx.strokeStyle = activeBand.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(probe.x, probe.y, 24, 0, Math.PI * 2);
        ctx.stroke();

        if (!drawSprite("probe", probe.x, probe.y, probe.size, probe.angle)) {
          ctx.save();
          ctx.translate(probe.x, probe.y);
          ctx.rotate(probe.angle);
          ctx.fillStyle = "#e2e8f0";
          ctx.beginPath();
          ctx.moveTo(20, 0);
          ctx.lineTo(-14, -12);
          ctx.lineTo(-14, 12);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      }

      if (probe.hitFlash > 0) {
        ctx.fillStyle = `rgba(244, 63, 94, ${probe.hitFlash * 1.8})`;
        ctx.beginPath();
        ctx.arc(probe.x, probe.y, 24, 0, Math.PI * 2);
        ctx.fill();
      }

      // Custom reticle ring at cursor
      ctx.strokeStyle = input.dragging ? "#fde047" : activeBand.color;
      ctx.lineWidth = input.dragging ? 2.2 : 1.6;
      ctx.beginPath();
      ctx.arc(input.mouseX, input.mouseY, input.dragging ? 12 : 10, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(input.mouseX, input.mouseY, 2.2, 0, Math.PI * 2);
      ctx.fillStyle = activeBand.core;
      ctx.fill();
    }

    // Shockwaves & Particles
    shockwaves.forEach((sw) => {
      const alpha = Math.max(0, sw.life / sw.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = sw.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    });

    particles.forEach((pt) => {
      const alpha = Math.max(0, pt.life / pt.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // Floating Telemetry Popups
    floatingTexts.forEach((ft) => {
      const alpha = Math.max(0, ft.life / ft.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = ft.color;
      ctx.font = "bold 12px Consolas, monospace";
      ctx.textAlign = "center";
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    });

    // In-canvas engraved Spectrum Display + Training Room Tutorial Guide + Tide / Dual Network Telemetry
    drawSpectrumDisplay();
    drawTutorialGuide(nowSec);
    drawTideTelemetry(nowSec);
    drawDualNetworkTelemetry(nowSec);

    // Smooth Brass Iris Level Transition Effect
    if (state.levelTransitionTimer > 0 && state.phase === "PLAYING") {
      const tAlpha = Math.min(1, state.levelTransitionTimer / 0.75);
      const irisR = 60 + (1 - tAlpha) * 580;
      ctx.save();
      ctx.strokeStyle = `rgba(251, 191, 36, ${(tAlpha * 0.72).toFixed(2)})`;
      ctx.lineWidth = 4 * tAlpha;
      ctx.beginPath();
      ctx.arc(CX, CY, irisR, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = `rgba(254, 240, 138, ${tAlpha.toFixed(2)})`;
      ctx.font = "bold 13px Georgia, serif";
      ctx.textAlign = "center";
      ctx.fillText(`LEVEL ${currentSector.id} — ${currentSector.name}`, CX, HEIGHT - 28);
      ctx.restore();
    }

    ctx.restore();

    renderSpectrograph();
  }

  function renderSpectrograph() {
    const w = spectroCanvas.width;
    const h = spectroCanvas.height;
    spectroCtx.clearRect(0, 0, w, h);

    // Subtle grid line
    spectroCtx.strokeStyle = "rgba(148, 163, 184, 0.16)";
    spectroCtx.lineWidth = 1;
    spectroCtx.beginPath();
    spectroCtx.moveTo(0, h / 2);
    spectroCtx.lineTo(w, h / 2);
    spectroCtx.stroke();

    const band = SPECTRAL_BANDS[state.activeBand];
    spectroCtx.strokeStyle = band.color;
    spectroCtx.lineWidth = 2;
    spectroCtx.beginPath();
    const amplitude = state.phase === "PLAYING" ? 11 : 4;
    for (let x = 0; x <= w; x += 2) {
      const norm = x / w;
      const env = Math.sin(norm * Math.PI);
      const y = h / 2 + Math.sin(norm * Math.PI * 2 * band.waveCycles - state.wavePhase) * amplitude * env;
      if (x === 0) spectroCtx.moveTo(x, y);
      else spectroCtx.lineTo(x, y);
    }
    spectroCtx.stroke();
  }

  // =========================================================================
  // 10. ANIMATION LOOP & EVENT WIRING
  // =========================================================================
  let lastTime = performance.now();

  function loop(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  function updateMouseCoords(evt) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = WIDTH / rect.width;
    const scaleY = HEIGHT / rect.height;
    input.mouseX = (evt.clientX - rect.left) * scaleX;
    input.mouseY = (evt.clientY - rect.top) * scaleY;
  }

  function handlePointerMove(evt) {
    updateMouseCoords(evt);
    if (input.dragging && state.phase === "PLAYING") {
      if (Math.hypot(input.mouseX - input.dragStartX, input.mouseY - input.dragStartY) > 5) {
        input.dragMoved = true;
      }
      const curAngle = Math.atan2(input.mouseY - CY, input.mouseX - CX);
      const delta = shortestAngleDiff(input.lastDragAngle, curAngle);
      getActiveArm().targetAngle += delta;
      input.lastDragAngle = curAngle;
    }
  }

  window.addEventListener("mousemove", handlePointerMove);
  canvas.addEventListener("mousedown", (evt) => {
    updateMouseCoords(evt);
    if (document.activeElement instanceof HTMLButtonElement) {
      document.activeElement.blur();
    }
    if (evt.button === 0) {
      input.mouseDown = true;
      if (state.phase === "PLAYING") {
        input.dragging = true;
        input.dragMoved = false;
        input.dragStartX = input.mouseX;
        input.dragStartY = input.mouseY;
        input.lastDragAngle = Math.atan2(input.mouseY - CY, input.mouseX - CX);
      }
    } else if (evt.button === 2 && state.phase === "PLAYING") {
      cycleBand(1);
    }
  });
  window.addEventListener("mouseup", (evt) => {
    if (evt.button === 0) {
      if (input.dragging && !input.dragMoved && state.phase === "PLAYING") {
        firePulse();
      }
      input.mouseDown = false;
      input.dragging = false;
    }
  });
  window.addEventListener("blur", () => {
    input.keys.clear();
    input.mouseDown = false;
    input.dragging = false;
  });
  canvas.addEventListener("contextmenu", (evt) => evt.preventDefault());
  canvas.addEventListener(
    "wheel",
    (evt) => {
      if (state.phase === "PLAYING") {
        evt.preventDefault();
        cycleBand(evt.deltaY > 0 ? 1 : -1);
      }
    },
    { passive: false }
  );

  window.addEventListener("keydown", (evt) => {
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space", "Tab"].includes(evt.code)) {
      evt.preventDefault();
    }
    if (evt.code === "Enter" && state.phase === "PLAYING") {
      evt.preventDefault();
    }
    input.keys.add(evt.code);

    if (evt.repeat) return;

    if (evt.code === "Digit1") setActiveBand("HYDROGEN");
    else if (evt.code === "Digit2") setActiveBand("HELIUM");
    else if (evt.code === "Digit3") setActiveBand("OXYGEN");
    else if (evt.code === "Digit4") setActiveBand("CARBON");
    else if (evt.code === "KeyQ") cycleBand(-1);
    else if (evt.code === "KeyE") cycleBand(1);
    else if (evt.code === "Tab" && state.dualNetworks && state.phase === "PLAYING") switchActiveNetwork();
    else if (
      (evt.code === "Enter" || evt.code === "Space") &&
      state.phase === "TUTORIAL_PREVIEW" &&
      state.tutorialPreviewTimer <= state.tutorialPreviewDuration - 0.45
    ) {
      state.phase = "SECTOR_CLEAR";
      showOverlay("SECTOR_CLEAR");
    } else if (evt.code === "Enter" && state.phase === "PLAYING") confirmAlignment();
    else if (evt.code === "Space" && (state.phase === "PLAYING" || state.phase === "PAUSED")) togglePause();
    else if (evt.code === "KeyR" && (state.phase === "PLAYING" || state.phase === "PAUSED" || state.phase === "GAME_OVER")) {
      retryCurrentSector();
    } else if (evt.code === "ShiftLeft" || evt.code === "ShiftRight") triggerDash();
    else if (
      evt.code === "Escape" &&
      (state.phase === "HOW_TO_PLAY" || state.phase === "LEVEL_SELECT" || state.phase === "EXIT")
    ) {
      openMenuView("TITLE");
    } else if (evt.code === "KeyP" || evt.code === "Escape") togglePause();
    else if (evt.code === "KeyH" && state.phase === "PLAYING") showHint();
    else if (evt.code === "KeyM") toggleMute();
  });

  window.addEventListener("keyup", (evt) => {
    input.keys.delete(evt.code);
  });

  // Prevent focused HTML buttons from absorbing Space/Enter gameplay keys + play button click SFX
  document.addEventListener("click", (evt) => {
    const btn = evt.target && evt.target.closest ? evt.target.closest("button") : null;
    if (btn) {
      btn.blur();
      if (btn.id !== "btnAudio" && btn.id !== "btnMenuSound") {
        SoundFX.buttonClick();
      }
    }
  });

  bandButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      setActiveBand(btn.dataset.band);
    });
  });

  function syncSoundButtons() {
    audioIcon.textContent = SoundFX.muted ? "SFX: OFF" : "SFX: ON";
    btnMenuSound.textContent = SoundFX.muted ? "SOUND: OFF" : "SOUND: ON";
  }

  function toggleMute() {
    SoundFX.setMuted(!SoundFX.muted);
    syncSoundButtons();
    if (!SoundFX.muted) {
      SoundFX.switchBand(state.activeBand);
    }
    setStatusFeed(SoundFX.muted ? "AUDIO MUTED" : "AUDIO ONLINE");
  }

  btnAudio.addEventListener("click", toggleMute);
  btnMenuSound.addEventListener("click", toggleMute);
  btnPause.addEventListener("click", togglePause);
  btnRestart.addEventListener("click", () => {
    if (state.phase === "PLAYING" || state.phase === "PAUSED" || state.phase === "GAME_OVER" || state.phase === "SECTOR_CLEAR") {
      retryCurrentSector();
    }
  });
  btnHint.addEventListener("click", showHint);

  btnStartGame.addEventListener("click", () => {
    startSector(0);
  });

  btnHowToPlay.addEventListener("click", () => {
    openMenuView("HOW_TO_PLAY");
  });

  btnLevelSelect.addEventListener("click", () => {
    openMenuView("LEVEL_SELECT");
  });

  btnHowToBack.addEventListener("click", () => {
    openMenuView("TITLE");
  });

  btnHowToStart.addEventListener("click", () => {
    startSector(0);
  });

  btnLevelBack.addEventListener("click", () => {
    openMenuView("TITLE");
  });

  btnExitGame.addEventListener("click", () => {
    openMenuView("EXIT");
    setStatusFeed("INSTRUMENT STANDBY — SHUTTERED");
  });

  btnExitBack.addEventListener("click", () => {
    openMenuView("TITLE");
    setStatusFeed("MAIN MENU — OBSERVATORY STANDBY");
  });

  btnExitResume.addEventListener("click", () => {
    startSector(0);
  });

  btnReturnMenu.addEventListener("click", () => {
    returnToMainMenu();
  });

  btnPrimary.addEventListener("click", () => {
    if (!assetsReady) return;
    if (state.phase === "TITLE" || state.phase === "VICTORY") {
      startNewCampaign();
    } else if (state.phase === "PAUSED") {
      togglePause();
    } else if (state.phase === "SECTOR_CLEAR") {
      loadSector(state.sectorIndex + 1);
      state.phase = "PLAYING";
      hideOverlay();
    } else if (state.phase === "GAME_OVER") {
      retryCurrentSector();
    }
  });

  btnSecondary.addEventListener("click", () => {
    if (state.phase === "SECTOR_CLEAR" || state.phase === "PAUSED") {
      retryCurrentSector();
    } else {
      startNewCampaign();
    }
  });

  function fitStageCanvas() {
    if (!stageFrame || !canvasWrapper) return;
    const availW = Math.max(320, stageFrame.clientWidth - 4);
    const availH = Math.max(200, stageFrame.clientHeight - 4);
    const targetRatio = WIDTH / HEIGHT;

    let boxW = availW;
    let boxH = boxW / targetRatio;
    if (boxH > availH) {
      boxH = availH;
      boxW = boxH * targetRatio;
    }

    canvasWrapper.style.width = `${Math.floor(boxW)}px`;
    canvasWrapper.style.height = `${Math.floor(boxH)}px`;
  }

  window.addEventListener("resize", fitStageCanvas);
  if (typeof ResizeObserver !== "undefined" && stageFrame) {
    new ResizeObserver(fitStageCanvas).observe(stageFrame);
  }

  // Read-only telemetry accessor for automated verification
  window.getOrreryTelemetry = () => ({
    sectorId: currentSector.id,
    phase: state.phase,
    tidePhase: state.tidePhase,
    tideTimer: Number(state.tideTimer.toFixed(2)),
    tideCycleCount: state.tideCycleCount,
    currentTideFactor: Number(state.currentTideFactor.toFixed(3)),
    dualNetworks: state.dualNetworks,
    activeNetwork: state.activeNetwork,
    alphaCompleted: state.alphaCompleted,
    completedChannels: state.completedChannels,
    totalChannels: state.totalChannels,
    corePuzzle: {
      enabled: state.corePuzzle.enabled,
      currentStage: state.corePuzzle.currentStage,
      totalStages: state.corePuzzle.totalStages,
      stages: Object.assign({}, state.corePuzzle.stages)
    },
    channels: {
      ALPHA: {
        completed: state.channels.ALPHA.completed,
        validated: state.channels.ALPHA.validated,
        completedLocks: state.channels.ALPHA.completedLocks,
        totalLocks: state.channels.ALPHA.totalLocks
      },
      BETA: {
        completed: state.channels.BETA.completed,
        validated: state.channels.BETA.validated,
        completedLocks: state.channels.BETA.completedLocks,
        totalLocks: state.channels.BETA.totalLocks
      }
    },
    spectroscopeAngle: Number(spectroscope.angle.toFixed(4)),
    betaAngle: Number(spectroscopeBeta.angle.toFixed(4)),
    maxAttempts: state.maxAttempts,
    attemptsRemaining: state.attemptsRemaining,
    beamBlockedByEclipse: Boolean(state.beamHitTarget && state.beamHitTarget.type === "ECLIPSE"),
    eclipses: eclipses.map((e) => ({
      angle: Number(e.angle.toFixed(4)),
      radius: e.radius,
      hitRadius: e.hitRadius
    })),
    ringSpeeds: rings.map((r) => Number(r.speed.toFixed(3))),
    ringBaseSpeeds: rings.map((r) => Number(r.baseSpeed.toFixed(3))),
    receptorAngles: receptors.map((r) => Number(r.angle.toFixed(4))),
    receptors: receptors.map((r) => ({
      band: r.band,
      network: r.network,
      stage: r.stage,
      requireFloodTide: r.requireFloodTide,
      angle: Number(r.angle.toFixed(4)),
      locked: r.locked
    }))
  });

  // Boot Sequence
  initBackgroundStars();
  syncSoundButtons();
  fitStageCanvas();
  loadSector(0);
  showOverlay("TITLE");
  btnStartGame.disabled = true;
  btnStartGame.textContent = "LOADING OPTICS...";

  loadAllSprites().then(() => {
    btnStartGame.disabled = false;
    btnStartGame.textContent = "START GAME";
    setStatusFeed("OPTICS CALIBRATED — OBSERVATORY READY");
  });

  requestAnimationFrame(loop);
})();
