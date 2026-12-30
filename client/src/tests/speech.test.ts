import { describe, it, expect, vi, beforeEach } from 'vitest';
import { SpeechRecognitionService } from '../services/speechRecognition.service';

describe('SpeechRecognitionService', () => {
  let mockRecognitionInstance: any;

  beforeEach(() => {
    mockRecognitionInstance = {
      lang: 'en-US',
      continuous: true,
      interimResults: true,
      maxAlternatives: 1,
      start: vi.fn(),
      stop: vi.fn(),
      abort: vi.fn(),
    };

    const MockSpeechRecognition = vi.fn(() => mockRecognitionInstance);
    (window as any).SpeechRecognition = MockSpeechRecognition;
  });

  it('should initialize successfully when SpeechRecognition is present', () => {
    const service = new SpeechRecognitionService();
    expect(service.isSupported()).toBe(true);
  });

  it('should start recognition successfully', () => {
    const service = new SpeechRecognitionService();
    const onResult = vi.fn();
    const onError = vi.fn();
    const onStateChange = vi.fn();

    const started = service.start(onResult, onError, onStateChange);
    expect(started).toBe(true);
    expect(mockRecognitionInstance.start).toHaveBeenCalled();
    expect(onStateChange).toHaveBeenCalledWith('REQUESTING_PERMISSION');
  });

  it('should stop recognition successfully', () => {
    const service = new SpeechRecognitionService();
    service.start(vi.fn(), vi.fn(), vi.fn());
    service.stop();
    expect(mockRecognitionInstance.stop).toHaveBeenCalled();
  });

  it('should abort recognition successfully', () => {
    const service = new SpeechRecognitionService();
    service.start(vi.fn(), vi.fn(), vi.fn());
    service.abort();
    expect(mockRecognitionInstance.abort).toHaveBeenCalled();
  });

  it('should handle unsupported browser gracefully', () => {
    delete (window as any).SpeechRecognition;
    delete (window as any).webkitSpeechRecognition;

    const service = new SpeechRecognitionService();
    expect(service.isSupported()).toBe(false);

    const onStateChange = vi.fn();
    const onError = vi.fn();
    const started = service.start(vi.fn(), onError, onStateChange);

    expect(started).toBe(false);
    expect(onStateChange).toHaveBeenCalledWith('UNSUPPORTED');
  });
});
