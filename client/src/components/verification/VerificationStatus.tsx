import type { VerificationStatus } from '../../types/verification';
import Spinner from '../ui/Spinner';

interface VerificationStatusDisplayProps {
  status: VerificationStatus | null;
  isWaitingForOpponent?: boolean;
}

const STATUS_CONFIG: Record<
  VerificationStatus,
  { label: string; color: string; icon: string }
> = {
  PENDING: {
    label: 'Verification Pending',
    color: 'text-text-tertiary',
    icon: '⏳',
  },
  IN_PROGRESS: {
    label: 'Verification In Progress',
    color: 'text-warning',
    icon: '🔄',
  },
  VERIFIED: {
    label: 'Verified ✓',
    color: 'text-success',
    icon: '✓',
  },
  FAILED: {
    label: 'Verification Failed',
    color: 'text-error',
    icon: '✗',
  },
  EXPIRED: {
    label: 'Verification Expired',
    color: 'text-error',
    icon: '⏱️',
  },
  SKIPPED: {
    label: 'Verification Skipped',
    color: 'text-warning',
    icon: '⊘',
  },
};

export default function VerificationStatusDisplay({
  status,
  isWaitingForOpponent = false,
}: VerificationStatusDisplayProps) {
  if (!status) return null;

  const config = STATUS_CONFIG[status];

  return (
    <div className="space-y-4">
      <div
        className={`flex items-center gap-3 p-4 rounded-lg ${
          status === 'VERIFIED'
            ? 'bg-success/10 border border-success/20'
            : status === 'FAILED' || status === 'EXPIRED'
              ? 'bg-error/10 border border-error/20'
              : 'bg-bg-secondary border border-border-primary'
        }`}
      >
        <span className="text-2xl">{config.icon}</span>
        <div className="flex-1">
          <p className={`text-body-base font-semibold ${config.color}`}>
            {config.label}
          </p>
        </div>
        {status === 'IN_PROGRESS' && <Spinner size="sm" />}
      </div>

      {isWaitingForOpponent && status === 'VERIFIED' && (
        <div className="bg-warning/10 border border-warning/20 rounded-lg p-4 flex items-center gap-3">
          <Spinner size="sm" />
          <p className="text-body-base text-warning">
            Waiting for opponent to complete verification...
          </p>
        </div>
      )}
    </div>
  );
}
