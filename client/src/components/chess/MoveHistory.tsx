import { formatMoveHistory } from '../../utils/chessUtils';
import { Card } from '../ui/Card';
import type { MoveHistoryEntry } from '../../types/chess';

interface MoveHistoryProps {
  moveHistory: MoveHistoryEntry[];
}

export default function MoveHistory({ moveHistory }: MoveHistoryProps) {
  const formattedMoves = formatMoveHistory(moveHistory);

  return (
    <Card className="h-full overflow-hidden flex flex-col">
      <h3 className="text-heading-subsection font-bold text-text-primary mb-4">
        Move History
      </h3>

      <div className="flex-1 overflow-y-auto space-y-1 pr-2 custom-scrollbar">
        {formattedMoves.length === 0 ? (
          <p className="text-body-small text-text-tertiary italic">
            No moves yet
          </p>
        ) : (
          formattedMoves.map((move, index) => (
            <div
              key={index}
              className="text-body-base text-text-secondary font-mono py-1 px-2 rounded hover:bg-bg-secondary transition-colors"
            >
              {move}
            </div>
          ))
        )}
      </div>
    </Card>
  );
}
