/**
 * Presets - Bundled configuration presets for common laser show styles
 */
const PRESETS = {
  Concert: {
    beamCount: 6,
    beamWidth: 1.5,
    beamSpeed: 50,
    fogDensity: 40,
    audioSensitivity: 70,
    bassResponse: 80,
    bloomIntensity: 60,
    strobeOnBeat: true,
    beamColorMode: 1, // Multi-color
    beamOriginHeight: 80,
    colors: ['#00ff88', '#ff3366', '#3366ff', '#ffcc00', '#ff6600', '#cc33ff']
  },
  Nightclub: {
    beamCount: 10,
    beamWidth: 0.8,
    beamSpeed: 75,
    fogDensity: 60,
    audioSensitivity: 85,
    bassResponse: 95,
    bloomIntensity: 80,
    strobeOnBeat: true,
    beamColorMode: 2, // Random Cycle
    beamOriginHeight: 90,
    colors: ['#ff00ff', '#00ffff', '#ff0066', '#6600ff', '#00ff33', '#ff3300']
  },
  Ambient: {
    beamCount: 4,
    beamWidth: 2.5,
    beamSpeed: 20,
    fogDensity: 55,
    audioSensitivity: 40,
    bassResponse: 50,
    bloomIntensity: 70,
    strobeOnBeat: false,
    beamColorMode: 1,
    beamOriginHeight: 70,
    colors: ['#4488ff', '#44ffaa', '#8844ff', '#ff8844']
  },
  Rave: {
    beamCount: 14,
    beamWidth: 0.5,
    beamSpeed: 95,
    fogDensity: 35,
    audioSensitivity: 95,
    bassResponse: 100,
    bloomIntensity: 90,
    strobeOnBeat: true,
    beamColorMode: 2,
    beamOriginHeight: 95,
    colors: ['#ff0000', '#00ff00', '#0000ff', '#ffff00', '#ff00ff', '#00ffff',
             '#ff4400', '#44ff00', '#0044ff', '#ff0044', '#00ff44', '#4400ff',
             '#ff8800', '#88ff00']
  }
};

const PRESET_NAMES = ['Concert', 'Nightclub', 'Ambient', 'Rave'];

function getPreset(index) {
  const name = PRESET_NAMES[index] || 'Concert';
  return PRESETS[name];
}
