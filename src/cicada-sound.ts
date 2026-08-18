function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export class CicadaSoundEngine {
  private context?: AudioContext;
  private masterGain?: GainNode;
  private carrier1?: OscillatorNode;
  private carrier2?: OscillatorNode;
  private noiseSource?: AudioBufferSourceNode;
  private noiseGain?: GainNode;
  private lfoGain?: GainNode;
  private lfo?: OscillatorNode;
  private compressor?: DynamicsCompressorNode;
  private bandpass?: BiquadFilterNode;
  private isStarted = false;

  async start() {
    if (this.isStarted) return;

    this.context = new AudioContext();
    await this.context.resume();

    // Compressor to prevent clipping
    this.compressor = this.context.createDynamicsCompressor();
    this.compressor.threshold.value = -24;
    this.compressor.knee.value = 12;
    this.compressor.ratio.value = 8;
    this.compressor.attack.value = 0.003;
    this.compressor.release.value = 0.15;
    this.compressor.connect(this.context.destination);

    // Master gain
    this.masterGain = this.context.createGain();
    this.masterGain.gain.value = 0;
    this.masterGain.connect(this.compressor);

    // LFO for roughness
    this.lfo = this.context.createOscillator();
    this.lfo.frequency.value = 25;
    this.lfoGain = this.context.createGain();
    this.lfoGain.gain.value = 0.1;
    this.lfo.connect(this.lfoGain);
    this.lfoGain.connect(this.masterGain.gain);
    this.lfo.start();

    // Carrier 1 (main)
    this.carrier1 = this.context.createOscillator();
    this.carrier1.type = 'sawtooth';
    this.carrier1.frequency.value = 4200;
    this.carrier1.connect(this.masterGain);
    this.carrier1.start();

    // Carrier 2 (harmonic)
    this.carrier2 = this.context.createOscillator();
    this.carrier2.type = 'square';
    this.carrier2.frequency.value = 4800;
    const carrier2Gain = this.context.createGain();
    carrier2Gain.gain.value = 0.3;
    this.carrier2.connect(carrier2Gain);
    carrier2Gain.connect(this.masterGain);
    this.carrier2.start();

    // Noise for texture
    const noiseBuffer = this.createNoiseBuffer();
    this.bandpass = this.context.createBiquadFilter();
    this.bandpass.type = 'bandpass';
    this.bandpass.frequency.value = 6500;
    this.bandpass.Q.value = 1.2;

    this.noiseGain = this.context.createGain();
    this.noiseGain.gain.value = 0;

    this.noiseSource = this.context.createBufferSource();
    this.noiseSource.buffer = noiseBuffer;
    this.noiseSource.loop = true;
    this.noiseSource.connect(this.bandpass);
    this.bandpass.connect(this.noiseGain);
    this.noiseGain.connect(this.masterGain);
    this.noiseSource.start();

    this.isStarted = true;
  }

  private createNoiseBuffer(): AudioBuffer {
    const ctx = this.context!;
    const bufferSize = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = buffer.getChannelData(0);

    for (let i = 0; i < bufferSize; i++) {
      output[i] = Math.random() * 2 - 1;
    }

    return buffer;
  }

  update(speed: number, isMuted: boolean, volume: number) {
    if (!this.context || !this.masterGain || !this.carrier1 || !this.carrier2) return;
    if (isMuted) {
      this.stop();
      return;
    }

    const now = this.context.currentTime;
    const normalized = clamp(Math.abs(speed) / 1200, 0, 1);

    // Frequency mapping
    const pitch1 = lerp(3800, 5600, normalized);
    const pitch2 = lerp(4400, 6200, normalized);

    // Volume mapping with exponential curve
    const level = lerp(0.02, 0.22, Math.pow(normalized, 0.7)) * volume;

    // Roughness (LFO amount)
    const roughness = lerp(0.06, 0.28, normalized);

    // LFO frequency variation
    const lfoFreq = lerp(18, 35, normalized);

    this.carrier1.frequency.setTargetAtTime(pitch1, now, 0.04);
    this.carrier2.frequency.setTargetAtTime(pitch2, now, 0.04);
    this.masterGain.gain.setTargetAtTime(level, now, 0.05);

    if (this.lfo && this.lfoGain) {
      this.lfo.frequency.setTargetAtTime(lfoFreq, now, 0.08);
      this.lfoGain.gain.setTargetAtTime(level * roughness, now, 0.06);
    }

    if (this.noiseGain) {
      const noiseAmount = lerp(0, 0.08, normalized) * volume;
      this.noiseGain.gain.setTargetAtTime(noiseAmount, now, 0.05);
    }
  }

  stop() {
    if (!this.context || !this.masterGain) return;
    const now = this.context.currentTime;
    this.masterGain.gain.setTargetAtTime(0, now, 0.12);
  }

  dispose() {
    if (this.carrier1) this.carrier1.stop();
    if (this.carrier2) this.carrier2.stop();
    if (this.lfo) this.lfo.stop();
    if (this.noiseSource) this.noiseSource.stop();
    if (this.context) this.context.close();
    this.isStarted = false;
  }
}
