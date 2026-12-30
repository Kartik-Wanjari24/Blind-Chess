import type { GameStatus } from '../../types/chess';

interface GameStatusProps {
  gameStatus: GameStatus | null;
  currentTurn: 'WHITE' | 'BLACK' | null;
  gameResult?: 'WHITE_WIN' | 'BLACK_WIN' | 'DRAW' | 'STALEMATE' | null;
  gameEndReason?: string | null;
}

export default function GameStatusDisplay({
  gameStatus,
  currentTurn,
  gameResult,
  gameEndReason,
}: GameStatusProps) {
  if (!gameStatus) return null;

  // Game over state
  if (gameResult) {
    let resultText = '';
    let resultColor = 'text-text-primary';

    switch (gameResult) {
      case 'WHITE_WIN':
        resultText = '⚪ White Wins!';
        resultColor = 'text-white';
        break;
      case 'BLACK_WIN':
        resultText = '⚫ Black Wins!';
        resultColor = 'text-gray-900';
        break;
      case 'DRAW':
        resultText = 'Draw';
        resultColor = 'text-text-secondary';
        break;
      case 'STALEMATE':
        resultText = 'Stalemate';
        resultColor = 'text-text-secondary';
        break;
    }

    return (
      <div className="bg-bg-secondary rounded-lg p-4 border-2 border-accent-primary">
        <div className={`text-heading-subsection font-bold ${resultColor} mb-2`}>
          {resultText}
        </div>
        {gameEndReason && (
          <div className="text-body-small text-text-tertiary">
            {gameEndReason.replace(/_/g, ' ')}
          </div>
        )}
      </div>
    );
  }

  // Active game state
  return (
    <div className="space-y-3">
      {/* Current turn */}
      <div className="bg-bg-secondary rounded-lg p-4 flex items-center justify-between">
        <span className="text-body-base text-text-secondary">Current Turn:</span>
        <span className={`text-heading-subsection font-bold ${currentTurn === 'WHITE' ? 'text-white' : 'text-gray-900'}`}>
          {currentTurn === 'WHITE' ? '⚪ White' : '⚫ Black'}
        </span>
      </div>

      {/* Check indicator */}
      {gameStatus.isCheck && (
        <div className="bg-error/20 border-2 border-error rounded-lg p-3 flex items-center gap-2">
          <span className="text-2xl">⚠️</span>
          <span className="text-body-base font-bold text-error">
            Check!
          </span>
        </div>
      )}

      {/* Game state info */}
      {(gameStatus.isThreefoldRepetition || gameStatus.isInsufficientMaterial) && (
        <div className="bg-warning/20 border border-warning rounded-lg p-2 text-body-small text-text-secondary">
          {gameStatus.isThreefoldRepetition && 'Threefold repetition possible'}
          {gameStatus.isInsufficientMaterial && 'Insufficient material for checkmate'}
        </div>
      )}
    </div>
  );
}
