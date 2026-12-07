import { NoiseChannelId, NoiseChannelState } from '../types/models';

interface ActiveChannelNodes {
  gain: GainNode;
  cleanup: () => void;
}

class WebAudioEngine {
  private ctx: AudioContext | null = null;
  private activeChannels = new Map<NoiseChannelId, ActiveChannelNodes>();
  private noiseBuffers = new Map<'white' | 'pink' | 'brown', AudioBuffer>();

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {
        // Autoplay restriction before user gesture; handled gracefully
      });
    }
    return this.ctx;
  }

  private getNoiseBuffer(ctx: AudioContext, kind: 'white' | 'pink' | 'brown'): AudioBuffer {
    const cached = this.noiseBuffers.get(kind);
    if (cached) return cached;

    const bufferSize = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    if (kind === 'white') {
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * 0.4;
      }
    } else if (kind === 'pink') {
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.969 * b2 + white * 0.153852;
        b3 = 0.8665 * b3 + white * 0.3104856;
        b4 = 0.55 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.016898;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.06;
        b6 = white * 0.115926;
      }
    } else {
      let lastOut = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        lastOut = (lastOut + 0.02 * white) / 1.02;
        data[i] = lastOut * 1.8;
      }
    }

    this.noiseBuffers.set(kind, buffer);
    return buffer;
  }

  private createChannelNodes(ctx: AudioContext, id: NoiseChannelId, volume: number): ActiveChannelNodes {
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(Math.max(0, Math.min(1, volume)), ctx.currentTime);
    masterGain.connect(ctx.destination);

    const stopCallbacks: Array<() => void> = [];

    const createLoopingSource = (kind: 'white' | 'pink' | 'brown') => {
      const src = ctx.createBufferSource();
      src.buffer = this.getNoiseBuffer(ctx, kind);
      src.loop = true;
      src.start();
      stopCallbacks.push(() => {
        try {
          src.stop();
          src.disconnect();
        } catch {
          // ignore already stopped
        }
      });
      return src;
    };

    if (id === 'white' || id === 'pink' || id === 'brown') {
      const src = createLoopingSource(id);
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = id === 'white' ? 5000 : id === 'pink' ? 2800 : 900;
      src.connect(filter);
      filter.connect(masterGain);
    } else if (id === 'rain') {
      const src = createLoopingSource('pink');
      const highpass = ctx.createBiquadFilter();
      highpass.type = 'highpass';
      highpass.frequency.value = 650;
      const lowpass = ctx.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.value = 4200;
      src.connect(highpass);
      highpass.connect(lowpass);
      lowpass.connect(masterGain);
    } else if (id === 'waves') {
      const src = createLoopingSource('brown');
      const lowpass = ctx.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.value = 700;

      const waveGain = ctx.createGain();
      waveGain.gain.value = 0.55;

      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 0.12; // ~8.3s gentle ocean swell
      const lfoDepth = ctx.createGain();
      lfoDepth.gain.value = 0.35;
      lfo.connect(lfoDepth);
      lfoDepth.connect(waveGain.gain);
      lfo.start();

      stopCallbacks.push(() => {
        try {
          lfo.stop();
          lfo.disconnect();
        } catch {
          // ignore
        }
      });

      src.connect(lowpass);
      lowpass.connect(waveGain);
      waveGain.connect(masterGain);
    } else {
      // wind: gentle modulated pink noise
      const src = createLoopingSource('pink');
      const bandpass = ctx.createBiquadFilter();
      bandpass.type = 'bandpass';
      bandpass.frequency.value = 420;
      bandpass.Q.value = 1.4;

      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 0.18;
      const lfoDepth = ctx.createGain();
      lfoDepth.gain.value = 180;
      lfo.connect(lfoDepth);
      lfoDepth.connect(bandpass.frequency);
      lfo.start();

      stopCallbacks.push(() => {
        try {
          lfo.stop();
          lfo.disconnect();
        } catch {
          // ignore
        }
      });

      src.connect(bandpass);
      bandpass.connect(masterGain);
    }

    return {
      gain: masterGain,
      cleanup: () => {
        stopCallbacks.forEach((fn) => fn());
        masterGain.disconnect();
      },
    };
  }

  syncChannels(channels: NoiseChannelState[], masterMuted = false): void {
    const anyEnabled = !masterMuted && channels.some((c) => c.enabled && c.volume > 0);
    if (!anyEnabled && this.activeChannels.size === 0) {
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx) return;

    for (const ch of channels) {
      const shouldPlay = !masterMuted && ch.enabled && ch.volume > 0;
      const existing = this.activeChannels.get(ch.id);

      if (shouldPlay) {
        if (existing) {
          existing.gain.gain.setTargetAtTime(ch.volume, ctx.currentTime, 0.05);
        } else {
          const nodes = this.createChannelNodes(ctx, ch.id, ch.volume);
          this.activeChannels.set(ch.id, nodes);
        }
      } else if (existing) {
        existing.cleanup();
        this.activeChannels.delete(ch.id);
      }
    }
  }

  stopAll(): void {
    for (const nodes of this.activeChannels.values()) {
      nodes.cleanup();
    }
    this.activeChannels.clear();
  }

  playChime(kind: 'reminder' | 'pomodoro'): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = kind === 'pomodoro' ? [523.25, 659.25, 783.99] : [587.33, 880];

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.14);

      gain.gain.setValueAtTime(0.0001, now + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.16, now + idx * 0.14 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.14 + 0.45);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.14);
      osc.stop(now + idx * 0.14 + 0.48);
    });
  }
}

export const audioEngine = new WebAudioEngine();
