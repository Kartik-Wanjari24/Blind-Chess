import Button from '../ui/Button';
import ConfirmDialog from '../ui/ConfirmDialog';
import { useState } from 'react';

interface GameControlsProps {
  onResign: () => void;
  disabled?: boolean;
  isPlayerTurn: boolean;
}

export default function GameControls({
  onResign,
  disabled = false,
  isPlayerTurn,
}: GameControlsProps) {
  const [showResignConfirm, setShowResignConfirm] = useState(false);

  const handleResignClick = () => {
    setShowResignConfirm(true);
  };

  const handleConfirmResign = () => {
    setShowResignConfirm(false);
    onResign();
  };

  return (
    <>
      <div className="flex gap-3">
        <Button
          variant="danger"
          onClick={handleResignClick}
          disabled={disabled}
          className="flex-1"
        >
          Resign
        </Button>

        {isPlayerTurn && (
          <div className="flex items-center gap-2 px-4 py-2 bg-accent-primary/20 rounded-lg border border-accent-primary">
            <div className="w-2 h-2 bg-accent-primary rounded-full animate-pulse" />
            <span className="text-body-small font-semibold text-accent-primary">
              Your Turn
            </span>
          </div>
        )}
      </div>

      <ConfirmDialog
        isOpen={showResignConfirm}
        onClose={() => setShowResignConfirm(false)}
        onConfirm={handleConfirmResign}
        title="Resign Game"
        description="Are you sure you want to resign? This will end the game and you will lose."
        confirmText="Resign"
        variant="danger"
      />
    </>
  );
}
