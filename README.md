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

- **Mouse Drag** or **A / D** or **Left / Right Arrows**: Smoothly rotate the spectroscope arms clockwise and anticlockwise
- **W / S** or **Up / Down Arrows**: Move the collector probe radially inward/outward along the spectroscope arm
- **Enter**: Confirm alignment when locked onto a Receptor's target angle
- **Click** (or **F**): Fire Spectral Pulse along the optical arm (shatters asteroids, clears drones, refracts through prisms)
- **1 / 2 / 3 / 4** (or **Q / E**, **Right Click**, **Scroll Wheel**): Switch active Elemental Absorption Filter (`[1] Hydrogen Red`, `[2] Helium Yellow`, `[3] Oxygen Blue`, `[4] Carbon Green`)
- **Space** (or **P / Esc**): Pause / Resume
- **R**: Restart current level
- **Shift**: Phase-Dash (brief invulnerability through Coronal Sweepers)
- **M**: Mute / Unmute synthesized SFX
