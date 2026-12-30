import { getPieceSymbol } from '../../utils/chessUtils';

interface PieceProps {
  piece: string | null;
  isDragging?: boolean;
}

export default function Piece({ piece, isDragging = false }: PieceProps) {
  if (!piece) return null;

  const symbol = getPieceSymbol(piece);
  const isWhite = piece[0] === 'w';

  return (
    <div
      className={`
        absolute inset-0 flex items-center justify-center
        text-4xl md:text-5xl lg:text-6xl font-serif select-none cursor-grab active:cursor-grabbing
        transition-transform duration-200 ease-out
        ${isWhite ? 'text-[#fffcf5]' : 'text-[#1a1612]'}
        ${isDragging ? 'opacity-40 scale-95' : 'opacity-100 hover:scale-110'}
      `}
      style={{
        filter: isWhite
          ? 'drop-shadow(0 2px 3px rgba(0,0,0,0.7)) drop-shadow(0 0 1px rgba(255,255,255,0.9))'
          : 'drop-shadow(0 2px 3px rgba(255,255,255,0.25)) drop-shadow(0 0 2px rgba(0,0,0,0.9))',
      }}
      aria-label={`${isWhite ? 'White' : 'Black'} ${piece[1]}`}
    >
      {symbol}
    </div>
  );
}
