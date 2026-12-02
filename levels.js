/**
 * G1287: ORRERY SPECTROSCOPE
 * Spectral wavelength definitions and 5 hand-crafted single-screen orbital sectors.
 */
(function (global) {
  "use strict";

  const BAND_ORDER = ["RUBY", "AMBER", "CYAN", "VIOLET"];

  const SPECTRAL_BANDS = {
    RUBY: {
      id: "RUBY",
      key: "1",
      name: "RUBY",
      line: "H-α",
      wavelengthNm: 656,
      color: "#f43f5e",
      glow: "rgba(244, 63, 94, 0.55)",
      core: "#ffe4e6",
      freqHz: 261.63, // C4 harmonic chime
      waveCycles: 2.2
    },
    AMBER: {
      id: "AMBER",
      key: "2",
      name: "AMBER",
      line: "Na-D",
      wavelengthNm: 589,
      color: "#f59e0b",
      glow: "rgba(245, 158, 11, 0.55)",
      core: "#fef3c7",
      freqHz: 329.63, // E4
      waveCycles: 3.1
    },
    CYAN: {
      id: "CYAN",
      key: "3",
      name: "CYAN",
      line: "O-III",
      wavelengthNm: 500,
      color: "#22d3ee",
      glow: "rgba(34, 211, 238, 0.55)",
      core: "#ecfeff",
      freqHz: 392.0, // G4
      waveCycles: 4.3
    },
    VIOLET: {
      id: "VIOLET",
      key: "4",
      name: "VIOLET",
      line: "H-γ",
      wavelengthNm: 434,
      color: "#a855f7",
      glow: "rgba(168, 85, 247, 0.55)",
      core: "#faf5ff",
      freqHz: 523.25, // C5
      waveCycles: 5.8
    },
    PRISMATIC: {
      id: "PRISMATIC",
      key: "*",
      name: "REFRACTED",
      line: "FULL",
      wavelengthNm: 550,
      color: "#ffffff",
      glow: "rgba(255, 255, 255, 0.75)",
      core: "#fef08a",
      freqHz: 659.25,
      waveCycles: 6.5
    }
  };

  const SECTORS = [
    {
      id: 1,
      roman: "I",
      name: "SOLIS PRIMORDIA",
      kicker: "SECTOR I / V — CALIBRATION BASICS",
      briefing:
        "Switch between Ruby [1] and Cyan [3] filters to match the 3 orbiting Receptors. Harvest glowing Photons to sustain your Spectro-Charge.",
      starRadius: 38,
      rings: [
        { radius: 130, speed: 0.28, tickCount: 24 },
        { radius: 220, speed: -0.18, tickCount: 36 }
      ],
      receptors: [
        { ringIndex: 0, angle: 0.4, band: "RUBY", maxEnergy: 3 },
        { ringIndex: 1, angle: 2.3, band: "CYAN", maxEnergy: 3 },
        { ringIndex: 1, angle: 4.5, band: "RUBY", maxEnergy: 3 }
      ],
      prisms: [],
      asteroids: [
        { ringIndex: 1, angle: 0.9, speedOffset: 0.05, size: 34, hp: 2 }
      ],
      sweepers: { count: 0, speed: 0, length: 0 },
      drones: { count: 0, speed: 0 },
      photonInterval: 2.6,
      maxPhotons: 6
    },
    {
      id: 2,
      roman: "II",
      name: "BINARY BRASSWORK",
      kicker: "SECTOR II / V — SODIUM BAND & DEBRIS",
      briefing:
        "Amber [2] Sodium-D Receptors join the outer brass gearworks. Shatter orbiting Iron Asteroids with pulses or weave cleanly through ring gaps.",
      starRadius: 40,
      rings: [
        { radius: 115, speed: 0.38, tickCount: 24 },
        { radius: 185, speed: -0.26, tickCount: 32 },
        { radius: 255, speed: 0.16, tickCount: 44 }
      ],
      receptors: [
        { ringIndex: 0, angle: 1.1, band: "AMBER", maxEnergy: 3 },
        { ringIndex: 1, angle: 3.1, band: "RUBY", maxEnergy: 4 },
        { ringIndex: 2, angle: 5.0, band: "CYAN", maxEnergy: 4 },
        { ringIndex: 2, angle: 1.8, band: "AMBER", maxEnergy: 4 }
      ],
      prisms: [],
      asteroids: [
        { ringIndex: 1, angle: 0.4, speedOffset: 0.08, size: 36, hp: 2 },
        { ringIndex: 1, angle: 4.8, speedOffset: 0.08, size: 32, hp: 2 },
        { ringIndex: 2, angle: 3.4, speedOffset: -0.04, size: 38, hp: 3 }
      ],
      sweepers: { count: 0, speed: 0, length: 0 },
      drones: { count: 0, speed: 0 },
      photonInterval: 2.3,
      maxPhotons: 7
    },
    {
      id: 3,
      roman: "III",
      name: "PRISM REFRACTORY",
      kicker: "SECTOR III / V — OPTICAL REFRACTION",
      briefing:
        "Violet [4] Hydrogen-Gamma Receptors activated. Fire pulses through rotating Crystal Prisms to split super-charged beams that match any band!",
      starRadius: 42,
      rings: [
        { radius: 118, speed: -0.34, tickCount: 24 },
        { radius: 192, speed: 0.25, tickCount: 36 },
        { radius: 262, speed: -0.18, tickCount: 48 }
      ],
      receptors: [
        { ringIndex: 0, angle: 0.0, band: "VIOLET", maxEnergy: 4 },
        { ringIndex: 1, angle: 2.0, band: "CYAN", maxEnergy: 4 },
        { ringIndex: 2, angle: 3.9, band: "RUBY", maxEnergy: 5 },
        { ringIndex: 2, angle: 5.7, band: "VIOLET", maxEnergy: 4 },
        { ringIndex: 1, angle: 4.4, band: "AMBER", maxEnergy: 4 }
      ],
      prisms: [
        { ringIndex: 0, angle: 3.14, speedOffset: 0.0 },
        { ringIndex: 1, angle: 0.8, speedOffset: 0.05 }
      ],
      asteroids: [
        { ringIndex: 1, angle: 3.2, speedOffset: -0.06, size: 36, hp: 3 },
        { ringIndex: 2, angle: 1.3, speedOffset: 0.05, size: 38, hp: 3 },
        { ringIndex: 2, angle: 4.8, speedOffset: 0.05, size: 34, hp: 2 }
      ],
      sweepers: { count: 0, speed: 0, length: 0 },
      drones: { count: 1, speed: 78 },
      photonInterval: 2.1,
      maxPhotons: 7
    },
    {
      id: 4,
      roman: "IV",
      name: "PERIHELION GAUNTLET",
      kicker: "SECTOR IV / V — CORONAL SWEEPER ARCS",
      briefing:
        "Solar Coronal Sweeper arms now sweep the inner rings, and Interference Drones patrol the void. Use [SHIFT] Phase-Dash to slip cleanly through beams!",
      starRadius: 44,
      rings: [
        { radius: 115, speed: 0.42, tickCount: 28 },
        { radius: 186, speed: -0.31, tickCount: 36 },
        { radius: 260, speed: 0.22, tickCount: 48 }
      ],
      receptors: [
        { ringIndex: 0, angle: 0.8, band: "CYAN", maxEnergy: 4 },
        { ringIndex: 1, angle: 1.9, band: "RUBY", maxEnergy: 5 },
        { ringIndex: 1, angle: 4.9, band: "VIOLET", maxEnergy: 5 },
        { ringIndex: 2, angle: 0.2, band: "AMBER", maxEnergy: 5 },
        { ringIndex: 2, angle: 3.3, band: "CYAN", maxEnergy: 5 }
      ],
      prisms: [
        { ringIndex: 0, angle: 3.9, speedOffset: 0.0 },
        { ringIndex: 2, angle: 2.0, speedOffset: -0.05 }
      ],
      asteroids: [
        { ringIndex: 1, angle: 0.3, speedOffset: 0.06, size: 36, hp: 3 },
        { ringIndex: 1, angle: 3.5, speedOffset: 0.06, size: 36, hp: 3 },
        { ringIndex: 2, angle: 5.0, speedOffset: -0.05, size: 40, hp: 3 }
      ],
      sweepers: { count: 1, speed: 0.58, length: 245 },
      drones: { count: 2, speed: 92 },
      photonInterval: 1.9,
      maxPhotons: 8
    },
    {
      id: 5,
      roman: "V",
      name: "G1287 SINGULARITY",
      kicker: "SECTOR V / V — FINAL HARMONIC LOCK",
      briefing:
        "All four spectral bands, dual Coronal Sweepers, Crystal Prisms, and Interference Drones converge. Lock all 6 Receptors to complete the G1287 calibration!",
      starRadius: 46,
      rings: [
        { radius: 108, speed: -0.46, tickCount: 24 },
        { radius: 168, speed: 0.34, tickCount: 32 },
        { radius: 226, speed: -0.25, tickCount: 40 },
        { radius: 278, speed: 0.19, tickCount: 52 }
      ],
      receptors: [
        { ringIndex: 0, angle: 0.5, band: "RUBY", maxEnergy: 5 },
        { ringIndex: 1, angle: 2.2, band: "AMBER", maxEnergy: 5 },
        { ringIndex: 1, angle: 5.2, band: "CYAN", maxEnergy: 5 },
        { ringIndex: 2, angle: 1.1, band: "VIOLET", maxEnergy: 6 },
        { ringIndex: 2, angle: 4.1, band: "RUBY", maxEnergy: 6 },
        { ringIndex: 3, angle: 2.9, band: "CYAN", maxEnergy: 6 }
      ],
      prisms: [
        { ringIndex: 0, angle: 3.6, speedOffset: 0.0 },
        { ringIndex: 2, angle: 2.5, speedOffset: 0.06 },
        { ringIndex: 3, angle: 5.6, speedOffset: -0.04 }
      ],
      asteroids: [
        { ringIndex: 1, angle: 0.9, speedOffset: -0.07, size: 34, hp: 3 },
        { ringIndex: 2, angle: 5.5, speedOffset: 0.07, size: 38, hp: 3 },
        { ringIndex: 3, angle: 0.7, speedOffset: 0.05, size: 40, hp: 4 },
        { ringIndex: 3, angle: 4.1, speedOffset: 0.05, size: 36, hp: 3 }
      ],
      sweepers: { count: 2, speed: 0.5, length: 268 },
      drones: { count: 3, speed: 102 },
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
