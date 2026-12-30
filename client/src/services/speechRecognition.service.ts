/**
 * Speech Recognition Service
 * Wraps browser Web Speech API (SpeechRecognition / webkitSpeechRecognition)
 */

interface IWindow extends Window {
  SpeechRecognition?: any;
  webkitSpeechRecognition?: any;
}

export type SpeechState =
  | 'IDLE'
  | 'REQUESTING_PERMISSION'
  | 'LISTENING'
  | 'PROCESSING'
  | 'SUCCESS'
  | 'ERROR'
  | 'UNSUPPORTED';

export interface SpeechRecognitionOptions {
  lang?: string;
  continuous?: boolean;
  interimResults?: boolean;
  maxAlternatives?: number;
}

export class SpeechRecognitionService {
  private recognition: any = null;
  private isListening = false;
  private onResultCallback?: (transcript: string, isFinal: boolean) => void;
  private onErrorCallback?: (error: string) => void;
  private onStateChangeCallback?: (state: SpeechState) => void;
  private onEndCallback?: () => void;
  private options: SpeechRecognitionOptions;

  constructor(options: SpeechRecognitionOptions = {}) {
    this.options = options;
    this.initRecognition();
  }

  private initRecognition() {
    const win = window as IWindow;
    const SpeechRecognitionAPI = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!SpeechRecognitionAPI) {
      return;
    }

    try {
      this.recognition = new SpeechRecognitionAPI();
      this.recognition.lang = this.options.lang || 'en-US';
      this.recognition.continuous = this.options.continuous ?? true;
      this.recognition.interimResults = this.options.interimResults ?? true;
      this.recognition.maxAlternatives = this.options.maxAlternatives || 1;

      this.recognition.onstart = () => {
        this.isListening = true;
        this.onStateChangeCallback?.('LISTENING');
      };

      this.recognition.onresult = (event: any) => {
        let interimTranscript = '';
        let finalTranscript = '';

        for (let i = event.resultIndex; i < event.results.length; ++i) {
          const transcript = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            finalTranscript += transcript;
          } else {
            interimTranscript += transcript;
          }
        }

        const currentText = finalTranscript || interimTranscript;
        const isFinal = Boolean(finalTranscript);

        if (currentText) {
          this.onResultCallback?.(currentText, isFinal);
          if (isFinal) {
            this.onStateChangeCallback?.('SUCCESS');
          }
        }
      };

      this.recognition.onerror = (event: any) => {
        this.isListening = false;
        let errorMessage = 'Speech recognition error occurred.';

        switch (event.error) {
          case 'not-allowed':
          case 'service-not-allowed':
            errorMessage = 'Microphone permission denied. Please enable microphone access in browser settings.';
            break;
          case 'no-speech':
            errorMessage = 'No speech detected. Please try speaking again.';
            break;
          case 'audio-capture':
            errorMessage = 'No microphone found or audio capture failed.';
            break;
          case 'network':
            errorMessage = 'Network error occurred during speech recognition.';
            break;
          case 'aborted':
            errorMessage = 'Speech recognition was aborted.';
            break;
          default:
            errorMessage = `Speech recognition error: ${event.error}`;
        }

        this.onErrorCallback?.(errorMessage);
        this.onStateChangeCallback?.('ERROR');
      };

      this.recognition.onend = () => {
        this.isListening = false;
        this.onEndCallback?.();
        this.onStateChangeCallback?.('IDLE');
      };
    } catch (e) {
      console.error('Failed to initialize SpeechRecognition:', e);
    }
  }

  public isSupported(): boolean {
    const win = window as IWindow;
    return Boolean(win.SpeechRecognition || win.webkitSpeechRecognition);
  }

  public start(
    onResult: (transcript: string, isFinal: boolean) => void,
    onError: (error: string) => void,
    onStateChange: (state: SpeechState) => void,
    onEnd?: () => void
  ): boolean {
    if (!this.isSupported()) {
      onStateChange('UNSUPPORTED');
      onError('Speech recognition is not supported in this browser.');
      return false;
    }

    if (this.isListening) {
      return true;
    }

    this.onResultCallback = onResult;
    this.onErrorCallback = onError;
    this.onStateChangeCallback = onStateChange;
    this.onEndCallback = onEnd;

    try {
      if (this.recognition) {
        try {
          this.recognition.abort();
        } catch {
          // ignore
        }
      } else {
        this.initRecognition();
      }

      onStateChange('REQUESTING_PERMISSION');
      this.recognition.start();
      this.isListening = true;
      return true;
    } catch (err) {
      console.error('Failed to start speech recognition, re-initializing...', err);
      // Re-initialize instance and try once more
      try {
        this.initRecognition();
        if (this.recognition) {
          this.recognition.start();
          this.isListening = true;
          onStateChange('LISTENING');
          return true;
        }
      } catch (retryErr) {
        console.error('Retry start failed:', retryErr);
      }

      onError('Failed to start microphone recording.');
      onStateChange('ERROR');
      this.isListening = false;
      return false;
    }
  }

  public stop(): void {
    if (this.recognition) {
      try {
        this.recognition.stop();
      } catch {
        // Ignore
      }
      this.isListening = false;
    }
  }

  public abort(): void {
    if (this.recognition) {
      try {
        this.recognition.abort();
      } catch {
        // Ignore
      }
      this.isListening = false;
    }
  }

  public getIsListening(): boolean {
    return this.isListening;
  }
}

export const speechService = new SpeechRecognitionService();
