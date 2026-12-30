import Modal from '../ui/Modal';
import Button from '../ui/Button';

interface PromotionDialogProps {
  isOpen: boolean;
  onSelect: (piece: 'q' | 'r' | 'b' | 'n') => void;
  onClose: () => void;
  color: 'w' | 'b';
}

export default function PromotionDialog({
  isOpen,
  onSelect,
  onClose,
  color,
}: PromotionDialogProps) {
  const pieces: Array<{ type: 'q' | 'r' | 'b' | 'n'; name: string; symbol: string }> = [
    { type: 'q', name: 'Queen', symbol: color === 'w' ? '♕' : '♛' },
    { type: 'r', name: 'Rook', symbol: color === 'w' ? '♖' : '♜' },
    { type: 'b', name: 'Bishop', symbol: color === 'w' ? '♗' : '♝' },
    { type: 'n', name: 'Knight', symbol: color === 'w' ? '♘' : '♞' },
  ];

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Promote Pawn">
      <div className="space-y-4">
        <p className="text-body-base text-text-secondary">
          Choose a piece to promote your pawn:
        </p>

        <div className="grid grid-cols-2 gap-4">
          {pieces.map((piece) => (
            <button
              key={piece.type}
              onClick={() => onSelect(piece.type)}
              className="
                flex flex-col items-center justify-center
                p-6 rounded-lg
                bg-bg-secondary hover:bg-bg-tertiary
                border-2 border-transparent hover:border-accent-primary
                transition-all duration-150
                group
              "
            >
              <span className="text-6xl mb-2 group-hover:scale-110 transition-transform">
                {piece.symbol}
              </span>
              <span className="text-body-base font-semibold text-text-primary">
                {piece.name}
              </span>
            </button>
          ))}
        </div>

        <Button variant="secondary" fullWidth onClick={onClose}>
          Cancel
        </Button>
      </div>
    </Modal>
  );
}
