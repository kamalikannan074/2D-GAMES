/**
 * G1287: ORRERY SPECTROSCOPE
 * Absorption spectrum definitions for Hydrogen, Helium, Oxygen, and Carbon
 * plus 5 hand-crafted orbital sectors with defined target alignments.
 */
(function (global) {
  "use strict";

  const BAND_ORDER = ["HYDROGEN", "HELIUM", "OXYGEN", "CARBON"];

  const SPECTRAL_BANDS = {
    HYDROGEN: {
      id: "HYDROGEN",
      key: "1",
      name: "HYDROGEN",
      symbol: "H",
      line: "H-α",
      wavelengthNm: 656,
      color: "#ef4444", // Red
      glow: "rgba(239, 68, 68, 0.58)",
      core: "#fee2e2",
      spectrumPos: 0.88,
      freqHz: 261.63,
      waveCycles: 2.2
    },
    HELIUM: {
      id: "HELIUM",
      key: "2",
      name: "HELIUM",
      symbol: "He",
      line: "He-D3",
      wavelengthNm: 588,
      color: "#facc15", // Yellow
      glow: "rgba(250, 204, 21, 0.58)",
      core: "#fef9c3",
      spectrumPos: 0.66,
      freqHz: 329.63,
      waveCycles: 3.1
    },
    OXYGEN: {
      id: "OXYGEN",
      key: "3",
      name: "OXYGEN",
      symbol: "O",
      line: "O-II",
      wavelengthNm: 465,
      color: "#3b82f6", // Blue
      glow: "rgba(59, 130, 246, 0.58)",
      core: "#dbeafe",
      spectrumPos: 0.2,
      freqHz: 392.0,
      waveCycles: 4.6
    },
    CARBON: {
      id: "CARBON",
      key: "4",
      name: "CARBON",
      symbol: "C",
      line: "C-II",
      wavelengthNm: 515,
      color: "#22c55e", // Green
      glow: "rgba(34, 197, 94, 0.58)",
      core: "#dcfce7",
      spectrumPos: 0.42,
      freqHz: 523.25,
      waveCycles: 3.8
    },
    PRISMATIC: {
      id: "PRISMATIC",
      key: "*",
      name: "REFRACTED",
      symbol: "★",
      line: "FULL",
      wavelengthNm: 550,
      color: "#ffffff",
      glow: "rgba(255, 255, 255, 0.78)",
      core: "#fef08a",
      spectrumPos: 0.5,
      freqHz: 659.25,
      waveCycles: 6.5
    }
  };

  const SECTORS = [
    {
      id: 1,
      roman: "I",
      name: "SPECTROSCOPE TRAINING ROOM",
      difficulty: "Easy",
      isTutorial: true,
      kicker: "LEVEL 1 / 5 — EASY // STATIONARY TRAINING ROOM",
      briefing:
        "Welcome to the Spectroscope Training Room. All planetary arms are stationary. Rotate the arm with Mouse Drag or [A]/[D] (◄/►) onto each target marker, select the matching elemental absorption line [1–3], and press [Enter] to seal all 3 Elemental Locks.",
      starRadius: 38,
      rings: [
        { radius: 132, speed: 0, tickCount: 24 },
        { radius: 220, speed: 0, tickCount: 36 }
      ],
      receptors: [
        { ringIndex: 0, angle: -Math.PI / 6, targetAngle: -Math.PI / 6, toleranceDeg: 6.5, band: "HYDROGEN", maxEnergy: 3 },
        { ringIndex: 1, angle: Math.PI * 0.25, targetAngle: Math.PI * 0.25, toleranceDeg: 6.5, band: "HELIUM", maxEnergy: 3 },
        { ringIndex: 1, angle: Math.PI * 0.85, targetAngle: Math.PI * 0.85, toleranceDeg: 6.5, band: "OXYGEN", maxEnergy: 3 }
      ],
      prisms: [],
      asteroids: [],
      sweepers: { count: 0, speed: 0, length: 0 },
      drones: { count: 0, speed: 0 },
      photonInterval: 3.0,
      maxPhotons: 5
    },
    {
      id: 2,
      roman: "II",
      name: "RETROGRADE SPECTROSCOPE CHALLENGE",
      difficulty: "Medium",
      isTutorial: false,
      timeLimit: 75,
      tide: {
        enabled: true,
        ebbDuration: 5.5,
        floodDuration: 5.5,
        warningWindow: 1.5,
        driftTorque: 0.36,
        ringMultiplierEbb: 1.0,
        ringMultiplierFlood: -1.0
      },
      kicker: "LEVEL 2 / 5 — MEDIUM // RETROGRADE ARMS & EBB/FLOOD TIDES",
      briefing:
        "Planetary arms follow their configured orbital direction during EBB TIDE and reverse direction during FLOOD TIDE every 5.5s. Counter the tide current and seal all 4 Elemental Locks before time expires!",
      starRadius: 40,
      rings: [
        { radius: 118, speed: -0.32, tickCount: 24 },
        { radius: 188, speed: -0.24, tickCount: 32 },
        { radius: 256, speed: 0.2, tickCount: 44 }
      ],
      receptors: [
        { ringIndex: 0, angle: 1.0, targetAngle: 1.0, toleranceDeg: 4.8, band: "HELIUM", maxEnergy: 3, epicycleRadius: 12, epicycleSpeed: -1.15 },
        { ringIndex: 1, angle: 3.1, targetAngle: 3.1, toleranceDeg: 4.8, band: "HYDROGEN", maxEnergy: 3, epicycleRadius: 14, epicycleSpeed: -0.95 },
        { ringIndex: 2, angle: 5.0, targetAngle: 5.0, toleranceDeg: 4.8, band: "OXYGEN", maxEnergy: 3, epicycleRadius: 15, epicycleSpeed: 0.9 },
        { ringIndex: 2, angle: 1.9, targetAngle: 1.9, toleranceDeg: 4.8, band: "CARBON", maxEnergy: 3, epicycleRadius: 15, epicycleSpeed: -1.05 }
      ],
      prisms: [],
      asteroids: [
        { ringIndex: 1, angle: 0.4, speedOffset: 0.05, size: 34, hp: 2 },
        { ringIndex: 2, angle: 3.5, speedOffset: -0.04, size: 36, hp: 2 }
      ],
      sweepers: { count: 0, speed: 0, length: 0 },
      drones: { count: 0, speed: 0 },
      photonInterval: 2.2,
      maxPhotons: 7
    },
    {
      id: 3,
      roman: "III",
      name: "DUAL SPECTRUM CHAMBER",
      difficulty: "Medium to Hard",
      isTutorial: false,
      timeLimit: 90,
      dualNetworks: {
        enabled: true,
        alpha: { id: "ALPHA", label: "NETWORK ALPHA", color: "#38bdf8", patternDesc: "H · O · C" },
        beta: { id: "BETA", label: "NETWORK BETA", color: "#e879f9", patternDesc: "He · C" }
      },
      kicker: "LEVEL 3 / 5 — MEDIUM TO HARD // DUAL SPECTRUM NETWORKS",
      briefing:
        "Two independent spectroscope networks operate in sequence. Solve Network ALPHA (Cyan: H, O, C) first, then Network BETA (Violet: He, C). Use [A/D] or Drag on the active arm, [J/L] to pre-aim Beta, and [Tab] to switch focus.",
      starRadius: 42,
      rings: [
        { radius: 118, speed: -0.24, tickCount: 24 },
        { radius: 192, speed: 0.19, tickCount: 36 },
        { radius: 262, speed: -0.15, tickCount: 48 }
      ],
      receptors: [
        { ringIndex: 0, angle: 0.2, targetAngle: 0.2, toleranceDeg: 4.4, band: "HYDROGEN", maxEnergy: 3, network: "ALPHA", epicycleRadius: 10, epicycleSpeed: -0.9 },
        { ringIndex: 1, angle: 2.2, targetAngle: 2.2, toleranceDeg: 4.4, band: "OXYGEN", maxEnergy: 3, network: "ALPHA", epicycleRadius: 12, epicycleSpeed: 0.85 },
        { ringIndex: 2, angle: 4.2, targetAngle: 4.2, toleranceDeg: 4.4, band: "CARBON", maxEnergy: 3, network: "ALPHA", epicycleRadius: 12, epicycleSpeed: -0.8 },
        { ringIndex: 1, angle: 5.2, targetAngle: 5.2, toleranceDeg: 4.2, band: "HELIUM", maxEnergy: 3, network: "BETA", epicycleRadius: 13, epicycleSpeed: 1.05 },
        { ringIndex: 2, angle: 1.3, targetAngle: 1.3, toleranceDeg: 4.2, band: "CARBON", maxEnergy: 3, network: "BETA", epicycleRadius: 13, epicycleSpeed: -1.0 }
      ],
      prisms: [
        { ringIndex: 0, angle: 3.14, speedOffset: 0.0 },
        { ringIndex: 1, angle: 0.8, speedOffset: 0.04 }
      ],
      asteroids: [
        { ringIndex: 1, angle: 3.2, speedOffset: -0.05, size: 34, hp: 2 },
        { ringIndex: 2, angle: 4.8, speedOffset: 0.04, size: 34, hp: 2 }
      ],
      sweepers: { count: 0, speed: 0, length: 0 },
      drones: { count: 0, speed: 0 },
      photonInterval: 2.1,
      maxPhotons: 7
    },
    {
      id: 4,
      roman: "IV",
      name: "ECLIPSE AND TIDAL LABYRINTH",
      difficulty: "Hard",
      isTutorial: false,
      timeLimit: 95,
      maxAttempts: 10,
      tide: {
        enabled: true,
        ebbDuration: 6.0,
        floodDuration: 6.0,
        warningWindow: 1.5,
        driftTorque: 0.34,
        ringMultiplierEbb: 1.0,
        ringMultiplierFlood: -1.0
      },
      eclipses: [
        { radius: 82, angle: 0.4, speed: 0.42, hitRadius: 20 },
        { radius: 148, angle: 2.5, speed: -0.34, hitRadius: 22 },
        { radius: 222, angle: 4.6, speed: 0.28, hitRadius: 24 }
      ],
      kicker: "LEVEL 4 / 5 — HARD // ECLIPSE OCCLUSION & TIDAL LABYRINTH",
      briefing:
        "Three planetary arms shift between EBB and FLOOD tides while moving Eclipse Moons temporarily block light beam paths. Time each alignment carefully—you have 10 adjustment attempts and 95 seconds!",
      starRadius: 44,
      rings: [
        { radius: 112, speed: -0.26, tickCount: 28 },
        { radius: 184, speed: 0.21, tickCount: 36 },
        { radius: 258, speed: -0.16, tickCount: 48 }
      ],
      receptors: [
        { ringIndex: 0, angle: 0.8, targetAngle: 0.8, toleranceDeg: 4.1, band: "OXYGEN", maxEnergy: 3, epicycleRadius: 10, epicycleSpeed: -0.95 },
        { ringIndex: 1, angle: 1.9, targetAngle: 1.9, toleranceDeg: 4.1, band: "HYDROGEN", maxEnergy: 3, epicycleRadius: 12, epicycleSpeed: 0.9 },
        { ringIndex: 1, angle: 4.9, targetAngle: 4.9, toleranceDeg: 4.1, band: "CARBON", maxEnergy: 3, epicycleRadius: 12, epicycleSpeed: -0.85 },
        { ringIndex: 2, angle: 0.2, targetAngle: 0.2, toleranceDeg: 4.1, band: "HELIUM", maxEnergy: 3, epicycleRadius: 13, epicycleSpeed: 0.8 },
        { ringIndex: 2, angle: 3.3, targetAngle: 3.3, toleranceDeg: 4.1, band: "OXYGEN", maxEnergy: 3, epicycleRadius: 13, epicycleSpeed: -0.9 }
      ],
      prisms: [],
      asteroids: [],
      sweepers: { count: 0, speed: 0, length: 0 },
      drones: { count: 0, speed: 0 },
      photonInterval: 1.9,
      maxPhotons: 8
    },
    {
      id: 5,
      roman: "V",
      name: "CELESTIAL CORE RESTORATION",
      difficulty: "Very Hard",
      isTutorial: false,
      timeLimit: 135,
      maxAttempts: 18,
      celestialCore: {
        enabled: true,
        stages: 5
      },
      tide: {
        enabled: true,
        ebbDuration: 5.5,
        floodDuration: 5.5,
        warningWindow: 1.5,
        driftTorque: 0.4,
        ringMultiplierEbb: 1.0,
        ringMultiplierFlood: -1.0
      },
      dualNetworks: {
        enabled: true,
        alpha: { id: "ALPHA", label: "NETWORK ALPHA", color: "#38bdf8", patternDesc: "H · He · H" },
        beta: { id: "BETA", label: "NETWORK BETA", color: "#e879f9", patternDesc: "O · C · O" }
      },
      eclipses: [
        { radius: 92, angle: 0.7, speed: 0.44, hitRadius: 19 },
        { radius: 152, angle: 2.9, speed: -0.36, hitRadius: 21 },
        { radius: 214, angle: 4.8, speed: 0.3, hitRadius: 22 }
      ],
      kicker: "LEVEL 5 / 5 — VERY HARD // 5-STAGE CELESTIAL CORE RESTORATION",
      briefing:
        "5-Stage Restoration: (1) Seal Alpha [H, He], (2) Seal Beta [O, C], (3) Match [H] during FLOOD tide reversal, (4) Seal final [O] past eclipses, (5) Press [Enter] to unlock the Celestial Core!",
      starRadius: 56,
      rings: [
        { radius: 118, speed: -0.28, tickCount: 24 },
        { radius: 174, speed: 0.23, tickCount: 32 },
        { radius: 228, speed: -0.18, tickCount: 40 },
        { radius: 278, speed: 0.14, tickCount: 52 }
      ],
      receptors: [
        { ringIndex: 0, angle: 0.4, targetAngle: 0.4, toleranceDeg: 3.8, band: "HYDROGEN", maxEnergy: 3, network: "ALPHA", stage: 1, epicycleRadius: 10, epicycleSpeed: -1.0 },
        { ringIndex: 1, angle: 2.2, targetAngle: 2.2, toleranceDeg: 3.8, band: "HELIUM", maxEnergy: 3, network: "ALPHA", stage: 1, epicycleRadius: 12, epicycleSpeed: 0.95 },
        { ringIndex: 1, angle: 5.3, targetAngle: 5.3, toleranceDeg: 3.8, band: "OXYGEN", maxEnergy: 3, network: "BETA", stage: 2, epicycleRadius: 13, epicycleSpeed: 1.05 },
        { ringIndex: 2, angle: 4.1, targetAngle: 4.1, toleranceDeg: 3.8, band: "CARBON", maxEnergy: 3, network: "BETA", stage: 2, epicycleRadius: 12, epicycleSpeed: -0.9 },
        { ringIndex: 2, angle: 1.1, targetAngle: 1.1, toleranceDeg: 3.8, band: "HYDROGEN", maxEnergy: 3, network: "ALPHA", stage: 3, requireFloodTide: true, epicycleRadius: 13, epicycleSpeed: -1.0 },
        { ringIndex: 3, angle: 3.0, targetAngle: 3.0, toleranceDeg: 3.8, band: "OXYGEN", maxEnergy: 3, network: "BETA", stage: 4, epicycleRadius: 14, epicycleSpeed: 0.85 }
      ],
      prisms: [],
      asteroids: [],
      sweepers: { count: 0, speed: 0, length: 0 },
      drones: { count: 0, speed: 0 },
      photonInterval: 1.75,
      maxPhotons: 9
    }
  ];

  global.ORRERY_DATA = {
    BAND_ORDER: BAND_ORDER,
    SPECTRAL_BANDS: SPECTRAL_BANDS,
    SECTORS: SECTORS
  };
})(window);
