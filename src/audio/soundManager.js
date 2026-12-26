/**
 * Web Audio API 清爽扁平音效系統（不依賴外部音檔、零載入失敗風險）
 */
const STORAGE_KEY_AUDIO = 'tongzhou_audio_prefs_v1';

class SoundManager {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.bgmEnabled = false;
    this.bgmTimer = null;
    this.loadPrefs();
  }

  loadPrefs() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_AUDIO);
      if (raw) {
        const parsed = JSON.parse(raw);
        this.muted = Boolean(parsed.muted);
        this.bgmEnabled = false; // 規格第8章：BGM 預設關，不自動播放
      }
    } catch {
      // ignore
    }
  }

  savePrefs() {
    try {
      localStorage.setItem(STORAGE_KEY_AUDIO, JSON.stringify({ muted: this.muted }));
    } catch {
      // ignore
    }
  }

  ensureContext() {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  playTone(freq, duration = 0.14, type = 'sine', volume = 0.12, delay = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playCorrect() {
    this.playTone(587.33, 0.12, 'triangle', 0.14, 0);
    this.playTone(880, 0.2, 'triangle', 0.14, 0.09);
  }

  playWrong() {
    this.playTone(293.66, 0.16, 'sine', 0.12, 0);
    this.playTone(220, 0.24, 'sine', 0.12, 0.12);
  }

  playSplit() {
    this.playTone(523.25, 0.1, 'sine', 0.12, 0);
    this.playTone(659.25, 0.16, 'sine', 0.12, 0.08);
  }

  playRescue() {
    this.playTone(523.25, 0.1, 'triangle', 0.13, 0);
    this.playTone(659.25, 0.1, 'triangle', 0.13, 0.08);
    this.playTone(783.99, 0.2, 'triangle', 0.14, 0.16);
  }

  playSkill() {
    this.playTone(196, 0.22, 'sawtooth', 0.07, 0);
    this.playTone(174.61, 0.28, 'sawtooth', 0.07, 0.14);
  }

  playWin() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
      this.playTone(f, 0.24, 'triangle', 0.14, idx * 0.1);
    });
  }

  playLose() {
    [392, 349.23, 329.63, 261.63].forEach((f, idx) => {
      this.playTone(f, 0.24, 'sine', 0.11, idx * 0.13);
    });
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.muted) {
      this.stopBgm();
    }
    this.savePrefs();
    return this.muted;
  }

  toggleBgm() {
    this.bgmEnabled = !this.bgmEnabled;
    if (this.bgmEnabled && !this.muted) {
      this.startBgm();
    } else {
      this.stopBgm();
    }
    return this.bgmEnabled;
  }

  startBgm() {
    this.stopBgm();
    const notes = [261.63, 329.63, 392.0, 329.63, 293.66, 349.23, 392.0, 329.63];
    let step = 0;
    this.bgmTimer = setInterval(() => {
      if (!this.bgmEnabled || this.muted) return;
      this.playTone(notes[step % notes.length], 0.45, 'sine', 0.035, 0);
      step += 1;
    }, 650);
  }

  stopBgm() {
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }
}

export const soundManager = new SoundManager();
