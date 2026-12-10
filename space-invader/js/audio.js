/**
 * Web Audio API 纯代码合成音频与心跳节拍系统
 */
export const AudioSys = (() => {
    let ctx = null;
    let muted = false;
    let beatIndex = 0;
    const BEAT_FREQS = [87.31, 77.78, 69.30, 65.41];
  
    function ensureContext() {
      if (!ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) ctx = new AudioCtx();
      }
      if (ctx && ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      return ctx;
    }
  
    function playTone({ freq, endFreq = null, type = 'sine', duration = 0.1, volume = 0.15, delay = 0 }) {
      if (muted) return;
      const audioCtx = ensureContext();
      if (!audioCtx) return;
  
      const now = audioCtx.currentTime + delay;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
  
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
      }
  
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(volume, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);
  
      osc.connect(gain);
      gain.connect(audioCtx.destination);
  
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }
  
    return {
      init() { ensureContext(); },
      setMuted(isMuted) { muted = isMuted; },
      isMuted() { return muted; },
      resetBeat() { beatIndex = 0; },
      playMarchBeat() {
        const freq = BEAT_FREQS[beatIndex % BEAT_FREQS.length];
        beatIndex++;
        playTone({ freq, endFreq: freq * 0.85, type: 'triangle', duration: 0.09, volume: 0.16 });
      },
      playShoot(isSpread = false) {
        playTone({ freq: isSpread ? 980 : 860, endFreq: 320, type: 'sine', duration: 0.11, volume: 0.12 });
        if (isSpread) {
          playTone({ freq: 1220, endFreq: 480, type: 'triangle', duration: 0.09, volume: 0.08 });
        }
      },
      playEnemyPop(pitchBoost = 0) {
        const base = 420 + pitchBoost * 45;
        playTone({ freq: base, endFreq: base * 1.65, type: 'sine', duration: 0.09, volume: 0.15 });
      },
      playBlockChip() {
        playTone({ freq: 220, endFreq: 95, type: 'square', duration: 0.06, volume: 0.07 });
      },
      playUfoWarble() {
        playTone({ freq: 660, endFreq: 880, type: 'sine', duration: 0.12, volume: 0.09 });
        playTone({ freq: 880, endFreq: 660, type: 'sine', duration: 0.12, volume: 0.09, delay: 0.12 });
      },
      playUfoHit() {
        [523.25, 659.25, 783.99, 1046.5].forEach((n, idx) => {
          playTone({ freq: n, type: 'triangle', duration: 0.11, volume: 0.15, delay: idx * 0.06 });
        });
      },
      playPowerup() {
        [587.33, 880, 1174.66].forEach((n, idx) => {
          playTone({ freq: n, type: 'sine', duration: 0.12, volume: 0.15, delay: idx * 0.055 });
        });
      },
      playPlayerHit() {
        playTone({ freq: 260, endFreq: 65, type: 'sawtooth', duration: 0.34, volume: 0.18 });
        playTone({ freq: 190, endFreq: 52, type: 'triangle', duration: 0.38, volume: 0.16 });
      },
      playWaveClear() {
        [
          { f: 523.25, d: 0.11, t: 0.00 },
          { f: 659.25, d: 0.11, t: 0.11 },
          { f: 783.99, d: 0.11, t: 0.22 },
          { f: 1046.5, d: 0.26, t: 0.33 },
        ].forEach((m) => {
          playTone({ freq: m.f, type: 'triangle', duration: m.d, volume: 0.16, delay: m.t });
        });
      },
      playGameOver() {
        [440, 392, 349.23, 293.66, 261.63].forEach((n, idx) => {
          playTone({ freq: n, type: 'triangle', duration: 0.18, volume: 0.14, delay: idx * 0.14 });
        });
      },
    };
  })();