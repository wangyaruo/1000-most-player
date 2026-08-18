function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export class CicadaSoundEngine {
  private context?: AudioContext;
  private masterGain?: GainNode;
  private noiseSource?: AudioBufferSourceNode;
  private noiseGain?: GainNode;
  private bandpass?: BiquadFilterNode;
  private compressor?: DynamicsCompressorNode;
  private pulseGain?: GainNode;
  private isStarted = false;
  private animationFrame?: number;
  private lastPulseTime = 0;

  async start() {
    if (this.isStarted) return;

    this.context = new AudioContext();
    await this.context.resume();

    // Compressor to prevent clipping
    this.compressor = this.context.createDynamicsCompressor();
    this.compressor.threshold.value = -24;
    this.compressor.knee.value = 12;
    this.compressor.ratio.value = 6;
    this.compressor.attack.value = 0.003;
    this.compressor.release.value = 0.15;
    this.compressor.connect(this.context.destination);

    // Master gain
    this.masterGain = this.context.createGain();
    this.masterGain.gain.value = 0;
    this.masterGain.connect(this.compressor);

    // Pulse gain for "guagua" bursts
    this.pulseGain = this.context.createGain();
    this.pulseGain.gain.value = 0;
    this.pulseGain.connect(this.masterGain);

    // Create filtered noise (bamboo friction sound)
    const noiseBuffer = this.createNoiseBuffer();

    // Bandpass filter to shape the "gua" sound
    // Focus on 400-2000Hz range for bamboo friction character
    this.bandpass = this.context.createBiquadFilter();
    this.bandpass.type = 'bandpass';
    this.bandpass.frequency.value = 1200;
    this.bandpass.Q.value = 3;

    this.noiseGain = this.context.createGain();
    this.noiseGain.gain.value = 0.7;

    this.noiseSource = this.context.createBufferSource();
    this.noiseSource.buffer = noiseBuffer;
    this.noiseSource.loop = true;
    this.noiseSource.connect(this.bandpass);
    this.bandpass.connect(this.noiseGain);
    this.noiseGain.connect(this.pulseGain);
    this.noiseSource.start();

    this.isStarted = true;
  }

  private createNoiseBuffer(): AudioBuffer {
    const ctx = this.context!;
    const bufferSize = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = buffer.getChannelData(0);

    // Create brown noise (smoother, more natural than white noise)
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      output[i] = (lastOut + (0.02 * white)) / 1.02;
      lastOut = output[i];
      output[i] *= 3.5; // Boost volume
    }

    return buffer;
  }

  update(speed: number, isMuted: boolean, volume: number) {
    if (!this.context || !this.masterGain || !this.pulseGain || !this.bandpass) return;
    if (isMuted) {
      this.stop();
      return;
    }

    const now = this.context.currentTime;
    const normalized = clamp(Math.abs(speed) / 1500, 0, 1);

    if (normalized < 0.04) {
      // Nearly stopped - fade out
      this.masterGain.gain.setTargetAtTime(0, now, 0.2);
      return;
    }

    // Adjust bandpass center frequency based on speed
    // Lower speed = deeper "gua", higher speed = brighter "gua"
    const centerFreq = lerp(800, 1800, normalized);
    this.bandpass.frequency.setTargetAtTime(centerFreq, now, 0.1);

    // Base volume level
    const baseLevel = lerp(0.25, 0.65, Math.pow(normalized, 0.65)) * volume;
    this.masterGain.gain.setTargetAtTime(baseLevel, now, 0.12);

    // Pulse timing based on speed
    const pulseInterval = lerp(220, 60, normalized); // ms between "gua" sounds

    // Schedule pulses using requestAnimationFrame for better timing
    const schedulePulse = () => {
      if (!this.context || !this.pulseGain) return;

      const currentTime = performance.now();
      if (currentTime - this.lastPulseTime >= pulseInterval) {
        const t = this.context.currentTime;

        // Create "gua" burst envelope
        // Sharp attack (friction starts), medium decay (friction fades)
        this.pulseGain.gain.cancelScheduledValues(t);
        this.pulseGain.gain.setValueAtTime(0.1, t);
        this.pulseGain.gain.linearRampToValueAtTime(1.2, t + 0.008); // Quick attack
        this.pulseGain.gain.exponentialRampToValueAtTime(0.01, t + 0.08); // Decay

        this.lastPulseTime = currentTime;
      }
    };

    // Cancel previous animation frame
    if (this.animationFrame) {
      cancelAnimationFrame(this.animationFrame);
    }

    // Start continuous pulse scheduling
    const animate = () => {
      schedulePulse();
      this.animationFrame = requestAnimationFrame(animate);
    };
    animate();
  }

  stop() {
    if (!this.context || !this.masterGain) return;
    const now = this.context.currentTime;
    this.masterGain.gain.setTargetAtTime(0, now, 0.2);

    if (this.animationFrame) {
      cancelAnimationFrame(this.animationFrame);
      this.animationFrame = undefined;
    }
  }

  dispose() {
    if (this.animationFrame) {
      cancelAnimationFrame(this.animationFrame);
    }
    if (this.noiseSource) this.noiseSource.stop();
    if (this.context) this.context.close();
    this.isStarted = false;
  }
}
