export type AdhanStyleId =
  | 'azan-8'
  | 'azan-1'
  | 'azan-2'
  | 'azan-3'
  | 'azan-5'
  | 'azan-7'
  | 'azan-11'
  | 'mosque-chime'
  | 'custom';

export interface AdhanStyleOption {
  id: Exclude<AdhanStyleId, 'custom'>;
  name: string;
  audioUrl?: string;
}

export const ADHAN_STYLES: AdhanStyleOption[] = [
  {
    id: 'azan-8',
    name: 'Makkah Call (Adhan 8)',
    audioUrl: '/assets/aistudio/azan8_58412f0b.mp3',
  },
  {
    id: 'azan-1',
    name: 'Traditional Hijaz (Adhan 1)',
    audioUrl: '/assets/aistudio/azan1_bf443115.mp3',
  },
  {
    id: 'azan-2',
    name: 'Melodic Bayati (Adhan 2)',
    audioUrl: '/assets/aistudio/azan2_7a774906.mp3',
  },
  {
    id: 'azan-3',
    name: 'Classic Haram (Adhan 3)',
    audioUrl: '/assets/aistudio/azan3_860193a1.mp3',
  },
  {
    id: 'azan-5',
    name: 'Madinah Call (Adhan 5)',
    audioUrl: '/assets/aistudio/azan5_32e0ba37.mp3',
  },
  {
    id: 'azan-7',
    name: 'Grand Mosque (Adhan 7)',
    audioUrl: '/assets/aistudio/azan7_919b65c1.mp3',
  },
  {
    id: 'azan-11',
    name: 'Fajr Dawn (Adhan 11)',
    audioUrl: '/assets/aistudio/azan11_c863684e.mp3',
  },
  {
    id: 'mosque-chime',
    name: 'Soft Mosque Chime',
  },
];

const VALID_STYLE_IDS = new Set<string>([
  ...ADHAN_STYLES.map((s) => s.id),
  'custom',
]);

export function normalizeAdhanStyle(value: unknown): AdhanStyleId {
  if (typeof value === 'string') {
    if (value === 'makkah-hijaz') return 'azan-8';
    if (value === 'madinah-bayati') return 'azan-2';
    if (VALID_STYLE_IDS.has(value)) return value as AdhanStyleId;
  }
  return 'azan-8';
}

type PlaybackListener = (playing: boolean, style: AdhanStyleId | null) => void;

class AdhanAudioEngine {
  private ctx: AudioContext | null = null;
  private activeNodes: AudioNode[] = [];
  private activeMasterGain: GainNode | null = null;
  private activeAudioEl: HTMLAudioElement | null = null;
  private stopTimer: number | null = null;
  private customAudioUrl: string | null = null;
  private customAudioName: string | null = null;
  private playing = false;
  private playingStyle: AdhanStyleId | null = null;
  private listeners = new Set<PlaybackListener>();

