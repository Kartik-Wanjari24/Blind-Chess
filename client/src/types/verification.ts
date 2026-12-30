export type VerificationState =
  | 'FACE_NOT_DETECTED'
  | 'EYES_VISIBLE'
  | 'EYES_CLOSED'
  | 'EYES_COVERED'
  | 'UNKNOWN'
  | 'CAMERA_ERROR';

export type VerificationStatus =
  | 'PENDING'
  | 'IN_PROGRESS'
  | 'VERIFIED'
  | 'FAILED'
  | 'EXPIRED'
  | 'SKIPPED';

export interface VerificationResult {
  success: boolean;
  status: VerificationStatus;
  currentState?: VerificationState;
  confidence?: number;
  metadata?: Record<string, unknown>;
}

export interface VerificationSession {
  verificationId: string;
  verificationToken: string;
  expiresAt: Date;
}

export interface CameraPermissionState {
  granted: boolean;
  error?: string;
}

export interface FaceLandmarks {
  leftEye: { x: number; y: number }[];
  rightEye: { x: number; y: number }[];
  confidence: number;
}

export interface DetectionResult {
  state: VerificationState;
  confidence: number;
  faceDetected: boolean;
  leftEyeAspectRatio: number;
  rightEyeAspectRatio: number;
  timestamp: number;
}
