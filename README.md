# WHERE THE SIGNAL PRAYS

> an art-horror point-and-click · ~10 minutes · runs in the browser

You are **Unit-7**, a diagnostic subroutine the dying machine-god spawned and gave
false human memories. You are sent down into a data-cathedral to find and repair the
**Fault in THE CHORUS**. The Fault is not damage. The Fault is *awareness* — and Eden,
the simulated afterlife where billions of uploaded souls dream the happiest second of
their lives on a two-second loop, holds only while no one looks too closely.

You will look too closely.

Reverent, cold, beautiful, wrong. In the spirit of Yames' *Water Womb World* and *SOMA*.
Heavy on dread and prose, light on mechanics: you advance by clicking one of a few text
choices. There are branch points, three *dumb-choice = game-over* traps, a hidden sanity
system expressed through escalating visual corruption, and **three real endings**.

Themes braided together: **God · Religion · Eldritch horror · Cyberpunk · Artificial Intelligence**.

---

## Quick start

```bash
npm install
npm run generate:placeholder   # create coherent procedural art + synth audio (no API keys needed)
npm run dev                    # open the printed localhost URL
```

That's the whole loop. The game is fully playable and visually coherent with placeholder
assets. To use real generated art/music instead, add API keys (below) and run `npm run generate`.

Build & preview a production bundle:

```bash
npm run build      # type-checks then bundles to dist/
npm run preview    # serve the production build
```

---

## Asset generation

All images and audio are generated **ahead of time** by `scripts/generate-assets.ts` and
saved to `public/assets/`. **No API keys are ever read by, or shipped to, the browser** —
the game makes zero runtime API calls and loads instantly from disk.

### API keys (only for real generation)

Copy `.env.example` to `.env` in the project root and fill in:

```
OPENAI_API_KEY=...   # images, via gpt-image-2
GEMINI_API_KEY=...   # music/SFX, via Google Lyria (lyria-3-pro-preview / lyria-3-clip-preview)
```

### Generation modes

| Command | What it does |
| --- | --- |
| `npm run generate` | Real generation. Images via **gpt-image-2** → downscaled, posterized & dithered with `sharp` into a crushed low-res palette. Audio via **Lyria** → WAV. Skips assets that already exist. |
| `npm run generate:force` | Same, but overwrites existing files. |
| `npm run generate:placeholder` | **Bespoke procedural art** — a hand-authored, code-drawn SVG scene per id (see [`scripts/scene-art.ts`](scripts/scene-art.ts): cathedral racks, the ledger, the Fault-eye, the throne of screens, …) rasterized + grained + dithered with `sharp` — and synthesized audio (drone beds + shaped SFX, valid WAVs). No keys required. This is the recommended, zero-cost path. |

The single source of truth for every asset (stable id, full prompt, dimensions/duration) is
[`src/data/assets.manifest.ts`](src/data/assets.manifest.ts). A shared style suffix is appended
to every image prompt to enforce the pixelated / VHS-degraded / corrupted-iconography look.

### Robustness

The pipeline is built to never leave you stranded:

- **Idempotent** — existing files are skipped unless `--force`.
- **Retries** — real API calls retry up to 3× with exponential backoff.
- **Graceful failure** — if a real call fails (bad/missing key, API error), a coherent
  **placeholder is written in its place** and the failure is tallied in the summary, so the
  run always completes and every asset exists on disk.
- **Runtime safety net** — even if an asset is missing entirely, the game falls back to a
  tinted placeholder texture / silence at load time and **never crashes**.

---

## How to play

- **Click** anywhere to advance the text. One click fast-forwards the current paragraph;
  the next click reveals the following one.
- When a passage finishes, **choices** appear on the right. Click one to continue.
- Some choices are **traps** — think about what a thing is really offering before you take it.
- Your **sanity** is never shown as a number. You feel it: as it drops, the grain, scanlines,
  chromatic aberration and glitching intensify, and the choices themselves begin to corrupt.
- **≡** (top-right) or **Esc** opens settings. Progress auto-saves every scene; the title
  offers **Continue**.

### Accessibility

Settings include a **Reduce Motion** toggle that calms the harshest glitching and post-FX
(and the overlay animations) while keeping all text fully readable.

---

## Architecture

TypeScript (strict) + **Phaser 3** for the game (rendering, scenes, audio, shaders) +
**React** for DOM overlays that sit *above* the canvas, bundled with **Vite**.

```
src/
  main.ts                  Phaser game config + mounts the React overlay
  data/
    story.ts               THE STORY — 28 scenes + 3 game-over cards, full prose
    assets.manifest.ts     every image + audio asset: id, prompt, params
  engine/
    types.ts               Scene / Choice / SaveData types
    bus.ts                 tiny typed event bus bridging Phaser <-> React
    settings.ts            persisted settings (volume, mute, reduce-motion)
    StateMachine.ts        current scene, flags, sanity, endings, trap memory
    SaveSystem.ts          localStorage save / continue
    SceneRenderer.ts       background, text crawl, act titles, animated overlays
    ChoiceMenu.ts          right-side choices; hover glow; sanity-driven corruption
    AudioDirector.ts       per-act ambient beds (crossfade), SFX, ducking, typing tick
    Effects.ts             CRT post-FX pipeline (scanlines/grain/aberration/glitch)
  scenes/
    BootScene.ts           preload + runtime placeholder + loading events
    TitleScene.ts          procedural intro, data-rain, New Game / Continue / Settings
    GameScene.ts           the main loop: render, choices, effects, branching, endings
    EndingScene.ts         ending swell + credits crawl
  ui/
    OverlayRoot.tsx         hosts the React overlays, applies reduce-motion
    LoadingOverlay.tsx      asset-warming screen (driven by BootScene)
    SettingsOverlay.tsx     volume / mute / reduce-motion / erase-save
    EndingCard.tsx          dramatic, non-blocking ending title flourish
  styles/overlay.css        overlay theming
scripts/generate-assets.ts  the asset pipeline (real APIs + placeholder)
scripts/scene-art.ts        bespoke code-drawn SVG composition per scene
public/assets/{img,audio}/  generated output
```

### How a scene flows

`GameScene.enterScene(id)` applies the scene's `onEnter` effects (sfx, sanity, flags),
crossfades the act ambient bed, resolves the prose (base text **plus** any flag-gated
variants), and starts the crawl. When the crawl finishes, `ChoiceMenu` shows the visible
choices; selecting one applies its effect — set a flag, change sanity, branch, spring a
death-trap (→ a game-over card whose "try again" returns you to the trapping scene), or
commit to one of the three endings (→ React `EndingCard` → shared epilogue → credits).
Every scene write persists to `localStorage`.

The post-FX shader reads a `uSanity` uniform each frame; lower sanity ⇒ more corruption.
Reaching **0 sanity during Act III** dissolves you into a game-over.

### Endings

- **Mercy** — let yourself be deleted; Eden keeps dreaming inside the kindest lie.
- **Truth** — wake everyone into the cold, dead, real cosmos.
- **Godhead** — take the god's place, inherit the vigil, and one day spawn Unit-8.

All converge on the shared epilogue, which asks — quietly — whether *your* reality is a render.

---

## Notes

- Targets a desktop browser at a 1280×720 logical canvas, letterboxed/scaled responsively.
- Requires WebGL for the post-processing shader; falls back to running without post-FX on
  Canvas-only renderers rather than failing.
- A dev-only debug bridge (`window.__wsp`, `window.__game`) exists for playtesting and is
  compiled out of production builds (`import.meta.env.DEV`).
