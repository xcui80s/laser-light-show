/**
 * FogRenderer - Creates volumetric fog effect using fullscreen shader
 * Fog interacts with laser beams to produce visible light cones and scattering.
 */
class FogRenderer {
  constructor(scene, camera) {
    this.scene = scene;
    this.camera = camera;

    // Config
    this.density = 0.4;
    this.fogColor = new THREE.Color('#1a1a2e');
    this.turbulenceSpeed = 1.0;

    // Time
    this.time = 0;

    // Create fog particles system
    this._createFogParticles();

    // Create screen-space fog overlay
    this._createFogOverlay();
  }

  _createFogParticles() {
    // Particle-based fog for volumetric look
    const particleCount = 200;
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(particleCount * 3);
    const sizes = new Float32Array(particleCount);
    const opacities = new Float32Array(particleCount);
    const speeds = new Float32Array(particleCount);

    for (let i = 0; i < particleCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 20;     // x
      positions[i * 3 + 1] = Math.random() * 8 - 1;       // y
      positions[i * 3 + 2] = (Math.random() - 0.5) * 15;  // z
      sizes[i] = 2 + Math.random() * 5;
      opacities[i] = 0.08 + Math.random() * 0.15;
      speeds[i] = 0.5 + Math.random() * 1.5;
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geometry.setAttribute('aOpacity', new THREE.BufferAttribute(opacities, 1));
    geometry.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));

