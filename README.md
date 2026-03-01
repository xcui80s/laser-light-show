# Laser Light Show — Lively Wallpaper Extension

An immersive laser light show wallpaper for [Lively Wallpaper](https://github.com/rocksdanister/lively) featuring:

- **Multiple laser beams** with configurable colors, widths, and animation patterns
- **Volumetric fog** with turbulence and light scattering from laser beams
- **Audio reactivity** — beams pulse, sweep, and strobe in sync with your system audio
- **14 configurable properties** via Lively's settings panel
- **4 bundled presets**: Concert, Nightclub, Ambient, Rave
- **Bloom post-processing** for authentic laser glow

## Installation

1. Download or clone this repository
2. Zip the `laser-light-show` folder contents (not the folder itself)
3. Drag and drop the `.zip` file into Lively Wallpaper
4. Select the wallpaper from your library

## Audio Setup

The wallpaper uses Lively's `livelyAudioListener` API (`--audio` argument). Audio visualization works out of the box with your default audio output device.

If audio isn't working:
- Go to Windows Sound Settings → Output → Device Properties → Additional device properties → Advanced
- Try changing the default format to 44100 Hz

## Customization

Open the wallpaper settings in Lively to adjust:

| Property | Description |
|----------|-------------|
| Beam Count | Number of laser beams (1–16) |
| Beam Color Mode | Single Color / Multi-color / Random Cycle |
| Primary Beam Color | Base color for single-color mode |
| Beam Width | Thickness of each beam |
| Beam Speed | Animation speed |
| Fog Density | Atmospheric fog intensity |
| Fog Color Tint | Fog color |
| Audio Sensitivity | Overall audio reactivity |
| Bass Response | Bass-driven effect intensity |
| Bloom Intensity | Glow post-processing strength |
| Preset | Quick-load configurations |
| Strobe on Beat | Flash on audio beats |
| Background Color | Scene background |
| Beam Origin Height | Vertical position of laser sources |

## Technical Details

- Built with **Three.js r128** (WebGL)
- Custom GLSL shaders for laser beams and volumetric fog
- UnrealBloomPass for glow effects
- Lively API integration: `livelyAudioListener`, `livelyPropertyListener`, `livelyWallpaperPlaybackChanged`

## Project Structure

```
laser-light-show/
├── index.html              # Entry point
├── LivelyInfo.json         # Lively metadata
├── LivelyProperties.json   # User-configurable properties
├── README.md
└── js/
    ├── main.js             # Core render loop & Lively API
    ├── laser-manager.js    # Laser beam rendering & animation
    ├── fog-renderer.js     # Volumetric fog & light scattering
    ├── audio-processor.js  # Audio band extraction & beat detection
    └── presets.js          # Bundled preset configurations
```

## License

GPL-3.0 (aligned with Lively Wallpaper)

## References

- [Lively Wallpaper](https://github.com/rocksdanister/lively)
- [WebGL Fluid Simulation (audio reference)](https://github.com/rocksdanister/WebGL-Fluid-Simulation)
- [threex.laser](https://github.com/jeromeetienne/threex.laser)
- [Three.js Laser CodePen](https://codepen.io/prisoner849/pen/eYMxpEb)
