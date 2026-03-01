# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Development Workflow

This is a **vanilla JS project with no build system**. There is no `npm install`, no bundler, and no test runner.

**To develop locally:** Open `index.html` directly in a browser, or use a simple static server:
```bash
npx serve .
# or
python -m http.server 8080
```

**To test in Lively Wallpaper:** Zip the folder contents (not the folder itself) and drag the `.zip` into Lively, or point Lively directly at the `index.html` file path.

**Audio reactivity** only works inside Lively (it calls `livelyAudioListener` with a 128-element FFT array). In a plain browser, audio data is absent — the visuals still animate but without audio response.

There are no linting tools or test files configured.

## Architecture

The wallpaper is a Three.js r128 scene loaded by Lively's embedded Chromium renderer. All logic is in four ES5-style classes loaded as plain `<script>` tags in `index.html`, in this order: `AudioProcessor` → `presets.js` → `LaserManager` → `FogRenderer` → `main.js`.

**Data flow:**
```
Lively → livelyAudioListener(array[128])
  → AudioProcessor  (band split: bass 0-15, mid 16-63, high 64-127; smoothing; beat detection)
  → LaserManager.update(deltaTime, audio)
  → FogRenderer.update(deltaTime, audio, beamData)
  → EffectComposer: RenderPass → UnrealBloomPass → screen
```

**Lively API surface** (global functions in `main.js`):
- `livelyAudioListener(audioArray)` — called each frame by Lively with FFT data
- `livelyPropertyListener(name, val)` — called when user changes a setting in Lively's panel
- `livelyWallpaperPlaybackChanged(data)` — JSON string with `IsPaused`; controls `THREE.Clock`

**Post-processing** (EffectComposer, RenderPass, ShaderPass, UnrealBloomPass, CopyShader, LuminosityHighPassShader, FullScreenQuad) is fully inlined in `index.html` to avoid external dependencies at runtime. Three.js itself currently loads from CDN — this must be replaced with a local file before distribution.

**Laser beams** (`LaserManager`): Each beam is a `THREE.Group` containing a narrow core `PlaneGeometry` + two perpendicular glow planes + a billboard `Sprite` at the source point. All use custom `ShaderMaterial` with `AdditiveBlending`. Color modes: 0 = single `primaryColor`, 1 = multi-color from `currentColors` array, 2 = continuous HSL cycle.

**Fog** (`FogRenderer`): Two layers — 200-particle `THREE.Points` system (drift animation + light scattering from beam colors passed as uniforms) and a fullscreen overlay quad with 4-octave FBM noise that thickens toward the bottom.

**Properties** are defined in `LivelyProperties.json` and mirrored as a `config` object in `main.js`. The `livelyPropertyListener` switch statement is the single place where property changes propagate to all subsystems.

## Known Issues

- **Shader bug:** `FogRenderer`'s particle vertex shader uses `uAudioMid` but that uniform is only declared in the fragment shader uniforms object, not the vertex shader uniforms — this causes a silent GLSL error.
- **CDN dependency:** Three.js loads from `cdnjs.cloudflare.com`; replace with a local `lib/three.min.js` for the distributable package.
- **Missing assets:** `preview.png` and `preview.gif` are referenced in `LivelyInfo.json` but do not exist yet.
- **Empty directory:** `{js,shaders}/` exists but is unused — all GLSL is inline in JS files.
