/**
 * LaserManager - Creates and manages laser beams in the Three.js scene
 * Handles beam animation, color cycling, and audio-reactive behavior.
 */
class LaserManager {
  constructor(scene) {
    this.scene = scene;
    this.beams = [];
    this.beamGroup = new THREE.Group();
    this.scene.add(this.beamGroup);

    // Config
    this.beamCount = 6;
    this.beamWidth = 1.5;
    this.beamSpeed = 50;
    this.colorMode = 1; // 0=single, 1=multi, 2=random cycle
    this.primaryColor = new THREE.Color('#00ff88');
    this.originHeight = 0.8; // normalized 0-1
    this.strobeOnBeat = true;

    // Color palettes
    this.defaultColors = ['#00ff88', '#ff3366', '#3366ff', '#ffcc00', '#ff6600', '#cc33ff'];
    this.currentColors = [...this.defaultColors];

    // Animation state
    this.time = 0;
    this.colorCycleTime = 0;

    // Beam geometry (shared)
    this.beamLength = 25;
  }

  /**
   * Initialize or rebuild all beams
   */
  rebuild(count) {
    // Clear existing
    this.dispose();
    this.beamCount = count || this.beamCount;

    for (let i = 0; i < this.beamCount; i++) {
      const beam = this._createBeam(i);
      this.beams.push(beam);
      this.beamGroup.add(beam.group);
    }
  }

