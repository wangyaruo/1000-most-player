// 竹知了声音引擎：模拟松香线摩擦竹膜的"哇哇"声

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export class CicadaSoundEngine {
  private context?: AudioContext;
  private masterGain?: GainNode;
  private oscillator1?: OscillatorNode;
  private oscillator2?: OscillatorNode;
  private noiseSource?: AudioBufferSourceNode;
  private noiseGain?: GainNode;
  private filter?: BiquadFilterNode;
  private compressor?: DynamicsCompressorNode;
  private lfoGain?: GainNode;
  private lfo?: OscillatorNode;
  private isStarted = false;

  async start() {
    if (this.isStarted) return;

    this.context = new AudioContext();
    await this.context.resume();

    // 压缩器防止削波
    this.compressor = this.context.createDynamicsCompressor();
    this.compressor.threshold.value = -18;
    this.compressor.knee.value = 8;
    this.compressor.ratio.value = 6;
    this.compressor.attack.value = 0.003;
    this.compressor.release.value = 0.15;
    this.compressor.connect(this.context.destination);

    // 主增益
    this.masterGain = this.context.createGain();
    this.masterGain.gain.value = 0;
    this.masterGain.connect(this.compressor);

    // LFO（低频振荡器）用于调制音量，产生"哇哇"的脉冲感
    this.lfoGain = this.context.createGain();
    this.lfoGain.gain.value = 0;
    this.lfoGain.connect(this.masterGain);

    this.lfo = this.context.createOscillator();
    this.lfo.type = 'sine';
    this.lfo.frequency.value = 5; // 初始频率
    this.lfo.connect(this.lfoGain.gain);
    this.lfo.start();

    // 带通滤波器，塑造"哇"的音色
    this.filter = this.context.createBiquadFilter();
    this.filter.type = 'bandpass';
    this.filter.frequency.value = 800;
    this.filter.Q.value = 4;
    this.filter.connect(this.lfoGain);

    // 噪声源（模拟摩擦质感）
    const noiseBuffer = this.createNoiseBuffer();
    this.noiseGain = this.context.createGain();
    this.noiseGain.gain.value = 0.4;

    this.noiseSource = this.context.createBufferSource();
    this.noiseSource.buffer = noiseBuffer;
    this.noiseSource.loop = true;
    this.noiseSource.connect(this.noiseGain);
    this.noiseGain.connect(this.filter);
    this.noiseSource.start();

    // 双振荡器叠加（产生谐波丰富的"哇"声）
    this.oscillator1 = this.context.createOscillator();
    this.oscillator1.type = 'sawtooth';
    this.oscillator1.frequency.value = 200;
    const osc1Gain = this.context.createGain();
    osc1Gain.gain.value = 0.2;
    this.oscillator1.connect(osc1Gain);
    osc1Gain.connect(this.filter);
    this.oscillator1.start();

    this.oscillator2 = this.context.createOscillator();
    this.oscillator2.type = 'square';
    this.oscillator2.frequency.value = 203; // 微调产生拍频
    const osc2Gain = this.context.createGain();
    osc2Gain.gain.value = 0.15;
    this.oscillator2.connect(osc2Gain);
    osc2Gain.connect(this.filter);
    this.oscillator2.start();

    this.isStarted = true;
  }

  private createNoiseBuffer(): AudioBuffer {
    const ctx = this.context!;
    const bufferSize = ctx.sampleRate * 4;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = buffer.getChannelData(0);

    // 褐噪声（更柔和自然）
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      output[i] = (lastOut + 0.02 * white) / 1.02;
      lastOut = output[i];
      output[i] *= 3;
    }

    return buffer;
  }

  update(omega: number, isMuted: boolean, volume: number) {
    if (!this.context || !this.masterGain || !this.lfo || !this.filter) return;
    if (isMuted) {
      this.stop();
      return;
    }

    const now = this.context.currentTime;

    // 转速归一化（基于圈/秒）
    const rpm = omega / (2 * Math.PI); // 圈/秒
    const normalized = clamp(rpm / 3, 0, 1); // 最大3圈/秒

    // 发声阈值：低于1.1圈/秒不发声
    if (rpm < 1.1) {
      this.masterGain.gain.setTargetAtTime(0, now, 0.2);
      return;
    }

    // 音量：转速越快越响
    const baseVolume = lerp(0.2, 0.7, Math.pow(normalized, 0.7)) * volume;
    this.masterGain.gain.setTargetAtTime(baseVolume, now, 0.1);

    // LFO频率：转速越快，"哇"的频率越高
    const lfoFreq = lerp(3, 15, normalized);
    this.lfo.frequency.setTargetAtTime(lfoFreq, now, 0.08);

    // 滤波器中心频率：转速越快，音调越高
    const filterFreq = lerp(600, 1400, normalized);
    this.filter.frequency.setTargetAtTime(filterFreq, now, 0.1);

    // 振荡器频率随转速变化
    if (this.oscillator1 && this.oscillator2) {
      const baseFreq = lerp(180, 350, normalized);
      this.oscillator1.frequency.setTargetAtTime(baseFreq, now, 0.08);
      this.oscillator2.frequency.setTargetAtTime(baseFreq + 3, now, 0.08);
    }

    // LFO增益：调制深度
    if (this.lfoGain) {
      const lfoDepth = lerp(0.3, 0.8, normalized);
      this.lfoGain.gain.value = lfoDepth;
    }
  }

  stop() {
    if (!this.context || !this.masterGain) return;
    const now = this.context.currentTime;
    this.masterGain.gain.setTargetAtTime(0, now, 0.25);
  }

  dispose() {
    if (this.lfo) this.lfo.stop();
    if (this.oscillator1) this.oscillator1.stop();
    if (this.oscillator2) this.oscillator2.stop();
    if (this.noiseSource) this.noiseSource.stop();
    if (this.context) this.context.close();
    this.isStarted = false;
  }
}
