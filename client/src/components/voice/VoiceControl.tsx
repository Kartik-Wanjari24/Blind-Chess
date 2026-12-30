import { useState, useEffect, useCallback, forwardRef, useImperativeHandle } from 'react';
import { speechService, SpeechState } from '../../services/speechRecognition.service';
import { ChessCommandParser, ChessCommand } from '../../services/chessCommandParser.service';
import { soundService } from '../../services/sound.service';
import Button from '../ui/Button';

interface VoiceControlProps {
  onTranscript?: (transcript: string) => void;
  onCommandParsed?: (command: ChessCommand) => void;
}

export interface VoiceControlHandle {
  toggleOrStart: () => void;
  stop: () => void;
  startListening: () => void;
  stopListening: () => void;
  isListening: boolean;
}

const VoiceControl = forwardRef<VoiceControlHandle, VoiceControlProps>(({ onTranscript, onCommandParsed }, ref) => {
  const [state, setState] = useState<SpeechState>('IDLE');
  const [transcript, setTranscript] = useState<string>('');
  const [command, setCommand] = useState<ChessCommand | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleStop = useCallback(() => {
    speechService.stop();
    setState('IDLE');
  }, []);

  const handleStart = useCallback(() => {
    if (speechService.getIsListening()) return;

    setErrorMsg(null);
    setTranscript('');
    setCommand(null);

    const started = speechService.start(
      (text, isFinal) => {
        setTranscript(text);
        const parsed = ChessCommandParser.parseCommand(text);
        setCommand(parsed);

        if (isFinal) {
          if (onTranscript) onTranscript(text);
          if (onCommandParsed) onCommandParsed(parsed);
        }
      },
      (err) => {
        setErrorMsg(err);
      },
      (newState) => {
        setState(newState);
        if (newState === 'LISTENING') {
          soundService.playActivationBeep();
        }
      },
      () => {
        setState('IDLE');
      }
    );

    if (!started && !speechService.isSupported()) {
      setState('UNSUPPORTED');
    }
  }, [onTranscript, onCommandParsed]);

  const isListening = state === 'LISTENING' || state === 'REQUESTING_PERMISSION';

  useImperativeHandle(ref, () => ({
    toggleOrStart: () => {
      if (isListening) {
        handleStop();
      } else {
        handleStart();
      }
    },
    stop: handleStop,
    startListening: () => {
      if (speechService.getIsListening() || isListening) return;
      handleStart();
    },
    stopListening: () => {
      if (!speechService.getIsListening() && !isListening) return;
      handleStop();
    },
    isListening,
  }));

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      speechService.stop();
    };
  }, [handleStop]);

  const handleClear = () => {
    setTranscript('');
    setCommand(null);
    setErrorMsg(null);
  };

  return (
    <div className="bg-bg-secondary border border-border-primary rounded-xl p-4 space-y-4 shadow-lg">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-xl" role="img" aria-label="microphone">
            🎙️
          </span>
          <h3 className="text-heading-subsection font-semibold text-text-primary">
            Voice Control & NLP (Press J)
          </h3>
        </div>

        {/* Status Badge */}
        <div className="flex items-center gap-2">
          <span
            className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
              state === 'LISTENING'
                ? 'bg-success/20 text-success border border-success/30 animate-pulse'
                : state === 'ERROR' || state === 'UNSUPPORTED'
                ? 'bg-error/20 text-error border border-error/30'
                : state === 'SUCCESS'
                ? 'bg-accent-primary/20 text-accent-primary border border-accent-primary/30'
                : 'bg-bg-tertiary text-text-tertiary border border-border-primary'
            }`}
          >
            {state.replace('_', ' ')}
          </span>
        </div>
      </div>

      {/* Main Microphone Button */}
      <div className="flex items-center gap-3">
        {isListening ? (
          <Button
            variant="danger"
            onClick={handleStop}
            fullWidth
            className="flex items-center justify-center gap-2 py-3 bg-error/80 hover:bg-error text-white"
            aria-label="Stop listening"
          >
            <span className="w-3 h-3 bg-white rounded-full animate-ping" />
            Stop Listening
          </Button>
        ) : (
          <Button
            variant="primary"
            onClick={handleStart}
            fullWidth
            disabled={state === 'UNSUPPORTED'}
            className="flex items-center justify-center gap-2 py-3 bg-accent-primary hover:bg-accent-hover text-bg-primary font-bold"
            aria-label="Start voice recognition"
          >
            <span>🎙️</span>
            Start Voice Input (Shortcut: J)
          </Button>
        )}
      </div>

      {/* Transcript Display Box */}
      <div className="bg-bg-primary border border-border-secondary rounded-lg p-3 space-y-2 relative">
        <div className="flex justify-between items-center">
          <span className="text-[11px] font-bold text-text-tertiary uppercase tracking-wider">
            Live Transcript
          </span>
          {transcript && (
            <button
              onClick={handleClear}
              className="text-xs text-text-tertiary hover:text-text-primary underline"
              aria-label="Clear transcript"
            >
              Clear
            </button>
          )}
        </div>
        <p
          className="text-body-base text-text-primary italic"
          aria-live="polite"
        >
          {transcript ? `"${transcript}"` : (isListening ? 'Listening for speech...' : 'Press "Start Voice Input" or press J to speak.')}
        </p>
      </div>

      {/* Parsed NLP Command Box */}
      {command && (
        <div
          className={`border rounded-lg p-3 space-y-1 ${
            command.type === 'UNKNOWN'
              ? 'bg-warning/10 border-warning/30 text-warning'
              : 'bg-success/10 border-success/30 text-success'
          }`}
          aria-live="polite"
        >
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider">
            <span>Interpreted NLP Command</span>
            <span>{command.type}</span>
          </div>
          <p className="text-body-base font-semibold">
            {command.type === 'MOVE' && `Move ${command.piece} to ${command.destination.toUpperCase()}`}
            {command.type === 'CAPTURE' && `Capture ${command.piece ? command.piece : 'piece'} on ${command.destination.toUpperCase()}`}
            {command.type === 'CASTLE' && `Castle ${command.side.toLowerCase()}`}
            {command.type === 'PROMOTION' && `Promote pawn to ${command.promotionPiece}`}
            {command.type === 'GAME_INFO' && `Query: ${command.query}`}
            {command.type === 'GAME_CONTROL' && `Action: ${command.action}`}
            {command.type === 'UNKNOWN' && command.clarificationMessage}
          </p>
          <p className="text-[10px] text-text-tertiary pt-1">
            (Voice command service active)
          </p>
        </div>
      )}

      {/* Error Message */}
      {errorMsg && (
        <div className="bg-error/10 border border-error/30 rounded-lg p-3 text-body-small text-error" role="alert">
          <p className="font-semibold">⚠️ Recognition Error</p>
          <p>{errorMsg}</p>
        </div>
      )}

      {/* Privacy Notice */}
      <p className="text-[11px] text-text-tertiary leading-relaxed">
        <strong>Privacy Note:</strong> Audio is processed locally by your browser&apos;s speech engine. Recordings are never stored or uploaded to our servers.
      </p>
    </div>
  );
});

VoiceControl.displayName = 'VoiceControl';

export default VoiceControl;