  _createBeam(index) {
    const group = new THREE.Group();

    // Core beam (thin bright line)
    const coreGeometry = new THREE.PlaneGeometry(0.02 * this.beamWidth, this.beamLength);
    const coreMaterial = new THREE.ShaderMaterial({
      uniforms: {
        uColor: { value: new THREE.Color(this._getBeamColor(index)) },
        uIntensity: { value: 1.0 },
        uTime: { value: 0 },
        uWidth: { value: this.beamWidth },
        uOpacity: { value: 1.0 }
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        uniform float uIntensity;
        uniform float uTime;
        uniform float uWidth;
        uniform float uOpacity;
        varying vec2 vUv;
        
        void main() {
          // Distance from center line
          float dist = abs(vUv.x - 0.5) * 2.0;
          
          // Core glow: sharp center, soft falloff
          float core = exp(-dist * 8.0 / uWidth) * 1.2;
          
          // Outer glow: wider, softer
          float glow = exp(-dist * 2.0 / uWidth) * 0.5;
          
          // Fade along beam length (brighter near source)
          float lengthFade = mix(1.0, 0.2, vUv.y);
          
          // Slight flicker
          float flicker = 0.95 + 0.05 * sin(uTime * 15.0 + float(gl_FragCoord.x) * 0.1);
          
          float alpha = (core + glow) * lengthFade * uIntensity * flicker * uOpacity;
          vec3 finalColor = uColor * (core * 2.0 + glow) * uIntensity;
          
          gl_FragColor = vec4(finalColor, alpha);
        }
      `,
      transparent: true,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false
    });

    const coreMesh = new THREE.Mesh(coreGeometry, coreMaterial);
    coreMesh.position.y = this.beamLength / 2;
    group.add(coreMesh);

    // Glow plane (wider, softer)
    const glowGeometry = new THREE.PlaneGeometry(0.15 * this.beamWidth, this.beamLength);
    const glowMaterial = coreMaterial.clone();
    glowMaterial.uniforms = {
      uColor: { value: coreMaterial.uniforms.uColor.value.clone() },
      uIntensity: { value: 0.4 },
      uTime: { value: 0 },
      uWidth: { value: this.beamWidth * 3 },
      uOpacity: { value: 0.6 }
    };
    const glowMesh = new THREE.Mesh(glowGeometry, glowMaterial);
    glowMesh.position.y = this.beamLength / 2;
    group.add(glowMesh);

    // Second glow plane rotated 90 degrees for volumetric look
    const glow2Mesh = new THREE.Mesh(glowGeometry.clone(), glowMaterial.clone());
    glow2Mesh.position.y = this.beamLength / 2;
    glow2Mesh.rotation.y = Math.PI / 2;
    glow2Mesh.material.uniforms = {
      uColor: { value: coreMaterial.uniforms.uColor.value.clone() },
      uIntensity: { value: 0.3 },
      uTime: { value: 0 },
      uWidth: { value: this.beamWidth * 3 },
      uOpacity: { value: 0.4 }
    };
    group.add(glow2Mesh);

    // Source point light glow (billboard sprite)
    const sourceSpriteMaterial = new THREE.SpriteMaterial({
      color: coreMaterial.uniforms.uColor.value,
      blending: THREE.AdditiveBlending,
      transparent: true,
      opacity: 0.8
    });
    const sourceSprite = new THREE.Sprite(sourceSpriteMaterial);
    sourceSprite.scale.set(0.4, 0.4, 1);
    group.add(sourceSprite);

    // Position the origin
    const spread = 12;
    const x = (index / Math.max(1, this.beamCount - 1) - 0.5) * spread;
    const y = 3 + this.originHeight * 5;
    group.position.set(x, y, 0);

    // Initial rotation (pointing downward and slightly outward)
    group.rotation.z = Math.PI; // point down
    group.rotation.x = (Math.random() - 0.5) * 0.3;

    return {
      group,
      coreMesh,
      glowMesh,
      glow2Mesh,
      sourceSprite,
      coreMaterial,
      glowMaterial,
      index,
      baseAngleX: (Math.random() - 0.5) * 0.8,
      baseAngleZ: Math.PI + (index / Math.max(1, this.beamCount - 1) - 0.5) * 0.6,
      sweepPhase: Math.random() * Math.PI * 2,
      sweepAmplitudeX: 0.3 + Math.random() * 0.4,
      sweepAmplitudeZ: 0.2 + Math.random() * 0.5,
      sweepFreqX: 0.3 + Math.random() * 0.5,
      sweepFreqZ: 0.2 + Math.random() * 0.4,
      colorPhase: Math.random() * Math.PI * 2
    };
  }

  _getBeamColor(index) {
    if (this.colorMode === 0) {
      return this.primaryColor.getHexString();
    }
    const colors = this.currentColors;
    return colors[index % colors.length];
  }

  /**
   * Update all beams each frame
   * @param {number} deltaTime - seconds since last frame
   * @param {AudioProcessor} audio - audio processor instance
   */
  update(deltaTime, audio) {
    const speedFactor = this.beamSpeed / 50;
    this.time += deltaTime * speedFactor;
    this.colorCycleTime += deltaTime;

    const bass = audio ? audio.getBass() : 0;
    const mid = audio ? audio.getMid() : 0;
    const high = audio ? audio.getHigh() : 0;
    const beat = audio ? audio.getBeatEnergy() : 0;
    const isBeat = audio ? audio.isBeatDetected() : false;

    for (let i = 0; i < this.beams.length; i++) {
      const beam = this.beams[i];
      const t = this.time;

      // Sweep animation affected by mid frequencies
      const midBoost = 1 + mid * 2;
      const sweepX = beam.baseAngleX + 
        Math.sin(t * beam.sweepFreqX + beam.sweepPhase) * beam.sweepAmplitudeX * midBoost;
      const sweepZ = beam.baseAngleZ + 
        Math.sin(t * beam.sweepFreqZ + beam.sweepPhase * 1.3) * beam.sweepAmplitudeZ * midBoost;

      beam.group.rotation.x = sweepX;
      beam.group.rotation.z = sweepZ;

      // Intensity driven by bass
      const baseIntensity = 0.4 + bass * 1.5;
      const strobeFlash = (this.strobeOnBeat && isBeat) ? 2.0 : 0;
      const intensity = Math.min(2.5, baseIntensity + strobeFlash + beat * 0.8);

      // Update shader uniforms
      beam.coreMaterial.uniforms.uIntensity.value = intensity;
      beam.coreMaterial.uniforms.uTime.value = this.time;
      beam.glowMaterial.uniforms.uIntensity.value = intensity * 0.5;
      beam.glowMaterial.uniforms.uTime.value = this.time;
      beam.glow2Mesh.material.uniforms.uIntensity.value = intensity * 0.35;
      beam.glow2Mesh.material.uniforms.uTime.value = this.time;

      // Source sprite intensity
      beam.sourceSprite.material.opacity = Math.min(1, 0.5 + intensity * 0.3);
      beam.sourceSprite.scale.setScalar(0.3 + intensity * 0.15);

      // Color cycling (mode 2)
      if (this.colorMode === 2) {
        const hue = (this.colorCycleTime * 0.1 + i * 0.15) % 1;
        const color = new THREE.Color().setHSL(hue, 1, 0.5);
        beam.coreMaterial.uniforms.uColor.value.copy(color);
        beam.glowMaterial.uniforms.uColor.value.copy(color);
        beam.glow2Mesh.material.uniforms.uColor.value.copy(color);
        beam.sourceSprite.material.color.copy(color);
      }

      // High frequency: jitter/vibration
      if (high > 0.3) {
        beam.group.rotation.x += (Math.random() - 0.5) * high * 0.05;
        beam.group.rotation.z += (Math.random() - 0.5) * high * 0.05;
      }
    }
  }

  /**
   * Update beam colors (called when color settings change)
   */
  updateColors(colors) {
    this.currentColors = colors || this.defaultColors;
    for (let i = 0; i < this.beams.length; i++) {
      if (this.colorMode !== 2) {
        const color = new THREE.Color(this._getBeamColor(i));
        this.beams[i].coreMaterial.uniforms.uColor.value.copy(color);
        this.beams[i].glowMaterial.uniforms.uColor.value.copy(color);
        this.beams[i].glow2Mesh.material.uniforms.uColor.value.copy(color);
        this.beams[i].sourceSprite.material.color.copy(color);
      }
    }
  }

  /**
   * Set beam width and update geometry
   */
  setBeamWidth(width) {
    this.beamWidth = width;
    for (const beam of this.beams) {
      beam.coreMaterial.uniforms.uWidth.value = width;
      beam.glowMaterial.uniforms.uWidth.value = width * 3;
      beam.glow2Mesh.material.uniforms.uWidth.value = width * 3;
    }
  }

  /**
   * Set origin height (0-100) and reposition beams
   */
  setOriginHeight(heightPercent) {
    this.originHeight = heightPercent / 100;
    const spread = 12;
    for (let i = 0; i < this.beams.length; i++) {
      const x = (i / Math.max(1, this.beamCount - 1) - 0.5) * spread;
      const y = 3 + this.originHeight * 5;
      this.beams[i].group.position.set(x, y, 0);
    }
  }

  /**
   * Get beam positions and colors for fog light scattering
   */
  getBeamData() {
    return this.beams.map(beam => ({
      position: beam.group.position,
      rotation: beam.group.rotation,
      color: beam.coreMaterial.uniforms.uColor.value,
      intensity: beam.coreMaterial.uniforms.uIntensity.value
    }));
  }

  dispose() {
    for (const beam of this.beams) {
      beam.coreMesh.geometry.dispose();
      beam.coreMaterial.dispose();
      beam.glowMesh.geometry.dispose();
      beam.glowMaterial.dispose();
      beam.glow2Mesh.geometry.dispose();
      beam.glow2Mesh.material.dispose();
      beam.sourceSprite.material.dispose();
      this.beamGroup.remove(beam.group);
    }
    this.beams = [];
  }
}
