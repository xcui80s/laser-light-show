/**
 * Main.js - Core render loop, scene setup, and Lively API integration
 * Entry point for the Laser Light Show wallpaper.
 */

// ========== GLOBALS ==========
let scene, camera, renderer;
let laserManager, fogRenderer, audioProcessor;
let clock;
let bloomComposer;

// Config state
const config = {
  beamCount: 6,
  beamColorMode: 1,
  primaryColor: '#00ff88',
  beamWidth: 1.5,
  beamSpeed: 50,
  fogDensity: 40,
  fogColor: '#1a1a2e',
  audioSensitivity: 70,
  bassResponse: 80,
  bloomIntensity: 60,
  preset: 0,
  strobeOnBeat: true,
  backgroundColor: '#000000',
  beamOriginHeight: 80
};

// ========== INITIALIZATION ==========
function init() {
  clock = new THREE.Clock();

  // Scene
  scene = new THREE.Scene();
  scene.background = new THREE.Color(config.backgroundColor);

  // Camera
  camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 100);
  camera.position.set(0, 2, 10);
  camera.lookAt(0, 3, 0);

  // Renderer
  renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance'
  });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.2;
  document.body.appendChild(renderer.domElement);

  // Setup bloom post-processing
  setupBloom();

  // Audio processor
  audioProcessor = new AudioProcessor();
  audioProcessor.setSensitivity(config.audioSensitivity / 50);
  audioProcessor.setBassResponse(config.bassResponse / 50);

  // Laser manager
  laserManager = new LaserManager(scene);
  laserManager.beamSpeed = config.beamSpeed;
  laserManager.beamWidth = config.beamWidth;
  laserManager.colorMode = config.beamColorMode;
  laserManager.strobeOnBeat = config.strobeOnBeat;
  laserManager.primaryColor = new THREE.Color(config.primaryColor);
  laserManager.rebuild(config.beamCount);

  // Fog renderer
  fogRenderer = new FogRenderer(scene, camera);
  fogRenderer.setDensity(config.fogDensity);
  fogRenderer.setFogColor(config.fogColor);

  // Add ambient ground reference (subtle grid/floor)
  addGroundPlane();

  // Handle resize
  window.addEventListener('resize', onResize);

  // Start render loop
  animate();
}

function setupBloom() {
  // Check if EffectComposer is available (loaded via script)
  if (typeof THREE.EffectComposer !== 'undefined') {
    const renderScene = new THREE.RenderPass(scene, camera);
    
    const bloomPass = new THREE.UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      config.bloomIntensity / 20, // strength
      0.8,  // radius
      0.05  // threshold
    );

    bloomComposer = new THREE.EffectComposer(renderer);
    bloomComposer.addPass(renderScene);
    bloomComposer.addPass(bloomPass);
    bloomComposer.setSize(window.innerWidth, window.innerHeight);
  }
}

function addGroundPlane() {
  // Subtle reflective ground plane
  const groundGeo = new THREE.PlaneGeometry(30, 30);
  const groundMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(config.backgroundColor) }
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uColor;
      varying vec2 vUv;
      
      void main() {
        // Subtle gradient from center
        float dist = length(vUv - 0.5);
        float alpha = smoothstep(0.5, 0.1, dist) * 0.25;

        // Faint grid lines
        vec2 grid = abs(fract(vUv * 20.0 - 0.5) - 0.5);
        float gridLine = min(grid.x, grid.y);
        float gridAlpha = smoothstep(0.02, 0.0, gridLine) * 0.18;

        gl_FragColor = vec4(uColor + 0.30, alpha + gridAlpha);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -1;
  scene.add(ground);
}

// ========== RENDER LOOP ==========
function animate() {
  requestAnimationFrame(animate);

  const deltaTime = clock.getDelta();

  // Update systems
  laserManager.update(deltaTime, audioProcessor);
  const beamData = laserManager.getBeamData();
  fogRenderer.update(deltaTime, audioProcessor, beamData);

  // Render with bloom or fallback
  if (bloomComposer) {
    bloomComposer.render();
  } else {
    renderer.render(scene, camera);
  }
}

