/**
 * Controls desktop speaker music playback.
 * Set `SPEAKER_AUDIO_URL` (e.g. '/audio/track.mp3') once you provide your own track.
 * Until then, plays a gentle warm lo-fi ambient chord pad via Web Audio API.
 */
export const SPEAKER_AUDIO_URL = '';

export class SpeakerAudioController {
  private audioEl: HTMLAudioElement | null = null;
  private audioCtx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private oscs: OscillatorNode[] = [];
  private playing = false;

  isPlaying() {
    return this.playing;
  }

  toggle(): boolean {
    if (this.playing) {
      this.stop();
    } else {
      this.play();
    }
    return this.playing;
  }

  play() {
    if (this.playing) return;
    this.playing = true;

    if (SPEAKER_AUDIO_URL) {
      if (!this.audioEl) {
        this.audioEl = new Audio();
        this.audioEl.preload = 'none';
        this.audioEl.src = SPEAKER_AUDIO_URL;
        this.audioEl.loop = true;
        this.audioEl.volume = 0.55;
      }
      this.audioEl.play().catch(() => {
        this.playing = false;
      });
      return;
    }

    if (typeof window === 'undefined') return;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, ctx.currentTime);
    master.gain.exponentialRampToValueAtTime(0.06, ctx.currentTime + 0.6);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(620, ctx.currentTime);
    filter.connect(master);
    master.connect(ctx.destination);

    // Warm Fmaj7 ambient pad (F3, A3, C4, E4)
    const freqs = [174.61, 220.0, 261.63, 329.63];
    const oscs = freqs.map((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(f, ctx.currentTime);
      osc.detune.setValueAtTime((idx - 1.5) * 4, ctx.currentTime);
      osc.connect(filter);
      osc.start();
      return osc;
    });

    this.audioCtx = ctx;
    this.masterGain = master;
    this.oscs = oscs;
  }

  stop() {
    this.playing = false;
    if (this.audioEl) {
      this.audioEl.pause();
    }
    if (this.audioCtx && this.masterGain) {
      const ctx = this.audioCtx;
      const gain = this.masterGain;
      const oscs = this.oscs;
      try {
        gain.gain.setValueAtTime(gain.gain.value, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.25);
        window.setTimeout(() => {
          oscs.forEach((o) => {
            try {
              o.stop();
            } catch {
              // ignore
            }
          });
          ctx.close().catch(() => {});
        }, 280);
      } catch {
        ctx.close().catch(() => {});
      }
    }
    this.audioCtx = null;
    this.masterGain = null;
    this.oscs = [];
  }

  dispose() {
    this.stop();
    if (this.audioEl) {
      this.audioEl.src = '';
      this.audioEl = null;
    }
  }
}
