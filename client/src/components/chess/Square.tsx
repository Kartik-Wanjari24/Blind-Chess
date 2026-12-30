import { isLightSquare, getPieceAccessibleName } from '../../utils/chessUtils';
import Piece from './Piece';

interface SquareProps {
  row: number;
  col: number;
  squareName: string;
  piece: string | null;
  isSelected: boolean;
  isLegalMove: boolean;
  isLastMove: boolean;
  isCheck: boolean;
  tabIndex?: number;
  onClick: () => void;
  onKeyDown?: (e: React.KeyboardEvent) => void;
  onDragStart: (e: React.DragEvent) => void;
  onDragOver: (e: React.DragEvent) => void;
  onDrop: (e: React.DragEvent) => void;
}

export default function Square({
  row,
  col,
  squareName,
  piece,
  isSelected,
  isLegalMove,
  isLastMove,
  isCheck,
  tabIndex = -1,
  onClick,
  onKeyDown,
  onDragStart,
  onDragOver,
  onDrop,
}: SquareProps) {
  const isLight = isLightSquare(row, col);

  // Professional green & cream palette styling
  let bgColor = isLight ? 'bg-[#EEEED2]' : 'bg-[#789653]';

  // Highlight states
  if (isCheck) {
    bgColor = 'bg-red-600/90 animate-pulse';
  } else if (isSelected) {
    bgColor = isLight ? 'bg-[#f5f682]' : 'bg-[#bbc451] ring-2 ring-[#a3ab3e] ring-inset';
  } else if (isLastMove) {
    bgColor = isLight ? 'bg-[#d8e16d]' : 'bg-[#98b356]';
  }

  const pieceName = getPieceAccessibleName(piece);
  const accessibleLabel = `${squareName}, ${pieceName}${isLegalMove ? ', legal move' : ''}${isSelected ? ', selected' : ''}${isCheck ? ', check' : ''}`;

  return (
    <div
      role="gridcell"
      aria-label={accessibleLabel}
      aria-selected={isSelected}
      tabIndex={tabIndex}
      className={`
        relative w-full aspect-square
        ${bgColor}
        ${isLegalMove ? 'cursor-pointer ring-2 ring-accent-primary ring-inset' : piece ? 'cursor-grab' : ''}
        transition-all duration-150 ease-in-out
        flex items-center justify-center
        focus:outline-none focus:ring-4 focus:ring-accent-primary focus:z-20
      `}
      onClick={onClick}
      onKeyDown={onKeyDown}
      onDragOver={onDragOver}
      onDrop={onDrop}
      draggable={!!piece}
      onDragStart={onDragStart}
    >
      {/* Subtle inner shadow for depth */}
      <div className="absolute inset-0 shadow-[inset_0_1px_3px_rgba(0,0,0,0.15)] pointer-events-none" />

      {/* Legal move indicator */}
      {isLegalMove && (
        <div className="absolute inset-0 flex items-center justify-center z-10 pointer-events-none">
          <div
            className={`
              ${
                piece
                  ? 'w-12 h-12 md:w-14 md:h-14 border-4 border-[#c69a62] rounded-full shadow-md animate-pulse'
                  : 'w-4 h-4 md:w-5 md:h-5 bg-[#c69a62]/70 rounded-full shadow-sm'
              }
            `}
          />
        </div>
      )}

      {/* Chess piece */}
      {piece && <Piece piece={piece} />}

      {/* Coordinate labels */}
      {col === 0 && (
        <span className="absolute left-1 top-0.5 text-[10px] md:text-xs font-semibold opacity-50 pointer-events-none select-none">
          {8 - row}
        </span>
      )}
      {row === 7 && (
        <span className="absolute right-1 bottom-0.5 text-[10px] md:text-xs font-semibold opacity-50 pointer-events-none select-none">
          {String.fromCharCode(97 + col)}
        </span>
      )}
    </div>
  );
}
