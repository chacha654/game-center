/**
 * Web Audio API 太空音效合成器（零外部音频依赖）
 */
class SpaceSoundFX {
    constructor() {
      this.enabled = true;
      this.ctx = null;
    }
  
    init() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) this.ctx = new AudioCtx();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
    }
  
    // 选中方块清脆提示音
    playSelect() {
      if (!this.enabled) return;
      this.init();
      if (!this.ctx) return;
  
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(580, now);
      osc.frequency.exponentialRampToValueAtTime(920, now + 0.08);
  
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
  
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.09);
    }
  
    // 匹配失败低沉提示音
    playError() {
      if (!this.enabled) return;
      this.init();
      if (!this.ctx) return;
  
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.linearRampToValueAtTime(140, now + 0.14);
  
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
  
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.15);
    }
  
    // 闪电消除电流声 + 能量和弦
    playLightningMatch(combo = 1) {
      if (!this.enabled) return;
      this.init();
      if (!this.ctx) return;
  
      const now = this.ctx.currentTime;
  
      // 1) 高频电流滋滋声 (锯齿波快速频率调制)
      const zapOsc = this.ctx.createOscillator();
      const zapGain = this.ctx.createGain();
      zapOsc.type = 'sawtooth';
      const baseFreq = 650 + Math.min(combo * 55, 500);
      zapOsc.frequency.setValueAtTime(baseFreq, now);
      zapOsc.frequency.exponentialRampToValueAtTime(baseFreq * 2.1, now + 0.12);
      zapOsc.frequency.exponentialRampToValueAtTime(320, now + 0.28);
  
      zapGain.gain.setValueAtTime(0.16, now);
      zapGain.gain.exponentialRampToValueAtTime(0.001, now + 0.29);
  
      zapOsc.connect(zapGain);
      zapGain.connect(this.ctx.destination);
      zapOsc.start(now);
      zapOsc.stop(now + 0.29);
  
      // 2) 能量清脆谐波
      const chimeOsc = this.ctx.createOscillator();
      const chimeGain = this.ctx.createGain();
      chimeOsc.type = 'sine';
      chimeOsc.frequency.setValueAtTime(880 + Math.min(combo * 65, 600), now + 0.04);
      chimeOsc.frequency.exponentialRampToValueAtTime(1480 + Math.min(combo * 80, 700), now + 0.25);
  
      chimeGain.gain.setValueAtTime(0.14, now + 0.04);
      chimeGain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
  
      chimeOsc.connect(chimeGain);
      chimeGain.connect(this.ctx.destination);
      chimeOsc.start(now + 0.04);
      chimeOsc.stop(now + 0.26);
    }
  
    // 提示与洗牌音效
    playUtility() {
      if (!this.enabled) return;
      this.init();
      if (!this.ctx) return;
  
      const now = this.ctx.currentTime;
      [523.25, 659.25, 783.99].forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.06);
        gain.gain.setValueAtTime(0.12, now + idx * 0.06);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.06 + 0.15);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now + idx * 0.06);
        osc.stop(now + idx * 0.06 + 0.16);
      });
    }
  
    // 过关胜利号角
    playVictory() {
      if (!this.enabled) return;
      this.init();
      if (!this.ctx) return;
  
      const now = this.ctx.currentTime;
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
      notes.forEach((freq, i) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + i * 0.09);
        gain.gain.setValueAtTime(0.18, now + i * 0.09);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.09 + 0.35);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now + i * 0.09);
        osc.stop(now + i * 0.09 + 0.36);
      });
    }
  }
  
  export const soundFX = new SpaceSoundFX();