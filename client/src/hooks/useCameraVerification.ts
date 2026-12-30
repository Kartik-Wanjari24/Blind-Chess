import { useState, useEffect, useRef, useCallback } from 'react';
import { FaceMesh, Results } from '@mediapipe/face_mesh';
import { Camera } from '@mediapipe/camera_utils';
import {
  extractEyeLandmarks,
  analyzeEyeState,
  TemporalFilter,
} from '../utils/eyeDetection';
import type {
  VerificationState,
  DetectionResult,
  CameraPermissionState,
} from '../types/verification';

interface UseCameraVerificationOptions {
  onVerified?: (confidence: number) => void;
  onStateChange?: (state: VerificationState) => void;
}

interface UseCameraVerificationReturn {
  isInitialized: boolean;
  isRunning: boolean;
  currentState: VerificationState | null;
  detectionResult: DetectionResult | null;
  permissionState: CameraPermissionState;
  videoRef: React.RefObject<HTMLVideoElement>;
  canvasRef: React.RefObject<HTMLCanvasElement>;
  startCamera: () => Promise<void>;
  stopCamera: () => void;
  error: string | null;
}

export function useCameraVerification(
  options: UseCameraVerificationOptions = {}
): UseCameraVerificationReturn {
  const { onVerified, onStateChange } = options;

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const faceMeshRef = useRef<FaceMesh | null>(null);
  const cameraRef = useRef<Camera | null>(null);
  const temporalFilterRef = useRef<TemporalFilter>(new TemporalFilter(3000, 30));

  const [isInitialized, setIsInitialized] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [currentState, setCurrentState] = useState<VerificationState | null>(null);
  const [detectionResult, setDetectionResult] = useState<DetectionResult | null>(null);
  const [permissionState, setPermissionState] = useState<CameraPermissionState>({
    granted: false,
  });
  const [error, setError] = useState<string | null>(null);

  // Initialize MediaPipe Face Mesh
  const initializeFaceMesh = useCallback(async () => {
    try {
      const faceMesh = new FaceMesh({
        locateFile: (file) => {
          return `https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh/${file}`;
        },
      });

      faceMesh.setOptions({
        maxNumFaces: 1,
        refineLandmarks: true,
        minDetectionConfidence: 0.5,
        minTrackingConfidence: 0.5,
      });

      faceMesh.onResults((results: Results) => {
        if (results.multiFaceLandmarks && results.multiFaceLandmarks.length > 0) {
          const landmarks = extractEyeLandmarks(results.multiFaceLandmarks[0]);
          const analysis = analyzeEyeState(landmarks, true);

          setDetectionResult(analysis);
          temporalFilterRef.current.addDetection(analysis);

          const stableState = temporalFilterRef.current.getStableState();
          if (stableState) {
            setCurrentState(stableState.state);
            onStateChange?.(stableState.state);

            // Check if verified
            if (
              stableState.state === 'EYES_COVERED' &&
              stableState.confidence >= 0.75
            ) {
              onVerified?.(stableState.confidence);
            }
          }
        } else {
          // No face detected
          const analysis = analyzeEyeState(null, false);
          setDetectionResult(analysis);
          setCurrentState('FACE_NOT_DETECTED');
          onStateChange?.('FACE_NOT_DETECTED');
        }
      });

      faceMeshRef.current = faceMesh;
      setIsInitialized(true);
    } catch (err) {
      console.error('Failed to initialize Face Mesh:', err);
      setError('Failed to initialize face detection. Please refresh the page.');
    }
  }, [onVerified, onStateChange]);

  // Start camera
  const startCamera = useCallback(async () => {
    try {
      setError(null);

      // Request camera permission
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 640 },
          height: { ideal: 480 },
          facingMode: 'user',
        },
      });

      setPermissionState({ granted: true });

      if (!videoRef.current) {
        throw new Error('Video element not available');
      }

      videoRef.current.srcObject = stream;

      // Initialize Face Mesh if not already done
      if (!faceMeshRef.current) {
        await initializeFaceMesh();
      }

      // Start camera feed
      if (faceMeshRef.current && videoRef.current) {
        const camera = new Camera(videoRef.current, {
          onFrame: async () => {
            if (faceMeshRef.current && videoRef.current) {
              await faceMeshRef.current.send({ image: videoRef.current });
            }
          },
          width: 640,
          height: 480,
        });

        await camera.start();
        cameraRef.current = camera;
        setIsRunning(true);
      }
    } catch (err) {
      console.error('Camera error:', err);

      const error = err as Error & { name?: string };

      if (error.name === 'NotAllowedError') {
        setError('Camera permission denied. Please allow camera access to continue.');
        setPermissionState({ granted: false, error: 'permission_denied' });
      } else if (error.name === 'NotFoundError') {
        setError('No camera found. Please connect a webcam.');
        setPermissionState({ granted: false, error: 'no_camera' });
      } else {
        setError('Failed to access camera. Please check your browser settings.');
        setPermissionState({ granted: false, error: 'unknown' });
      }

      setCurrentState('CAMERA_ERROR');
      onStateChange?.('CAMERA_ERROR');
    }
  }, [initializeFaceMesh, onStateChange]);

  // Stop camera
  const stopCamera = useCallback(() => {
    // Stop camera
    if (cameraRef.current) {
      cameraRef.current.stop();
      cameraRef.current = null;
    }

    // Stop video tracks
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach((track) => track.stop());
      videoRef.current.srcObject = null;
    }

    // Close Face Mesh
    if (faceMeshRef.current) {
      faceMeshRef.current.close();
      faceMeshRef.current = null;
    }

    setIsRunning(false);
    setCurrentState(null);
    setDetectionResult(null);
    temporalFilterRef.current.reset();
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  return {
    isInitialized,
    isRunning,
    currentState,
    detectionResult,
    permissionState,
    videoRef,
    canvasRef,
    startCamera,
    stopCamera,
    error,
  };
}
