import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useCameraVerification } from '../../hooks/useCameraVerification';
import { VerificationService } from '../../services/verification.service';
import Button from '../ui/Button';
import { Card } from '../ui/Card';
import Spinner from '../ui/Spinner';
import type { VerificationState } from '../../types/verification';

interface CameraVerificationProps {
  matchId: string;
  authToken: string;
  onVerified: (confidence: number) => void;
  onSkip: () => void;
  onError: (error: string) => void;
}

const STATE_MESSAGES: Record<VerificationState, { message: string; color: string; icon: string }> = {
  FACE_NOT_DETECTED: {
    message: 'Please position your face in front of the camera',
    color: 'text-warning',
    icon: '👤',
  },
  EYES_VISIBLE: {
    message: 'Eyes detected - Please cover your eyes with an opaque blindfold',
    color: 'text-error',
    icon: '👀',
  },
  EYES_CLOSED: {
    message: 'Eyes closed detected - Waiting for blindfold confirmation...',
    color: 'text-warning',
    icon: '😑',
  },
  EYES_COVERED: {
    message: 'Eyes covered detected - Verifying...',
    color: 'text-success',
    icon: '✓',
  },
  UNKNOWN: {
    message: 'Detection uncertain - Please ensure good lighting and face the camera',
    color: 'text-text-tertiary',
    icon: '❓',
  },
  CAMERA_ERROR: {
    message: 'Camera error - Please check camera permissions',
    color: 'text-error',
    icon: '⚠️',
  },
};

