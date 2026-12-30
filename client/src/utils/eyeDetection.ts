import type { DetectionResult, FaceLandmarks, VerificationState } from '../types/verification';

/**
 * MediaPipe Face Mesh eye landmark indices
 * Left eye: 362-382 (21 landmarks)
 * Right eye: 263-283 (21 landmarks)
 */
const LEFT_EYE_INDICES = [
  362, 385, 387, 263, 373, 380, 374, 381, 382, 362, 466, 388, 387, 386, 385, 384, 398,
];

const RIGHT_EYE_INDICES = [
  33, 160, 158, 133, 153, 144, 145, 153, 154, 155, 133, 173, 157, 158, 159, 160, 161,
];

/**
 * Calculate Eye Aspect Ratio (EAR)
 * EAR = (vertical_1 + vertical_2) / (2 * horizontal)
 */
function calculateEAR(eyeLandmarks: { x: number; y: number }[]): number {
  if (eyeLandmarks.length < 6) return 0;

  // Calculate vertical distances
  const vertical1 = Math.sqrt(
    Math.pow(eyeLandmarks[1].x - eyeLandmarks[5].x, 2) +
      Math.pow(eyeLandmarks[1].y - eyeLandmarks[5].y, 2)
  );

  const vertical2 = Math.sqrt(
    Math.pow(eyeLandmarks[2].x - eyeLandmarks[4].x, 2) +
      Math.pow(eyeLandmarks[2].y - eyeLandmarks[4].y, 2)
  );

  // Calculate horizontal distance
  const horizontal = Math.sqrt(
    Math.pow(eyeLandmarks[0].x - eyeLandmarks[3].x, 2) +
      Math.pow(eyeLandmarks[0].y - eyeLandmarks[3].y, 2)
  );

  if (horizontal === 0) return 0;

  return (vertical1 + vertical2) / (2 * horizontal);
}

/**
 * Extract eye landmarks from MediaPipe results
 */
export function extractEyeLandmarks(landmarks: Array<{ x: number; y: number; z?: number }>): FaceLandmarks | null {
  if (!landmarks || landmarks.length < 468) {
    return null;
  }

  try {
    const leftEye = LEFT_EYE_INDICES.slice(0, 6).map((idx) => ({
      x: landmarks[idx].x,
      y: landmarks[idx].y,
    }));

    const rightEye = RIGHT_EYE_INDICES.slice(0, 6).map((idx) => ({
      x: landmarks[idx].x,
      y: landmarks[idx].y,
    }));

    return {
      leftEye,
      rightEye,
      confidence: 1.0, // MediaPipe provides confidence per detection
    };
  } catch (error) {
    console.error('Failed to extract eye landmarks:', error);
    return null;
  }
}

/**
 * Analyze eye landmarks to determine verification state
 */
export function analyzeEyeState(
  landmarks: FaceLandmarks | null,
  faceDetected: boolean
): DetectionResult {
  const timestamp = Date.now();

  // No face detected
  if (!faceDetected || !landmarks) {
    return {
      state: 'FACE_NOT_DETECTED',
      confidence: 0,
      faceDetected: false,
      leftEyeAspectRatio: 0,
      rightEyeAspectRatio: 0,
      timestamp,
    };
  }

  // Calculate EAR for both eyes
  const leftEAR = calculateEAR(landmarks.leftEye);
  const rightEAR = calculateEAR(landmarks.rightEye);
  const avgEAR = (leftEAR + rightEAR) / 2;

  // Thresholds (may need tuning based on testing)
  const EAR_EYES_OPEN_THRESHOLD = 0.20;
  const EAR_EYES_CLOSED_THRESHOLD = 0.10;
  const EAR_EYES_COVERED_THRESHOLD = 0.05;

  let state: VerificationState;
  let confidence: number;

  if (avgEAR < EAR_EYES_COVERED_THRESHOLD) {
    // Very low EAR - likely covered or landmarks unreliable
    // Need additional checks to distinguish covered vs. detection failure
    if (landmarks.confidence < 0.5) {
      state = 'UNKNOWN';
      confidence = 0.3;
    } else {
      state = 'EYES_COVERED';
      confidence = Math.min(0.95, landmarks.confidence);
    }
  } else if (avgEAR < EAR_EYES_CLOSED_THRESHOLD) {
    // Eyes likely closed (blinking or intentionally closed)
    state = 'EYES_CLOSED';
    confidence = 0.7;
  } else if (avgEAR < EAR_EYES_OPEN_THRESHOLD) {
    // Borderline - could be partially covered or squinting
    state = 'UNKNOWN';
    confidence = 0.5;
  } else {
    // Eyes clearly open
    state = 'EYES_VISIBLE';
    confidence = 0.9;
  }

  return {
    state,
    confidence,
    faceDetected: true,
    leftEyeAspectRatio: leftEAR,
    rightEyeAspectRatio: rightEAR,
    timestamp,
  };
}

