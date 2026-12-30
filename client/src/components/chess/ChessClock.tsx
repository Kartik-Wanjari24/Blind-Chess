import { useEffect, useState, useRef } from 'react';
import { speechSynthesisService } from '../../services/speechSynthesis.service';

interface ChessClockProps {
  timeRemainingMs: number | null; // in milliseconds, or null for unlimited
  isActive: boolean;
  playerName: string;
  playerColor: 'WHITE' | 'BLACK';
  avatar?: string | null;
}

export function formatTime(ms: number | null): string {
  if (ms === null) return 'Unlimited';
  if (ms <= 0) return '0:00';
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  if (minutes >= 60) {
    const hours = Math.floor(minutes / 60);
    const remMins = minutes % 60;
    return `${hours}:${remMins.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  }
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

export default function ChessClock({
  timeRemainingMs,
  isActive,
  playerName,
  playerColor,
}: ChessClockProps) {
  const [currentTime, setCurrentTime] = useState<number | null>(timeRemainingMs);
  const lowTimeWarningSpokenRef = useRef<boolean>(false);

  useEffect(() => {
    setCurrentTime(timeRemainingMs);
    if (timeRemainingMs !== null && timeRemainingMs > 30000) {
      lowTimeWarningSpokenRef.current = false;
    }
  }, [timeRemainingMs]);

  // Local ticking interval when active
  useEffect(() => {
    if (!isActive || currentTime === null || currentTime <= 0) return;

    const interval = setInterval(() => {
      setCurrentTime((prev) => {
        if (prev === null) return null;
        const next = Math.max(0, prev - 100);
        if (next > 0 && next <= 30000 && !lowTimeWarningSpokenRef.current) {
          lowTimeWarningSpokenRef.current = true;
          speechSynthesisService.speak(`Warning, ${playerName}, under 30 seconds remaining.`);
        }
        return next;
      });
    }, 100);

    return () => clearInterval(interval);
  }, [isActive, currentTime, playerName]);

  const isLowTime = currentTime !== null && currentTime <= 30000 && currentTime > 0;
  const isOutOfTime = currentTime !== null && currentTime <= 0;

  return (
    <div
      className={`flex items-center justify-between p-3 rounded-xl border transition-all ${
        isActive
          ? 'bg-bg-secondary border-accent-primary ring-2 ring-accent-primary shadow-lg'
          : 'bg-bg-primary border-border-secondary opacity-80'
      }`}
    >
      <div className="flex items-center gap-3">
        <div
          className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-lg ${
            playerColor === 'WHITE'
              ? 'bg-[#EEEED2] text-[#333] border-2 border-[#789653]'
              : 'bg-[#789653] text-[#EEEED2] border-2 border-[#333]'
          }`}
        >
          {playerColor === 'WHITE' ? '♔' : '♚'}
        </div>
        <div>
          <p className="text-body-base font-semibold text-text-primary">
            {playerName}
          </p>
          <p className="text-body-small text-text-secondary">
            {playerColor} {isActive ? '(Active Turn)' : ''}
          </p>
        </div>
      </div>

      <div
        className={`px-4 py-2 rounded-lg font-mono text-2xl font-bold tracking-wider ${
          isOutOfTime
            ? 'bg-error text-white animate-bounce'
            : isLowTime
            ? 'bg-warning/20 text-warning border border-warning/40 animate-pulse'
            : isActive
            ? 'bg-accent-primary/20 text-accent-primary border border-accent-primary/30'
            : 'bg-bg-tertiary text-text-secondary'
        }`}
        aria-label={`Clock for ${playerName}: ${formatTime(currentTime)} remaining`}
      >
        {formatTime(currentTime)}
      </div>
    </div>
  );
}