export default function CameraVerification({
  matchId,
  authToken,
  onVerified,
  onSkip,
  onError,
}: CameraVerificationProps) {
  const [verificationToken, setVerificationToken] = useState<string | null>(null);
  const [isVerifying, setIsVerifying] = useState(false);
  const [showInstructions, setShowInstructions] = useState(true);
  const [isStartingSession, setIsStartingSession] = useState(false);

  const {
    isRunning,
    currentState,
    detectionResult,
    videoRef,
    startCamera,
    stopCamera,
    error,
  } = useCameraVerification({
    onVerified: async (confidence) => {
      if (verificationToken && !isVerifying) {
        setIsVerifying(true);
        try {
          await VerificationService.submitVerification(
            matchId,
            authToken,
            verificationToken,
            true,
            'EYES_COVERED',
            confidence,
            {
              detectionMethod: 'MediaPipe Face Mesh + EAR',
              timestamp: new Date().toISOString(),
            }
          );
          onVerified(confidence);
        } catch (err) {
          setIsVerifying(false);
          onError(err instanceof Error ? err.message : 'Failed to submit verification');
        }
      }
    },
    onStateChange: (state) => {
      console.log('Verification state:', state);
    },
  });

  useEffect(() => {
    if (error) {
      onError(error);
    }
  }, [error, onError]);

  const handleStart = async () => {
    setIsStartingSession(true);
    try {
      // Start verification session with backend
      const session = await VerificationService.startVerification(matchId, authToken);
      setVerificationToken(session.verificationToken);
      setShowInstructions(false);
      await startCamera();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to start verification session');
    } finally {
      setIsStartingSession(false);
    }
  };

  const handleStop = () => {
    stopCamera();
    setVerificationToken(null);
    setShowInstructions(true);
  };

  const handleSkipVerification = async () => {
    try {
      await VerificationService.skipVerification(matchId, authToken);
      onSkip();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to skip verification');
    }
  };

  if (showInstructions) {
    return (
      <Card className="max-w-2xl mx-auto">
        <div className="space-y-6">
          <div className="text-center">
            <div className="text-6xl mb-4">🎭</div>
            <h2 className="text-heading-section font-bold text-text-primary mb-2">
              Camera Verification Required
            </h2>
            <p className="text-body-base text-text-secondary">
              To ensure fair play, both players must verify that their eyes are covered before
              starting the match.
            </p>
          </div>

          <div className="bg-bg-primary rounded-lg p-4 space-y-3">
            <h3 className="text-heading-subsection font-semibold text-text-primary">
              Instructions:
            </h3>
            <ol className="list-decimal list-inside space-y-2 text-body-base text-text-secondary">
              <li>Allow camera access when prompted</li>
              <li>Position your face in front of the camera</li>
              <li>Put on an <strong>opaque blindfold</strong> that completely covers both eyes</li>
              <li>Wait for the system to verify (approximately 3 seconds)</li>
            </ol>
          </div>

          <div className="bg-warning/10 border border-warning/20 rounded-lg p-4">
            <h4 className="text-body-base font-semibold text-warning mb-2">
              ⚠️ Important Notes:
            </h4>
            <ul className="list-disc list-inside space-y-1 text-body-small text-text-secondary">
              <li>Use an opaque blindfold (not transparent or thin material)</li>
              <li>Ensure good lighting for accurate detection</li>
              <li>Keep your face visible to the camera</li>
              <li>
                Your video is <strong>never uploaded</strong> - all processing happens locally
              </li>
            </ul>
          </div>

          <div className="bg-info/10 border border-info/20 rounded-lg p-4">
            <p className="text-body-small text-text-secondary">
              <strong>Privacy:</strong> Camera verification uses local browser processing only. No
              video or images are transmitted or stored. The system only verifies that eyes are
              covered.
            </p>
          </div>

          <div className="flex gap-3">
            <Button
              variant="primary"
              onClick={handleStart}
              fullWidth
              disabled={isStartingSession}
            >
              {isStartingSession ? 'Starting...' : 'Start Camera Verification'}
            </Button>
            <Button
              variant="outline"
              onClick={handleSkipVerification}
              fullWidth
              disabled={isStartingSession}
            >
              Skip (Casual Mode)
            </Button>
          </div>

          <p className="text-body-small text-text-tertiary text-center">
            Skipping verification will start an unverified casual match. Some features may be
            limited.
          </p>
        </div>
      </Card>
    );
  }

  return (
    <Card className="max-w-4xl mx-auto">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <h2 className="text-heading-subsection font-bold text-text-primary">
            Camera Verification
          </h2>
          <div className="flex items-center gap-2 px-3 py-1 bg-error/20 border border-error rounded-lg">
            <div className="w-2 h-2 bg-error rounded-full animate-pulse" />
            <span className="text-body-small font-semibold text-error">Camera Active</span>
          </div>
        </div>

        {/* Camera Preview */}
        <div className="relative aspect-video bg-bg-primary rounded-lg overflow-hidden">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="w-full h-full object-cover mirror"
            style={{ transform: 'scaleX(-1)' }}
          />

          {/* Overlay */}
          <div className="absolute inset-0 pointer-events-none">
            {/* Face frame guide */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-80 border-4 border-accent-primary/30 rounded-full" />

            {/* Status overlay */}
            <AnimatePresence>
              {currentState && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  className="absolute bottom-4 left-1/2 -translate-x-1/2 max-w-md w-full px-4"
                >
                  <div
                    className={`${STATE_MESSAGES[currentState].color === 'text-success' ? 'bg-success/20 border-success' : STATE_MESSAGES[currentState].color === 'text-error' ? 'bg-error/20 border-error' : STATE_MESSAGES[currentState].color === 'text-warning' ? 'bg-warning/20 border-warning' : 'bg-bg-secondary border-border-primary'} border-2 rounded-lg p-3 backdrop-blur-sm`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-2xl">{STATE_MESSAGES[currentState].icon}</span>
                      <p
                        className={`${STATE_MESSAGES[currentState].color} text-body-base font-semibold`}
                      >
                        {STATE_MESSAGES[currentState].message}
                      </p>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Loading spinner */}
          {!isRunning && (
            <div className="absolute inset-0 flex items-center justify-center bg-bg-primary/80 backdrop-blur-sm">
              <div className="text-center">
                <Spinner size="lg" />
                <p className="text-body-base text-text-secondary mt-4">
                  Initializing camera...
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Detection Info */}
        {detectionResult && (
          <div className="grid grid-cols-2 gap-4 text-body-small">
            <div className="bg-bg-primary rounded p-3">
              <span className="text-text-tertiary">Face Detected:</span>
              <span className="ml-2 font-semibold text-text-primary">
                {detectionResult.faceDetected ? '✓ Yes' : '✗ No'}
              </span>
            </div>
            <div className="bg-bg-primary rounded p-3">
              <span className="text-text-tertiary">Confidence:</span>
              <span className="ml-2 font-semibold text-text-primary">
                {(detectionResult.confidence * 100).toFixed(0)}%
              </span>
            </div>
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div className="bg-error/10 border border-error rounded-lg p-4">
            <p className="text-body-base text-error font-semibold">{error}</p>
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-3">
          <Button
            variant="outline"
            onClick={handleStop}
            fullWidth
            disabled={isVerifying}
          >
            Stop & Go Back
          </Button>
          <Button variant="secondary" onClick={handleSkipVerification} fullWidth disabled={isVerifying}>
            Skip Verification
          </Button>
        </div>

        {/* Verifying State */}
        {isVerifying && (
          <div className="bg-success/10 border border-success rounded-lg p-4 flex items-center gap-3">
            <Spinner />
            <p className="text-body-base text-success font-semibold">
              Verification in progress...
            </p>
          </div>
        )}
      </div>
    </Card>
  );
}