/**
 * Temporal filter to smooth detection over time
 * Prevents false positives from momentary fluctuations
 */
export class TemporalFilter {
  private history: DetectionResult[] = [];
  private readonly maxHistorySize: number;
  private readonly requiredConsistencyMs: number;

  constructor(requiredConsistencyMs = 3000, maxHistorySize = 30) {
    this.requiredConsistencyMs = requiredConsistencyMs;
    this.maxHistorySize = maxHistorySize;
  }

  addDetection(result: DetectionResult): void {
    this.history.push(result);

    // Keep only recent history
    if (this.history.length > this.maxHistorySize) {
      this.history.shift();
    }

    // Remove old detections outside consistency window
    const cutoff = Date.now() - this.requiredConsistencyMs;
    this.history = this.history.filter((r) => r.timestamp > cutoff);
  }

  getStableState(): DetectionResult | null {
    if (this.history.length === 0) {
      return null;
    }

    // Check consistency over required time period
    const cutoff = Date.now() - this.requiredConsistencyMs;
    const recentDetections = this.history.filter((r) => r.timestamp >= cutoff);

    if (recentDetections.length < 10) {
      // Not enough samples
      return null;
    }

    // Count state occurrences
    const stateCounts: Record<string, number> = {};
    recentDetections.forEach((r) => {
      stateCounts[r.state] = (stateCounts[r.state] || 0) + 1;
    });

    // Find dominant state
    const dominantState = Object.keys(stateCounts).reduce((a, b) =>
      stateCounts[a] > stateCounts[b] ? a : b
    );

    const dominantPercentage = stateCounts[dominantState] / recentDetections.length;

    // Require 70% consistency
    if (dominantPercentage < 0.7) {
      return null; // Not stable enough
    }

    // Return averaged result
    const avgConfidence =
      recentDetections.reduce((sum, r) => sum + r.confidence, 0) / recentDetections.length;

    return {
      state: dominantState as VerificationState,
      confidence: avgConfidence,
      faceDetected: recentDetections[recentDetections.length - 1].faceDetected,
      leftEyeAspectRatio:
        recentDetections.reduce((sum, r) => sum + r.leftEyeAspectRatio, 0) /
        recentDetections.length,
      rightEyeAspectRatio:
        recentDetections.reduce((sum, r) => sum + r.rightEyeAspectRatio, 0) /
        recentDetections.length,
      timestamp: Date.now(),
    };
  }

  reset(): void {
    this.history = [];
  }

  getHistory(): DetectionResult[] {
    return [...this.history];
  }
}

/**
 * Detect if eye regions are occluded (covered by object)
 * This is a heuristic - MediaPipe doesn't directly provide occlusion data
 */
export function detectOcclusion(
  landmarks: FaceLandmarks,
  previousLandmarks: FaceLandmarks | null
): { occluded: boolean; confidence: number } {
  // Check for sudden drop in landmark quality
  if (landmarks.confidence < 0.6) {
    return { occluded: true, confidence: 0.7 };
  }

  // Check for unusual landmark patterns
  // (This is simplified - real implementation would analyze landmark geometry)

  // If we have previous landmarks, check for sudden changes
  if (previousLandmarks) {
    // Calculate movement of landmarks
    const leftEyeMovement = Math.sqrt(
      Math.pow(landmarks.leftEye[0].x - previousLandmarks.leftEye[0].x, 2) +
        Math.pow(landmarks.leftEye[0].y - previousLandmarks.leftEye[0].y, 2)
    );

    // Large sudden movement might indicate occlusion
    if (leftEyeMovement > 0.1) {
      return { occluded: false, confidence: 0.5 }; // Movement, not occlusion
    }
  }

  return { occluded: false, confidence: 0.5 };
}
