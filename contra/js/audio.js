// audio.js - 复古 8-Bit Web Audio API 音效与 FC《魂斗罗》第一关 Jungle 风格 BGM 合成器

export class RetroAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.bgmTimer = null;
    this.bgmStep = 0;

    // 频率表（Hz）
    const N = {
      _: 0,
      B2: 123.47,
      C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.00, A3: 220.00, B3: 246.94,
      C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.00, A4: 440.00, B4: 493.88,
      C5: 523.25, D5: 587.33, E5: 659.25, G5: 783.99
    };

    // 每个元素为 [主旋律音符, 低音音符, 步进时长倍数(1 = 16分音符基准)]
    // 保留经典 E 调/Am 色彩与丛林跃动感，加入长短时值对比
    this.bgmPattern = [
      // 前奏/起手切分动机
      [N.E4, N.A3, 1.5], [N._,  N.E3, 0.5], [N.E4, N.A3, 1], [N.G4, N.E3, 1],
      [N.A4, N.A3, 1.5], [N._,  N.E3, 0.5], [N.G4, N.A3, 1], [N.E4, N.E3, 1],

      [N.D4, N.G3, 1.5], [N._,  N.D3, 0.5], [N.D4, N.G3, 1], [N.E4, N.D3, 1],
      [N.G4, N.G3, 2],   [N.E4, N.D3, 1], [N._,  N.G3, 1],

      // 主题推进句
      [N.E4, N.A3, 1.5], [N._,  N.E3, 0.5], [N.E4, N.A3, 1], [N.G4, N.E3, 1],
      [N.A4, N.A3, 1],   [N.B4, N.E3, 1], [N.C5, N.A3, 1], [N.D5, N.E3, 1],

      [N.B4, N.E3, 1],   [N.A4, N.E3, 1], [N.G4, N.B3, 1], [N.E4, N.E3, 1],
      [N.D4, N.D3, 1.5], [N._,  N.A3, 0.5], [N.B3, N.G3, 2],

      // 副歌/高潮跃动段
      [N.C5, N.C3, 1],   [N.C5, N.G3, 1], [N.B4, N.C3, 1], [N.A4, N.G3, 1],
      [N.G4, N.G3, 1.5], [N.A4, N.D3, 0.5], [N.G4, N.G3, 2],

      [N.E4, N.A3, 1],   [N.G4, N.E3, 1], [N.A4, N.A3, 1], [N.C5, N.E3, 1],
      [N.B4, N.E3, 1.5], [N.G4, N.B3, 0.5], [N.A4, N.A3, 2]
    ];

    // 基准 16 分音符时长（ms），约 145 BPM 左右的紧凑街机节奏感
    this.sixteenthMs = 105;
  }

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  playTone(freq, type, duration, vol = 0.12, slideFreq = null) {
    if (this.muted || !this.ctx || freq <= 0) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideFreq) {
        osc.frequency.exponentialRampToValueAtTime(slideFreq, now + duration);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.01);
    } catch (e) {}
  }

  playNoise(duration, vol = 0.18, highpassFreq = 0) {
    if (this.muted || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const bufferSize = Math.max(1, Math.floor(this.ctx.sampleRate * duration));
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;

      let lastNode = noise;
      if (highpassFreq > 0) {
        const hp = this.ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.setValueAtTime(highpassFreq, now);
        noise.connect(hp);
        lastNode = hp;
      }

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(highpassFreq > 0 ? 4500 : 900, now);
      filter.frequency.linearRampToValueAtTime(highpassFreq > 0 ? 1200 : 140, now + duration);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      lastNode.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      noise.start(now);
    } catch (e) {}
  }

  shoot(weapon) {
    if (weapon === 'L') {
      this.playTone(1100, 'sawtooth', 0.12, 0.1, 220);
    } else if (weapon === 'S') {
      this.playTone(520, 'square', 0.09, 0.11, 140);
      this.playNoise(0.06, 0.08);
    } else {
      this.playTone(680, 'square', 0.07, 0.09, 180);
    }
  }

  jump() {
    this.playTone(180, 'square', 0.13, 0.09, 440);
  }

  powerup() {
    const notes = [523, 659, 784, 1046];
    notes.forEach((n, idx) => {
      setTimeout(() => this.playTone(n, 'square', 0.08, 0.12), idx * 55);
    });
  }

  explosion(big = false) {
    this.playNoise(big ? 0.55 : 0.24, big ? 0.25 : 0.16);
    this.playTone(big ? 110 : 150, 'sawtooth', big ? 0.45 : 0.18, 0.14, 35);
  }

  playerDeath() {
    this.playNoise(0.4, 0.22);
    this.playTone(320, 'sawtooth', 0.45, 0.16, 55);
  }

  stageClear() {
    const fanfare = [
      { f: 330, d: 0.12, t: 0 },
      { f: 392, d: 0.12, t: 130 },
      { f: 659, d: 0.12, t: 260 },
      { f: 523, d: 0.12, t: 390 },
      { f: 587, d: 0.12, t: 520 },
      { f: 784, d: 0.45, t: 650 }
    ];
    fanfare.forEach(n => {
      setTimeout(() => this.playTone(n.f, 'square', n.d, 0.14), n.t);
    });
  }

  scheduleNextBgmStep() {
    if (!this.bgmTimer) return;
    const [mel, bass, mult] = this.bgmPattern[this.bgmStep % this.bgmPattern.length];
    const stepDurationSec = (this.sixteenthMs * mult) / 1000;

    if (!this.muted && this.ctx && this.ctx.state === 'running') {
      // 主旋律：略留一点呼吸感，避免连音糊成一片
      if (mel > 0) {
        this.playTone(mel, 'square', Math.max(0.06, stepDurationSec * 0.78), 0.042);
      }
      // 低音：用三角波稳住底部律动
      if (bass > 0) {
        this.playTone(bass, 'triangle', Math.max(0.08, stepDurationSec * 0.92), 0.065);
      }
      // 轻巧高频军鼓/踩镲点缀，增强丛林行进感
      if (this.bgmStep % 2 === 1) {
        this.playNoise(0.025, 0.014, 3200);
      }
    }

    this.bgmStep++;
    this.bgmTimer = setTimeout(() => this.scheduleNextBgmStep(), this.sixteenthMs * mult);
  }

  startBgm() {
    this.stopBgm();
    this.bgmStep = 0;
    this.bgmTimer = setTimeout(() => this.scheduleNextBgmStep(), 0);
  }

  stopBgm() {
    if (this.bgmTimer) {
      clearTimeout(this.bgmTimer);
      this.bgmTimer = null;
    }
  }
}

export const audio = new RetroAudio();