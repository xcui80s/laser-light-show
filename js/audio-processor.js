/**
 * AudioProcessor - Processes raw 128-element audio array from Lively API
 * Extracts frequency bands, applies smoothing, and detects beats.
 */
class AudioProcessor {
  constructor() {
    // Frequency band ranges (indices into 128-element array)
    this.bands = {
      bass:    { start: 0,  end: 15 },
      mid:     { start: 16, end: 63 },
      high:    { start: 64, end: 127 }
    };

    // Smoothed values
    this.smoothBass = 0;
    this.smoothMid = 0;
    this.smoothHigh = 0;
    this.smoothOverall = 0;

    // Beat detection
    this.beatThreshold = 0.35;
    this.beatDecay = 0.98;
    this.beatEnergy = 0;
    this.lastBeatTime = 0;
    this.beatCooldown = 120; // ms between beats
    this.isBeat = false;
    this.beatIntensity = 0;

    // Smoothing factor (higher = smoother, slower response)
    this.smoothUp = 0.3;    // Attack: how fast values rise
    this.smoothDown = 0.08; // Release: how fast values fall

    // Per-band detailed array (for granular effects)
    this.bandValues = new Float32Array(128);

    // Audio sensitivity multiplier
    this.sensitivity = 1.0;
    this.bassMultiplier = 1.0;

    // History for beat detection
    this.energyHistory = [];
    this.historySize = 30;
  }

  /**
   * Process incoming audio data from livelyAudioListener
   * @param {number[]} audioArray - 128-element frequency array (values ~0-1)
   */
  update(audioArray) {
    if (!audioArray || audioArray.length === 0) return;

    const now = performance.now();

    // Store raw band values with sensitivity
    for (let i = 0; i < Math.min(audioArray.length, 128); i++) {
      const target = Math.max(0, audioArray[i]) * this.sensitivity;
      const current = this.bandValues[i];
      // Asymmetric smoothing: fast attack, slow release
      if (target > current) {
        this.bandValues[i] = current + (target - current) * this.smoothUp;
      } else {
        this.bandValues[i] = current + (target - current) * this.smoothDown;
      }
    }

    // Calculate band averages
    const rawBass = this._bandAverage(this.bands.bass) * this.bassMultiplier;
    const rawMid = this._bandAverage(this.bands.mid);
    const rawHigh = this._bandAverage(this.bands.high);
    const rawOverall = (rawBass * 0.5 + rawMid * 0.3 + rawHigh * 0.2);

    // Apply asymmetric smoothing to band averages
    this.smoothBass = this._asymSmooth(this.smoothBass, rawBass);
    this.smoothMid = this._asymSmooth(this.smoothMid, rawMid);
    this.smoothHigh = this._asymSmooth(this.smoothHigh, rawHigh);
    this.smoothOverall = this._asymSmooth(this.smoothOverall, rawOverall);

    // Beat detection using energy flux
    this._detectBeat(rawBass, now);
  }

  _bandAverage(band) {
    let sum = 0;
    const count = band.end - band.start + 1;
    for (let i = band.start; i <= band.end; i++) {
      sum += this.bandValues[i];
    }
    return sum / count;
  }

  _asymSmooth(current, target) {
    const factor = target > current ? this.smoothUp : this.smoothDown;
    return current + (target - current) * factor;
  }

  _detectBeat(currentEnergy, now) {
    // Maintain energy history
    this.energyHistory.push(currentEnergy);
    if (this.energyHistory.length > this.historySize) {
      this.energyHistory.shift();
    }

    // Calculate average energy
    const avgEnergy = this.energyHistory.reduce((a, b) => a + b, 0) / this.energyHistory.length;

    // Beat detected when current energy significantly exceeds average
    const energyDiff = currentEnergy - avgEnergy;
    
    this.isBeat = false;
    if (energyDiff > this.beatThreshold && (now - this.lastBeatTime) > this.beatCooldown) {
      this.isBeat = true;
      this.beatIntensity = Math.min(1, energyDiff * 3);
      this.lastBeatTime = now;
      this.beatEnergy = 1.0;
    }

    // Decay beat energy
    this.beatEnergy *= this.beatDecay;
    if (this.beatEnergy < 0.01) this.beatEnergy = 0;
  }

  /**
   * Get a value for a specific frequency index (0-127), smoothed
   */
  getFrequency(index) {
    return this.bandValues[Math.min(127, Math.max(0, index))];
  }

  /**
   * Get bass energy (0-1+)
   */
  getBass() {
    return this.smoothBass;
  }

  /**
   * Get mid energy (0-1+)
   */
  getMid() {
    return this.smoothMid;
  }

  /**
   * Get high energy (0-1+)
   */
  getHigh() {
    return this.smoothHigh;
  }

  /**
   * Get overall energy (0-1+)
   */
  getOverall() {
    return this.smoothOverall;
  }

  /**
   * Returns true for one frame when a beat is detected
   */
  isBeatDetected() {
    return this.isBeat;
  }

  /**
   * Returns decaying beat energy (1 at beat, decays to 0)
   */
  getBeatEnergy() {
    return this.beatEnergy;
  }

  /**
   * Set audio sensitivity
   */
  setSensitivity(value) {
    this.sensitivity = value;
  }

  /**
   * Set bass response multiplier
   */
  setBassResponse(value) {
    this.bassMultiplier = value;
  }
}