  private ensureContext(): AudioContext {
    if (!this.ctx || this.ctx.state === 'closed') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  subscribe(listener: PlaybackListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private setPlaybackState(playing: boolean, style: AdhanStyleId | null) {
    this.playing = playing;
    this.playingStyle = playing ? style : null;
    this.listeners.forEach((fn) => fn(this.playing, this.playingStyle));
  }

  isPlaying(): boolean {
    return this.playing;
  }

  getPlayingStyle(): AdhanStyleId | null {
    return this.playingStyle;
  }

  setVolume(volume: number) {
    const clamped = Math.max(0, Math.min(1, volume));
    if (this.activeAudioEl) {
      this.activeAudioEl.volume = clamped;
    }
    if (this.activeMasterGain && this.ctx) {
      this.activeMasterGain.gain.setValueAtTime(
        Math.max(0.05, clamped) * 0.42,
        this.ctx.currentTime
      );
    }
  }

  setCustomAudioFile(file: File): string {
    if (this.customAudioUrl) {
      URL.revokeObjectURL(this.customAudioUrl);
    }
    this.customAudioUrl = URL.createObjectURL(file);
    this.customAudioName = file.name;
    return file.name;
  }

  getCustomAudioName(): string | null {
    return this.customAudioName;
  }

  clearCustomAudio() {
    if (this.customAudioUrl) {
      URL.revokeObjectURL(this.customAudioUrl);
    }
    this.customAudioUrl = null;
    this.customAudioName = null;
  }

  stop() {
    if (this.stopTimer !== null) {
      window.clearTimeout(this.stopTimer);
      this.stopTimer = null;
    }
    for (const node of this.activeNodes) {
      try {
        if ('stop' in node && typeof (node as OscillatorNode).stop === 'function') {
          (node as OscillatorNode).stop();
        }
        node.disconnect();
      } catch {
        // Ignore already-stopped nodes
      }
    }
    this.activeNodes = [];
    this.activeMasterGain = null;

    if (this.activeAudioEl) {
      const el = this.activeAudioEl;
      this.activeAudioEl = null;
      el.onended = null;
      el.onerror = null;
      el.pause();
      el.currentTime = 0;
    }
    this.setPlaybackState(false, null);
  }

  private playAudioUrl(url: string, style: AdhanStyleId, volume: number) {
    const audio = new Audio(url);
    audio.preload = 'auto';
    audio.volume = Math.max(0, Math.min(1, volume));

    audio.onended = () => {
      if (this.activeAudioEl === audio) {
        this.activeAudioEl = null;
        this.setPlaybackState(false, null);
      }
    };
    audio.onerror = () => {
      if (this.activeAudioEl === audio) {
        this.activeAudioEl = null;
        this.setPlaybackState(false, null);
      }
    };

    this.activeAudioEl = audio;
    this.setPlaybackState(true, style);

    void audio.play().catch(() => {
      if (this.activeAudioEl === audio) {
        this.activeAudioEl = null;
        this.setPlaybackState(false, null);
      }
    });
  }

  play(style: AdhanStyleId, volume = 0.75) {
    this.stop();

    const resolvedStyle = normalizeAdhanStyle(style);

    if (resolvedStyle === 'custom') {
      if (this.customAudioUrl) {
        this.playAudioUrl(this.customAudioUrl, 'custom', volume);
        return;
      }
      // Fall back to default Adhan recording if custom file is no longer in session memory
      const fallback = ADHAN_STYLES[0];
      if (fallback.audioUrl) {
        this.playAudioUrl(fallback.audioUrl, fallback.id, volume);
        return;
      }
    }

    const option = ADHAN_STYLES.find((s) => s.id === resolvedStyle);
    if (option?.audioUrl) {
      this.playAudioUrl(option.audioUrl, option.id, volume);
      return;
    }

    // Gentle synthesized 3-tone Mosque Chime
    const ctx = this.ensureContext();
    const now = ctx.currentTime + 0.05;
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(Math.max(0.05, Math.min(1, volume)) * 0.42, now);

    const delay = ctx.createDelay(0.5);
    delay.delayTime.setValueAtTime(0.24, now);
    const feedback = ctx.createGain();
    feedback.gain.setValueAtTime(0.28, now);
    const wetGain = ctx.createGain();
    wetGain.gain.setValueAtTime(0.32, now);

    masterGain.connect(ctx.destination);
    masterGain.connect(delay);
    delay.connect(feedback);
    feedback.connect(delay);
    delay.connect(wetGain);
    wetGain.connect(ctx.destination);

    this.activeMasterGain = masterGain;
    this.activeNodes.push(masterGain, delay, feedback, wetGain);

    const scheduleTone = (freq: number, startOffset: number, duration: number) => {
      const osc = ctx.createOscillator();
      const harmonic = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      const harmGain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + startOffset);
      harmonic.type = 'sine';
      harmonic.frequency.setValueAtTime(freq * 2, now + startOffset);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1400, now + startOffset);
      filter.Q.setValueAtTime(2.2, now + startOffset);

      gain.gain.setValueAtTime(0.0001, now + startOffset);
      gain.gain.exponentialRampToValueAtTime(
        0.75,
        now + startOffset + Math.min(0.22, duration * 0.3)
      );
      gain.gain.setValueAtTime(0.65, now + startOffset + duration * 0.72);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + duration);

      harmGain.gain.setValueAtTime(0.18, now + startOffset);

      osc.connect(filter);
      harmonic.connect(harmGain);
      harmGain.connect(filter);
      filter.connect(gain);
      gain.connect(masterGain);

      osc.start(now + startOffset);
      osc.stop(now + startOffset + duration + 0.08);
      harmonic.start(now + startOffset);
      harmonic.stop(now + startOffset + duration + 0.08);

      this.activeNodes.push(osc, harmonic, filter, gain, harmGain);
    };

    const notes: [number, number, number][] = [
      [293.66, 0, 2.0],
      [440.0, 0.7, 2.2],
      [587.33, 1.45, 2.6],
    ];
    for (const [f, t, d] of notes) {
      scheduleTone(f, t, d);
    }

    this.setPlaybackState(true, 'mosque-chime');
    this.stopTimer = window.setTimeout(() => {
      this.setPlaybackState(false, null);
    }, 4300);
  }
}

export const adhanAudio = new AdhanAudioEngine();

export function getBrowserNotificationPermission(): NotificationPermission | 'unsupported' {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export async function requestBrowserNotificationPermission(): Promise<
  NotificationPermission | 'unsupported'
> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}

export function sendPrayerNotification(title: string, body: string) {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission === 'granted') {
    try {
      new Notification(title, { body, silent: false });
    } catch {
      // Some sandboxed iframes restrict Notification constructor
    }
  }
}