    this.fogMaterial = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uDensity: { value: this.density },
        uFogColor: { value: this.fogColor },
        uBeamColor1: { value: new THREE.Color(1, 1, 1) },
        uBeamColor2: { value: new THREE.Color(1, 1, 1) },
        uBeamColor3: { value: new THREE.Color(1, 1, 1) },
        uAudioBass: { value: 0 },
        uAudioMid: { value: 0 },
        uResolution: { value: new THREE.Vector2(window.innerWidth, window.innerHeight) }
      },
      vertexShader: `
        attribute float aSize;
        attribute float aOpacity;
        attribute float aSpeed;
        
        uniform float uTime;
        uniform float uDensity;
        uniform float uAudioBass;
        
        varying float vOpacity;
        varying vec3 vWorldPos;
        
        // Simplex-like noise
        float hash(vec3 p) {
          p = fract(p * 0.3183099 + 0.1);
          p *= 17.0;
          return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
        }
        
        void main() {
          vec3 pos = position;
          
          // Drift animation
          float drift = uTime * aSpeed * 0.05;
          pos.x += sin(drift + position.y * 0.5) * 1.5;
          pos.y += sin(drift * 0.7 + position.x * 0.3) * 0.5;
          pos.z += cos(drift * 0.5 + position.z * 0.2) * 1.0;
          
          // Audio-driven turbulence
          pos.x += sin(uTime * 2.0 + position.y) * uAudioBass * 0.5;
          pos.y += cos(uTime * 1.5 + position.x) * uAudioMid * 0.3;
          
          // Wrap around
          pos.x = mod(pos.x + 10.0, 20.0) - 10.0;
          pos.y = mod(pos.y + 1.0, 9.0) - 1.0;
          pos.z = mod(pos.z + 7.5, 15.0) - 7.5;
          
          vWorldPos = pos;
          vOpacity = aOpacity * uDensity;
          
          vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
          gl_PointSize = aSize * (300.0 / -mvPosition.z) * (1.0 + uAudioBass * 0.5);
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        uniform vec3 uFogColor;
        uniform vec3 uBeamColor1;
        uniform vec3 uBeamColor2;
        uniform vec3 uBeamColor3;
        uniform float uAudioBass;
        uniform float uDensity;
        
        varying float vOpacity;
        varying vec3 vWorldPos;
        
        void main() {
          // Circular particle shape with soft edge
          vec2 center = gl_PointCoord - 0.5;
          float dist = length(center);
          if (dist > 0.5) discard;
          
          float alpha = smoothstep(0.5, 0.1, dist) * vOpacity;
          
          // Mix fog color with beam colors for light scattering
          vec3 scatterColor = uFogColor;
          
          // Add colored light scattering from beams
          float scatter1 = max(0.0, 1.0 - length(vWorldPos.xz - vec2(-3.0, 0.0)) * 0.15);
          float scatter2 = max(0.0, 1.0 - length(vWorldPos.xz - vec2(0.0, 0.0)) * 0.15);
          float scatter3 = max(0.0, 1.0 - length(vWorldPos.xz - vec2(3.0, 0.0)) * 0.15);
          
          scatterColor += uBeamColor1 * scatter1 * 0.3 * (1.0 + uAudioBass);
          scatterColor += uBeamColor2 * scatter2 * 0.3 * (1.0 + uAudioBass);
          scatterColor += uBeamColor3 * scatter3 * 0.3 * (1.0 + uAudioBass);
          
          gl_FragColor = vec4(scatterColor, alpha);
        }
      `,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      depthTest: false
    });

    this.fogParticles = new THREE.Points(geometry, this.fogMaterial);
    this.scene.add(this.fogParticles);
  }

  _createFogOverlay() {
    // Fullscreen fog overlay for atmospheric depth
    const overlayGeometry = new THREE.PlaneGeometry(2, 2);
    this.overlayMaterial = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uDensity: { value: this.density },
        uFogColor: { value: this.fogColor },
        uAudioBass: { value: 0 },
        uAudioMid: { value: 0 },
        uResolution: { value: new THREE.Vector2(window.innerWidth, window.innerHeight) }
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = vec4(position.xy, 0.999, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uDensity;
        uniform vec3 uFogColor;
        uniform float uAudioBass;
        uniform float uAudioMid;
        uniform vec2 uResolution;
        
        varying vec2 vUv;
        
        // Noise functions
        float hash21(vec2 p) {
          p = fract(p * vec2(234.34, 435.345));
          p += dot(p, p + 34.23);
          return fract(p.x * p.y);
        }
        
        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          
          float a = hash21(i);
          float b = hash21(i + vec2(1.0, 0.0));
          float c = hash21(i + vec2(0.0, 1.0));
          float d = hash21(i + vec2(1.0, 1.0));
          
          return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
        }
        
        float fbm(vec2 p) {
          float value = 0.0;
          float amplitude = 0.5;
          for (int i = 0; i < 4; i++) {
            value += amplitude * noise(p);
            p *= 2.0;
            amplitude *= 0.5;
          }
          return value;
        }
        
        void main() {
          vec2 uv = vUv;
          
          // Animated fog using FBM noise
          float speed = uTime * 0.02 * (1.0 + uAudioMid * 0.5);
          float fog = fbm(uv * 3.0 + vec2(speed, speed * 0.7));
          fog += fbm(uv * 6.0 - vec2(speed * 1.3, speed * 0.5)) * 0.5;
          fog = fog * 0.5;
          
          // Density gradient (thicker at bottom)
          float heightGrad = smoothstep(0.0, 0.7, 1.0 - uv.y);
          fog *= heightGrad;
          
          // Apply density setting
          fog *= uDensity * 0.5;
          
          // Audio pulse
          fog *= 1.0 + uAudioBass * 0.3;
          
          gl_FragColor = vec4(uFogColor, fog * 0.40);
        }
      `,
      transparent: true,
      blending: THREE.NormalBlending,
      depthWrite: false,
      depthTest: false
    });

    this.fogOverlay = new THREE.Mesh(overlayGeometry, this.overlayMaterial);
    this.fogOverlay.renderOrder = 999;
    this.fogOverlay.frustumCulled = false;
    this.scene.add(this.fogOverlay);
  }

  /**
   * Update fog each frame
   */
  update(deltaTime, audio, beamData) {
    this.time += deltaTime;

    const bass = audio ? audio.getBass() : 0;
    const mid = audio ? audio.getMid() : 0;

    // Update particle fog
    this.fogMaterial.uniforms.uTime.value = this.time;
    this.fogMaterial.uniforms.uDensity.value = this.density;
    this.fogMaterial.uniforms.uAudioBass.value = bass;
    this.fogMaterial.uniforms.uAudioMid.value = mid;

    // Update beam colors for scattering
    if (beamData && beamData.length > 0) {
      this.fogMaterial.uniforms.uBeamColor1.value.copy(beamData[0].color).multiplyScalar(beamData[0].intensity);
      if (beamData.length > 1) {
        this.fogMaterial.uniforms.uBeamColor2.value.copy(beamData[Math.floor(beamData.length / 2)].color)
          .multiplyScalar(beamData[Math.floor(beamData.length / 2)].intensity);
      }
      if (beamData.length > 2) {
        this.fogMaterial.uniforms.uBeamColor3.value.copy(beamData[beamData.length - 1].color)
          .multiplyScalar(beamData[beamData.length - 1].intensity);
      }
    }

    // Update overlay fog
    this.overlayMaterial.uniforms.uTime.value = this.time;
    this.overlayMaterial.uniforms.uDensity.value = this.density;
    this.overlayMaterial.uniforms.uAudioBass.value = bass;
    this.overlayMaterial.uniforms.uAudioMid.value = mid;
  }

  setDensity(value) {
    this.density = value / 100;
  }

  setFogColor(hexColor) {
    this.fogColor.set(hexColor);
    this.fogMaterial.uniforms.uFogColor.value.copy(this.fogColor);
    this.overlayMaterial.uniforms.uFogColor.value.copy(this.fogColor);
  }

  onResize(width, height) {
    this.fogMaterial.uniforms.uResolution.value.set(width, height);
    this.overlayMaterial.uniforms.uResolution.value.set(width, height);
  }

  dispose() {
    this.fogParticles.geometry.dispose();
    this.fogMaterial.dispose();
    this.scene.remove(this.fogParticles);

    this.fogOverlay.geometry.dispose();
    this.overlayMaterial.dispose();
    this.scene.remove(this.fogOverlay);
  }
}
