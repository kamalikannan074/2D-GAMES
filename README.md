# G1287: ORRERY SPECTROSCOPE

A single-screen 2D celestial observatory and absorption-spectroscopy calibration game built with **HTML5**, **CSS3**, **HTML5 Canvas**, and **vanilla JavaScript** (zero external dependencies).

## Project Structure

```text
ORRERY-SPECTROSCOPE/
├── index.html          # Single-screen observatory console layout, menus, & HUD
├── style.css           # Responsive 100vh styling, brass panels, meters, & overlays
├── levels.js           # Spectral band definitions and all 5 level configurations
├── game.js             # Game loop, sprite loader, collision engine, Web Audio, & renderer
├── README.md           # Documentation, controls, & feature summary
└── assets/
    ├── icons/
    │   └── favicon.svg
    └── sprites/
        ├── asteroid.svg
        ├── drone.svg
        ├── photon.svg
        ├── prism.svg
        ├── probe.svg
        ├── receptor_carbon.svg
        ├── receptor_helium.svg
        ├── receptor_hydrogen.svg
        ├── receptor_locked.svg
        ├── receptor_oxygen.svg
        └── star_core.svg
```

## Running with VS Code Live Server

1. Open the `ORRERY-SPECTROSCOPE` folder in VS Code.
2. Right-click `index.html` and select **Open with Live Server**.
3. Play directly in a desktop browser (no build step or external runtime required).

## Levels & Progression

Progress is saved automatically in `localStorage` (`g1287_progression` / `g1287_cleared_sectors`). **Level 1** is unlocked by default; each subsequent level unlocks upon completing the previous level, and completed levels can be replayed at any time.

1. **Level 1 — Spectroscope Training Room (`Easy`)**: Stationary planetary arms, step-by-step alignment tutorial, 3 elemental locks (`Hydrogen`, `Helium`, `Oxygen`), and cycling arm preview upon completion.
2. **Level 2 — Retrograde Spectroscope Challenge (`Medium`)**: Moving retrograde planetary arms, continuous epicycle motion, `EBB` and `FLOOD` tide direction reversals (`5.5s` intervals), 4 elemental locks, and a `75s` countdown timer.
3. **Level 3 — Dual Spectrum Chamber (`Medium to Hard`)**: Two sequential, independent spectroscope networks (`ALPHA` Cyan and `BETA` Violet) with distinct absorption line patterns, independent controls (`J`/`L` & `Tab`), channel progress (`0/2` → `2/2`), and a `90s` timer.
4. **Level 4 — Eclipse and Tidal Labyrinth (`Hard`)**: Three planetary arms, `6.0s` tide reversals, 3 moving eclipse obstacles that temporarily block light beam paths, 10 limited adjustment attempts, safe/blocked path indicators, and a `95s` timer.
5. **Level 5 — Celestial Core Restoration (`Very Hard`)**: 5-stage finale combining 4 moving planetary arms, epicycles, `EBB`/`FLOOD` tide reversals, dual spectrum channels, 3 moving eclipse obstacles, 18 attempts, a `135s` timer, and final Central Celestial Core unlock.

## Controls

- **Mouse Drag** or **A / D** or **Left / Right Arrows**: Rotate the active spectroscope arm clockwise and anticlockwise
- **J / L**: Independently rotate Network Beta's arm (Levels 3 & 5)
- **Tab**: Switch active control focus between Network Alpha and Network Beta (Levels 3 & 5)
- **W / S** or **Up / Down Arrows**: Move collector probe radially along the arm
- **1 / 2 / 3 / 4** (or **Q / E**, **Right Click**, **Scroll Wheel**): Switch active elemental absorption filter (`[1] Hydrogen Red`, `[2] Helium Yellow`, `[3] Oxygen Blue`, `[4] Carbon Green`)
- **Enter**: Confirm alignment (and unlock the Celestial Core in Level 5 Stage 5)
- **Click** or **F**: Fire spectral pulse along the optical arm
- **H** (or **HINT** button): Show target direction & element hint
- **R** (or **RESTART** button): Restart current level without refreshing
- **Space / P / Esc** (or **PAUSE / RESUME** button): Pause / Resume
- **M** (or **SOUND / SFX** button): Mute / Unmute Web Audio ambience and SFX
