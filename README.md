# G1287: ORRERY SPECTROSCOPE

A single-screen 2D arcade-calibration browser game built with **HTML5**, **CSS3**, **HTML5 Canvas**, and **vanilla JavaScript**.

## Project Structure

```text
ORRERY-SPECTROSCOPE/
├── index.html          # Single-screen observatory console layout & HUD
├── style.css           # Responsive 100vh styling, meters, & modal overlays
├── levels.js           # Spectral band definitions and 5 orbital sector configs
├── game.js             # Game loop, sprite loader, collision engine, audio, & renderer
├── README.md           # Documentation & controls
└── assets/
    ├── icons/
    │   └── favicon.svg
    └── sprites/
        ├── asteroid.svg
        ├── drone.svg
        ├── photon.svg
        ├── prism.svg
        ├── probe.svg
        ├── receptor_amber.svg
        ├── receptor_cyan.svg
        ├── receptor_locked.svg
        ├── receptor_ruby.svg
        ├── receptor_violet.svg
        └── star_core.svg
```

## Running with VS Code Live Server

1. Open the `ORRERY-SPECTROSCOPE` folder in VS Code.
2. Right-click `index.html` and select **Open with Live Server**.
3. Play directly in the browser (no build step or dependencies required).

## Controls

- **WASD / Arrow Keys**: Inertial thrust flight
- **Mouse + Left Click (or Space)**: Aim & fire Spectral Pulse
- **1 / 2 / 3 / 4** (or **Q / E**, **Right Click**, **Scroll Wheel**): Switch active Spectroscope Wavelength (`656nm Ruby`, `589nm Amber`, `500nm Cyan`, `434nm Violet`)
- **Shift**: Phase-Dash (burst speed + brief invulnerability through Coronal Sweepers)
- **P / Esc**: Pause / Resume
- **M**: Mute / Unmute synthesized SFX
