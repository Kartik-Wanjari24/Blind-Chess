import { describe, it, expect, beforeEach, vi } from 'vitest';
import { soundService } from '../services/sound.service';
import { speechSynthesisService } from '../services/speechSynthesis.service';

describe('SoundService & SpeechSynthesisService', () => {
  beforeEach(() => {
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        window.localStorage.clear();
      } catch {
        // Ignore
      }
    }
    vi.restoreAllMocks();
  });

  it('should manage sound enabled and volume state', () => {
    soundService.setEnabled(true);
    expect(soundService.isEnabled()).toBe(true);

    soundService.setVolume(0.8);
    expect(soundService.getVolume()).toBe(0.8);

    soundService.setEnabled(false);
    expect(soundService.isEnabled()).toBe(false);
  });

  it('should manage speech synthesis enabled, volume, and rate state', () => {
    speechSynthesisService.setEnabled(true);
    expect(speechSynthesisService.isEnabled()).toBe(true);

    speechSynthesisService.setVolume(0.9);
    expect(speechSynthesisService.getVolume()).toBe(0.9);

    speechSynthesisService.setRate(1.5);
    expect(speechSynthesisService.getRate()).toBe(1.5);

    speechSynthesisService.setSelectedVoice('Test Voice');
    expect(speechSynthesisService.getSelectedVoice()).toBe('Test Voice');
  });

  it('should handle speak calls when speech synthesis is available', () => {
    const mockCancel = vi.fn();
    const mockSpeak = vi.fn();
    (window as any).speechSynthesis = {
      cancel: mockCancel,
      speak: mockSpeak,
      getVoices: () => [],
    };
    (window as any).SpeechSynthesisUtterance = vi.fn(function(this: any, text: string) {
      this.text = text;
    });

    speechSynthesisService.setEnabled(true);
    speechSynthesisService.speak('Test announcement');

    expect(mockCancel).toHaveBeenCalled();
    expect(mockSpeak).toHaveBeenCalled();
  });
});
