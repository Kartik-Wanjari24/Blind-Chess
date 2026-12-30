/**
 * Speech Synthesis Service
 * Provides accessible spoken audio feedback for blind and visually impaired users.
 */

class SpeechSynthesisService {
  private enabled: boolean = true;
  private volume: number = 1.0;
  private rate: number = 1.0;
  private selectedVoice: string | null = null;

  constructor() {
    try {
      const prefs = localStorage.getItem('blind_chess_speech_prefs');
      if (prefs) {
        const parsed = JSON.parse(prefs);
        this.enabled = parsed.enabled ?? true;
        this.volume = parsed.volume ?? 1.0;
        this.rate = parsed.rate ?? 1.0;
        this.selectedVoice = parsed.selectedVoice ?? null;
      }
    } catch {
      // Ignore
    }
  }

  private savePrefs() {
    try {
      localStorage.setItem(
        'blind_chess_speech_prefs',
        JSON.stringify({
          enabled: this.enabled,
          volume: this.volume,
          rate: this.rate,
          selectedVoice: this.selectedVoice,
        })
      );
    } catch {
      // Ignore
    }
  }

  public setEnabled(enabled: boolean) {
    this.enabled = enabled;
    this.savePrefs();
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public setVolume(volume: number) {
    this.volume = Math.max(0, Math.min(1, volume));
    this.savePrefs();
  }

  public getVolume(): number {
    return this.volume;
  }

  public setRate(rate: number) {
    this.rate = Math.max(0.5, Math.min(2.0, rate));
    this.savePrefs();
  }

  public getRate(): number {
    return this.rate;
  }

  public setSelectedVoice(voiceName: string | null) {
    this.selectedVoice = voiceName;
    this.savePrefs();
  }

  public getSelectedVoice(): string | null {
    return this.selectedVoice;
  }

  public getVoices(): SpeechSynthesisVoice[] {
    if (!('speechSynthesis' in window)) return [];
    return window.speechSynthesis.getVoices();
  }

  public speak(text: string, force = false) {
    if (!this.enabled && !force) return;
    if (!('speechSynthesis' in window)) return;

    try {
      // Cancel any ongoing speech to prevent overlapping queues
      window.speechSynthesis.cancel();

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.volume = this.volume;
      utterance.rate = this.rate;
      utterance.pitch = 1.0;
      utterance.lang = 'en-US';

      if (this.selectedVoice) {
        const voices = window.speechSynthesis.getVoices();
        const match = voices.find((v) => v.name === this.selectedVoice);
        if (match) {
          utterance.voice = match;
        }
      }

      window.speechSynthesis.speak(utterance);
    } catch (e) {
      console.error('Speech synthesis error:', e);
    }
  }

  public stop() {
    if ('speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
    }
  }
}

export const speechSynthesisService = new SpeechSynthesisService();