// ========== RESIZE ==========
function onResize() {
  const width = window.innerWidth;
  const height = window.innerHeight;

  camera.aspect = width / height;
  camera.updateProjectionMatrix();

  renderer.setSize(width, height);
  if (bloomComposer) {
    bloomComposer.setSize(width, height);
  }
  fogRenderer.onResize(width, height);
}

// ========== LIVELY API: Audio Listener ==========
function livelyAudioListener(audioArray) {
  if (audioProcessor) {
    audioProcessor.update(audioArray);
  }
}

// ========== LIVELY API: Property Listener ==========
function livelyPropertyListener(name, val) {
  switch (name) {
    case 'beamCount':
      config.beamCount = val;
      laserManager.rebuild(val);
      break;

    case 'beamColorMode':
      config.beamColorMode = val;
      laserManager.colorMode = val;
      laserManager.updateColors();
      break;

    case 'primaryColor':
      config.primaryColor = val;
      laserManager.primaryColor = new THREE.Color(val);
      if (config.beamColorMode === 0) {
        laserManager.updateColors();
      }
      break;

    case 'beamWidth':
      config.beamWidth = val;
      laserManager.setBeamWidth(val);
      break;

    case 'beamSpeed':
      config.beamSpeed = val;
      laserManager.beamSpeed = val;
      break;

    case 'fogDensity':
      config.fogDensity = val;
      fogRenderer.setDensity(val);
      break;

    case 'fogColor':
      config.fogColor = val;
      fogRenderer.setFogColor(val);
      break;

    case 'audioSensitivity':
      config.audioSensitivity = val;
      audioProcessor.setSensitivity(val / 50);
      break;

    case 'bassResponse':
      config.bassResponse = val;
      audioProcessor.setBassResponse(val / 50);
      break;

    case 'bloomIntensity':
      config.bloomIntensity = val;
      if (bloomComposer && bloomComposer.passes[1]) {
        bloomComposer.passes[1].strength = val / 20;
      }
      break;

    case 'preset':
      config.preset = val;
      applyPreset(val);
      break;

    case 'strobeOnBeat':
      config.strobeOnBeat = val;
      laserManager.strobeOnBeat = val;
      break;

    case 'backgroundColor':
      config.backgroundColor = val;
      scene.background = new THREE.Color(val);
      break;

    case 'beamOriginHeight':
      config.beamOriginHeight = val;
      laserManager.setOriginHeight(val);
      break;
  }
}

// ========== PRESET APPLICATION ==========
function applyPreset(index) {
  const preset = getPreset(index);
  if (!preset) return;

  // Apply preset values
  config.beamCount = preset.beamCount;
  config.beamWidth = preset.beamWidth;
  config.beamSpeed = preset.beamSpeed;
  config.fogDensity = preset.fogDensity;
  config.audioSensitivity = preset.audioSensitivity;
  config.bassResponse = preset.bassResponse;
  config.bloomIntensity = preset.bloomIntensity;
  config.strobeOnBeat = preset.strobeOnBeat;
  config.beamColorMode = preset.beamColorMode;
  config.beamOriginHeight = preset.beamOriginHeight;

  // Update all systems
  audioProcessor.setSensitivity(config.audioSensitivity / 50);
  audioProcessor.setBassResponse(config.bassResponse / 50);

  laserManager.beamSpeed = config.beamSpeed;
  laserManager.colorMode = config.beamColorMode;
  laserManager.strobeOnBeat = config.strobeOnBeat;
  laserManager.currentColors = preset.colors;
  laserManager.setBeamWidth(config.beamWidth);
  laserManager.rebuild(config.beamCount);

  fogRenderer.setDensity(config.fogDensity);

  if (bloomComposer && bloomComposer.passes[1]) {
    bloomComposer.passes[1].strength = config.bloomIntensity / 40;
  }
}

// ========== LIVELY API: Pause Event ==========
function livelyWallpaperPlaybackChanged(data) {
  const obj = JSON.parse(data);
  if (obj.IsPaused) {
    clock.stop();
  } else {
    clock.start();
  }
}

// ========== START ==========
window.addEventListener('DOMContentLoaded', init);
