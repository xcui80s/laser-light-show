# Project Initiation Document — Laser Light Show

**Lively Wallpaper Extension**

| Field | Value |
|-------|-------|
| Version | 1.0 |
| Date | March 1, 2026 |
| Status | Approved |
| Classification | Internal |

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Scope](#2-scope)
3. [Technical Architecture](#3-technical-architecture)
4. [Deliverable File Structure](#4-deliverable-file-structure)
5. [User-Configurable Properties](#5-user-configurable-properties)
6. [Project Plan](#6-project-plan)
7. [Risks and Mitigations](#7-risks-and-mitigations)
8. [Dependencies and Constraints](#8-dependencies-and-constraints)
9. [Quality Assurance and Testing](#9-quality-assurance-and-testing)
10. [Approval and Sign-Off](#10-approval-and-sign-off)

---

## 1. Project Overview

### 1.1 Project Summary

This project aims to develop a new Lively Wallpaper extension that delivers an immersive "Laser Light Show" effect for the Windows desktop. The wallpaper will render real-time animated laser beams emanating from multiple configurable sources, combined with volumetric fog effects to create the atmospheric look of a live concert or club laser show. Critically, the visual effects will react dynamically to the system audio output, creating a synchronized audio-visual experience on the user's desktop.

### 1.2 Project Metadata

| Field | Value | Field | Value |
|-------|-------|-------|-------|
| Project Name | Laser Light Show Wallpaper | Project ID | LLS-2026-001 |
| Project Manager | [TBD] | Start Date | March 2026 |
| Sponsor | [TBD] | Target Release | June 2026 |
| Platform | Windows 10/11 | License | GPL-3.0 (aligned with Lively) |

### 1.3 Project Objectives

- Create a visually stunning, performance-optimized laser light show wallpaper for Lively Wallpaper.
- Implement multi-source laser beams with physically plausible glow, bloom, and additive blending effects.
- Render volumetric fog and haze that interacts with laser beams to produce realistic atmospheric scattering.
- Integrate with Lively's Audio API (`livelyAudioListener`) so all visual effects react in real time to system audio output.
- Provide an intuitive customization panel via `LivelyProperties.json`, allowing users to configure colors, beam count, fog density, audio sensitivity, and more.

### 1.4 Success Criteria

- Wallpaper renders at a stable 60 FPS on mid-range hardware (e.g., GTX 1060 / RX 580 or equivalent integrated GPU).
- Audio reactivity latency is below 50ms from sound event to visual response.
- The extension passes Lively's wallpaper validation and packages as a distributable `.zip`.
- At least 10 user-configurable properties are exposed through the Lively properties panel.
- Visual quality matches or exceeds the reference images provided (concert/club laser show aesthetic).

---

## 2. Scope

### 2.1 In Scope

#### 2.1.1 Laser Beam Rendering

- Multiple laser beam sources with configurable count (1–16 beams).
- Beam color customization: per-beam color, gradient mode, and random/cycling color modes.
- Beam animation: rotation, sweep, pulse, and strobe patterns.
- Additive blending for realistic glow and light bleeding (referencing threex.laser and CodePen implementation).
- Beam collision/intersection highlights where beams cross paths.

#### 2.1.2 Fog and Atmosphere

- Volumetric fog shader creating dense atmospheric haze across the scene.
- Fog density, color tint, and turbulence are user-configurable.
- Fog particles interact with laser beams to produce visible light cones and scattering.
- Animated fog movement (drift, turbulence) for added realism.

#### 2.1.3 Audio Reactivity

- Integration with Lively's `livelyAudioListener` API to receive a 128-element audio frequency array from system audio.
- Bass frequencies drive beam intensity, pulse rate, and overall brightness.
- Mid frequencies control beam sweep speed and fog turbulence.
- High frequencies trigger strobe effects and color shifts.
- Audio sensitivity and frequency band mapping configurable via Lively properties.

#### 2.1.4 Customization and Lively Integration

- `LivelyProperties.json` with sliders, color pickers, dropdowns, and toggles for all major parameters.
- `livelyPropertyListener` implementation to apply changes in real time without page reload.
- `LivelyInfo.json` with `--audio` argument to enable audio data streaming.
- Preset system: bundled presets for common configurations (e.g., "Concert", "Nightclub", "Ambient", "Rave").

### 2.2 Out of Scope

1. Native Windows application development (this is a web-based wallpaper running inside Lively).
2. Modifications to the Lively Wallpaper core application itself.
3. Mobile or macOS/Linux support.
4. User-uploaded 3D models or custom geometry for the laser scene.
5. Real-time microphone input (only system audio output is supported via Lively API).

---

## 3. Technical Architecture

### 3.1 Technology Stack

| Component | Technology | Notes |
|-----------|-----------|-------|
| 3D Rendering | Three.js (r128+) | WebGL-based 3D library; proven in Lively ecosystem |
| Laser Effects | Custom shaders + threex.laser | Additive blending, procedural beam textures |
| Fog/Atmosphere | Custom GLSL fragment shaders | Volumetric ray-marching or screen-space fog |
| Audio Processing | Lively Audio API | `livelyAudioListener` provides 128-element array |
| Customization | LivelyProperties JSON API | `livelyPropertyListener` for real-time config |
| Build/Bundle | Vanilla JS (no bundler) | Single HTML entry point for Lively compatibility |

### 3.2 Architecture Overview

The wallpaper is structured as a single-page HTML application loaded by Lively's embedded Chromium renderer. The core rendering loop uses Three.js with custom GLSL shaders for laser beams and volumetric fog. The Lively runtime injects audio data via the `livelyAudioListener` callback, which feeds into an audio processing module that extracts frequency bands and maps them to visual parameters.

**High-level data flow:**

```
System Audio Output
  → Lively Audio Engine
  → livelyAudioListener(audioArray[128])
  → Audio Processor (band extraction, smoothing)
  → Visual Parameter Mapping
  → Three.js Render Loop (laser beams, fog, post-processing)
  → Desktop Wallpaper Display
```

### 3.3 Key Components

**Audio Processor:** Receives raw 128-element frequency data from Lively, applies temporal smoothing (exponential moving average) to prevent visual jitter, splits into bass (0–15), mid (16–63), and high (64–127) frequency bands, and normalizes values for shader consumption.

**Laser Beam Manager:** Manages beam instances as Three.js meshes with custom `ShaderMaterial`. Each beam has configurable origin, direction, color, width, and intensity. Animation controllers handle sweep, rotation, and pulse patterns. Beams use additive blending (`THREE.AdditiveBlending`) for authentic light-over-dark glow.

**Fog Renderer:** Implements screen-space volumetric fog using a custom fragment shader. Fog density varies with audio input. Perlin or simplex noise drives turbulence animation. Light scattering from laser beams is computed per-fragment.

**Post-Processing Pipeline:** Bloom pass (UnrealBloomPass or custom) for laser glow enhancement. Optional color grading and vignette for cinematic feel.

### 3.4 Reference Implementations

The following open-source projects and examples serve as technical references:

- **Lively Wallpaper (main project):** https://github.com/rocksdanister/lively
- **WebGL Fluid Simulation (audio-reactive reference):** https://github.com/rocksdanister/WebGL-Fluid-Simulation
- **Three.js Laser Effect (CodePen):** https://codepen.io/prisoner849/pen/eYMxpEb
- **threex.laser (Three.js laser extension):** https://github.com/jeromeetienne/threex.laser

Visual reference images and video demonstrating the target aesthetic:

- Reference Image 1 (concert laser beams): https://i.pinimg.com/1200x/28/d7/0e/28d70e0f42b2c8583b4eda0c385dc719.jpg
- Reference Image 2 (fog + laser interaction): https://i.pinimg.com/1200x/e0/c7/ae/e0c7ae9ec66d49fcb450de9391e81e88.jpg
- Reference Image 3 (multi-color laser show): https://i.pinimg.com/1200x/9e/4f/42/9e4f42106e26be6b18ae02b77f6c2450.jpg
- Reference Video (laser light show): https://www.youtube.com/watch?v=aEE1joAGDcs

---

## 4. Deliverable File Structure

| File / Directory | Purpose |
|-----------------|---------|
| `index.html` | Main entry point; loads Three.js scene and all scripts |
| `js/main.js` | Core render loop, scene setup, and Lively API integration |
| `js/laser-manager.js` | Laser beam creation, animation, and audio mapping |
| `js/fog-renderer.js` | Volumetric fog shader setup and animation |
| `js/audio-processor.js` | Audio data smoothing, band extraction, and normalization |
| `js/presets.js` | Bundled configuration presets (Concert, Rave, Ambient, etc.) |
| `shaders/laser.vert / .frag` | Custom GLSL shaders for laser beam rendering |
| `shaders/fog.vert / .frag` | Custom GLSL shaders for volumetric fog |
| `lib/three.min.js` | Three.js library (bundled for offline use) |
| `LivelyInfo.json` | Lively metadata with `--audio` argument |
| `LivelyProperties.json` | User-configurable properties (colors, sliders, toggles) |
| `preview.gif / preview.png` | Thumbnail for Lively library |

---

## 5. User-Configurable Properties

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| Beam Count | Slider (1–16) | 6 | Number of laser beams in the scene |
| Beam Color Mode | Dropdown | Multi-color | Single / Multi-color / Random cycle |
| Primary Beam Color | Color Picker | #00FF88 | Base color for single-color mode |
| Beam Width | Slider (0.1–5.0) | 1.0 | Thickness of each laser beam |
| Beam Speed | Slider (0–100) | 50 | Animation speed of beam sweep/rotation |
| Fog Density | Slider (0–100) | 40 | Density of atmospheric fog |
| Fog Color Tint | Color Picker | #1a1a2e | Tint color applied to fog layer |
| Audio Sensitivity | Slider (0–100) | 70 | Overall audio reactivity intensity |
| Bass Response | Slider (0–100) | 80 | How strongly bass frequencies drive beam intensity |
| Bloom Intensity | Slider (0–100) | 60 | Glow and bloom post-processing strength |
| Preset | Dropdown | Concert | Quick-load preset configurations |
| Strobe on Beat | Checkbox | Enabled | Flash beams on detected audio beats |
| Background Color | Color Picker | #000000 | Scene background color |
| Beam Origin Height | Slider (0–100) | 80 | Vertical position of laser source points |

---

## 6. Project Plan

### 6.1 Phases and Timeline

| # | Phase | Key Deliverables | Duration |
|---|-------|-----------------|----------|
| 1 | Research and Prototyping | Technology evaluation, shader prototypes, Lively API integration proof-of-concept | 2 weeks |
| 2 | Core Laser Rendering | Multi-beam rendering with animation, additive blending, custom shaders | 3 weeks |
| 3 | Fog and Atmosphere | Volumetric fog shader, light-fog interaction, turbulence animation | 2 weeks |
| 4 | Audio Integration | `livelyAudioListener` hookup, frequency band mapping, beat detection, smoothing | 2 weeks |
| 5 | Customization and Presets | `LivelyProperties.json`, property listener, preset system, `LivelyInfo.json` | 1 week |
| 6 | Optimization and Polish | GPU profiling, shader optimization, cross-hardware testing, visual polish | 2 weeks |
| 7 | Testing and Release | Multi-monitor testing, packaging as `.zip`, documentation, community release | 1 week |

**Total estimated duration: 13 weeks (approximately 3 months).**

### 6.2 Milestones

| Milestone | Target Date | Exit Criteria |
|-----------|------------|---------------|
| M1: Prototype Demo | Mid-March 2026 | Laser beams render in Lively |
| M2: Visual Complete | End of April 2026 | Lasers + fog rendering at 60 FPS |
| M3: Audio Reactive | Mid-May 2026 | Effects respond to system audio |
| M4: Feature Complete | End of May 2026 | All properties and presets working |
| M5: Release | Mid-June 2026 | Packaged, tested, documented |

---

## 7. Risks and Mitigations

| # | Risk | Likelihood | Impact | Mitigation |
|---|------|-----------|--------|------------|
| R1 | GPU performance on low-end hardware | High | High | Implement quality tiers (Low/Medium/High); reduce beam count and fog complexity on lower settings; profile early and often |
| R2 | Audio latency causing visual desync | Medium | Medium | Use exponential smoothing with configurable decay; implement predictive beat detection; buffer audio frames |
| R3 | Lively API breaking changes | Low | High | Pin to known stable Lively version; abstract API calls behind adapter layer; monitor Lively release notes |
| R4 | WebGL compatibility issues across GPU vendors | Medium | Medium | Test on NVIDIA, AMD, and Intel GPUs; use conservative GLSL features; provide fallback shaders |
| R5 | High memory usage from post-processing | Medium | Low | Make bloom/post-processing optional; limit render target resolution; lazy-initialize effects |
| R6 | Volumetric fog shader too expensive | Medium | Medium | Prepare fallback screen-space fog; limit ray-march steps; use half-resolution fog buffer |

---

## 8. Dependencies and Constraints

### 8.1 External Dependencies

| Dependency | Version | License | Usage |
|-----------|---------|---------|-------|
| Lively Wallpaper | v2.0.6.0+ | GPL-3.0 | Host platform |
| Three.js | r128+ | MIT | 3D rendering engine |
| threex.laser (reference) | Latest | MIT | Laser beam approach reference |
| Windows 10/11 | 20H2+ | Proprietary | Target OS |

### 8.2 Constraints

1. The wallpaper must run within Lively's embedded Chromium browser (CefSharp/WebView2), which imposes WebGL and JavaScript engine constraints.
2. Audio data is limited to the 128-element frequency array provided by `livelyAudioListener`; no direct access to raw PCM audio.
3. All assets must be self-contained within the wallpaper package (no external CDN dependencies at runtime).
4. GPU resource usage must be conservative since the wallpaper runs alongside user applications.

---

## 9. Quality Assurance and Testing

### 9.1 Testing Strategy

| Test Area | Approach | Pass Criteria |
|-----------|----------|---------------|
| Visual Fidelity | Side-by-side comparison with reference images | Beams, fog, and glow match target aesthetic |
| Performance | FPS monitoring on low/mid/high-end GPUs | ≥60 FPS on mid-range; ≥30 FPS on integrated |
| Audio Reactivity | Test with varied music genres and silence | Responsive, smooth, no jitter or desync |
| Lively Integration | Property changes, multi-monitor, pause/resume | All properties apply correctly; graceful pause |
| GPU Compatibility | Test on NVIDIA, AMD, Intel GPUs | No rendering artifacts or shader errors |
| Memory Stability | 24-hour runtime monitoring | No memory leaks; stable VRAM usage |

### 9.2 Hardware Test Matrix

| Tier | GPU Example | Resolution | Target FPS |
|------|-----------|------------|------------|
| High | RTX 3070 / RX 6800 | 2560×1440 / 3840×2160 | 60 FPS |
| Mid | GTX 1060 / RX 580 | 1920×1080 | 60 FPS |
| Low | Intel UHD 630 / Vega 8 | 1920×1080 | 30 FPS (reduced quality) |

---

## 10. Approval and Sign-Off

| Role | Name | Date | Signature |
|------|------|------|-----------|
| Project Sponsor | | | |
| Project Manager | | | |
| Technical Lead | | | |

---

*End of Document*
