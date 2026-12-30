import { useState, useEffect, useRef } from 'react';
import { parseFen, coordsToSquare, squareToCoords, getPieceAccessibleName, getLegalMovesForSquare } from '../../utils/chessUtils';
import { soundService } from '../../services/sound.service';
import { speechSynthesisService } from '../../services/speechSynthesis.service';
import Square from './Square';
import type { ChessMove, GameState } from '../../types/chess';

interface ChessboardProps {
  gameState: GameState;
  playerColor: 'WHITE' | 'BLACK';
  onMove: (move: ChessMove) => Promise<void>;
  disabled?: boolean;
}

export default function Chessboard({
  gameState,
  playerColor,
  onMove,
  disabled = false,
}: ChessboardProps) {
  const [board, setBoard] = useState<(string | null)[][]>([[]]);
  const [selectedSquare, setSelectedSquare] = useState<string | null>(null);
  const [legalMoves, setLegalMoves] = useState<string[]>([]);
  const [lastMove, setLastMove] = useState<{ from: string; to: string } | null>(null);
  const [checkSquare, setCheckSquare] = useState<string | null>(null);
  const [focusedRow, setFocusedRow] = useState<number>(0);
  const [focusedCol, setFocusedCol] = useState<number>(0);
  const squareRefs = useRef<(HTMLDivElement | null)[][]>(
    Array(8).fill(null).map(() => Array(8).fill(null))
  );
  const prevMoveCountRef = useRef<number>(gameState.moveHistory.length);

  // Parse FEN to board state & handle sound effects on move updates
  useEffect(() => {
    if (gameState.fen) {
      const parsedBoard = parseFen(gameState.fen);
      setBoard(parsedBoard);

      // Sound and move history tracking
      const currentMoveCount = gameState.moveHistory.length;
      if (currentMoveCount > prevMoveCountRef.current) {
        const lastMoveEntry = gameState.moveHistory[currentMoveCount - 1];
        setLastMove({ from: lastMoveEntry.from, to: lastMoveEntry.to });

        // Play appropriate sound & announce via speech
        if (gameState.gameStatus?.isCheckmate) {
          soundService.playCheckmate();
          speechSynthesisService.speak('Checkmate. Game over.');
        } else if (gameState.gameStatus?.isCheck) {
          soundService.playCheck();
          speechSynthesisService.speak('Check! Your king is under attack.');
        } else if (lastMoveEntry.san?.includes('x')) {
          soundService.playCapture();
          speechSynthesisService.speak(`Capture on ${lastMoveEntry.to.toUpperCase()}`);
        } else if (lastMoveEntry.san === 'O-O' || lastMoveEntry.san === 'O-O-O') {
          soundService.playCastle();
          speechSynthesisService.speak('Castling move executed.');
        } else if (lastMoveEntry.promotion) {
          soundService.playPromote();
          speechSynthesisService.speak('Pawn promotion.');
        } else {
          soundService.playMove();
          speechSynthesisService.speak(`Move to ${lastMoveEntry.to.toUpperCase()}`);
        }

        prevMoveCountRef.current = currentMoveCount;
      } else if (currentMoveCount === 0) {
        setLastMove(null);
        prevMoveCountRef.current = 0;
      }

      // Check for check state square highlighting
      if (gameState.gameStatus?.isCheck) {
        const targetColor = gameState.currentTurn === 'WHITE' ? 'wk' : 'bk';
        let found = false;
        for (let row = 0; row < 8; row++) {
          for (let col = 0; col < 8; col++) {
            if (parsedBoard[row][col] === targetColor) {
              setCheckSquare(coordsToSquare(row, col));
              found = true;
              break;
            }
          }
          if (found) break;
        }
      } else {
        setCheckSquare(null);
      }
    }
  }, [gameState.fen, gameState.moveHistory, gameState.gameStatus, gameState.currentTurn]);

  const handleSquareClick = async (row: number, col: number) => {
    if (disabled) return;

    const square = coordsToSquare(row, col);
    const piece = board[row][col];

    // If a square is selected and this is a legal move, make the move
    if (selectedSquare && legalMoves.includes(square)) {
      const move: ChessMove = {
        from: selectedSquare,
        to: square,
      };

      const fromCoords = squareToCoords(selectedSquare);
      const selectedPiece = board[fromCoords.row][fromCoords.col];
      if (selectedPiece && selectedPiece[1] === 'p' && (row === 0 || row === 7)) {
        move.promotion = 'q';
      }

      try {
        await onMove(move);
        setSelectedSquare(null);
        setLegalMoves([]);
      } catch (error) {
        soundService.playError();
        speechSynthesisService.speak('Invalid move.');
        console.error('Move failed:', error);
      }
      return;
    }

    // If clicking on own piece, select it
    if (piece) {
      const pieceColor = piece[0];
      const isOwnPiece =
        (playerColor === 'WHITE' && pieceColor === 'w') ||
        (playerColor === 'BLACK' && pieceColor === 'b');

      if (isOwnPiece && gameState.currentTurn === playerColor) {
        setSelectedSquare(square);
        // Fetch legal moves for square
        try {
          if (gameState.fen) {
            const moves = getLegalMovesForSquare(gameState.fen, square);
            setLegalMoves(moves);
            speechSynthesisService.speak(`Selected ${getPieceAccessibleName(piece)} on ${square.toUpperCase()}. ${moves.length} legal moves available.`);
          }
        } catch {
          setLegalMoves([]);
        }
      } else {
        setSelectedSquare(null);
        setLegalMoves([]);
        speechSynthesisService.speak(`Square ${square.toUpperCase()}, ${getPieceAccessibleName(piece)}.`);
      }
    } else {
      setSelectedSquare(null);
      setLegalMoves([]);
      speechSynthesisService.speak(`Square ${square.toUpperCase()}, empty.`);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent, row: number, col: number) => {
    let nextRow = row;
    let nextCol = col;

    if (e.key === 'ArrowUp') {
      nextRow = Math.max(0, row - 1);
      e.preventDefault();
    } else if (e.key === 'ArrowDown') {
      nextRow = Math.min(7, row + 1);
      e.preventDefault();
    } else if (e.key === 'ArrowLeft') {
      nextCol = Math.max(0, col - 1);
      e.preventDefault();
    } else if (e.key === 'ArrowRight') {
      nextCol = Math.min(7, col + 1);
      e.preventDefault();
    } else if (e.key === 'Enter' || e.key === ' ') {
      const actualRow = playerColor === 'BLACK' ? 7 - row : row;
      const actualCol = playerColor === 'BLACK' ? 7 - col : col;
      handleSquareClick(actualRow, actualCol);
      e.preventDefault();
      return;
    } else {
      return;
    }

    setFocusedRow(nextRow);
    setFocusedCol(nextCol);
    squareRefs.current[nextRow]?.[nextCol]?.focus();

    const actualRow = playerColor === 'BLACK' ? 7 - nextRow : nextRow;
    const actualCol = playerColor === 'BLACK' ? 7 - nextCol : nextCol;
    const squareName = coordsToSquare(actualRow, actualCol).toUpperCase();
    const piece = board[actualRow][actualCol];
    speechSynthesisService.speak(`${squareName}, ${getPieceAccessibleName(piece)}`);
  };

  const handleDragStart = (e: React.DragEvent, row: number, col: number) => {
    if (disabled) {
      e.preventDefault();
      return;
    }

    const square = coordsToSquare(row, col);
    const piece = board[row][col];

    if (!piece) {
      e.preventDefault();
      return;
    }

    const pieceColor = piece[0];
    const isOwnPiece =
      (playerColor === 'WHITE' && pieceColor === 'w') ||
      (playerColor === 'BLACK' && pieceColor === 'b');

    if (!isOwnPiece || gameState.currentTurn !== playerColor) {
      e.preventDefault();
      return;
    }

    e.dataTransfer.setData('text/plain', square);
    setSelectedSquare(square);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = async (e: React.DragEvent, row: number, col: number) => {
    e.preventDefault();

    const fromSquare = e.dataTransfer.getData('text/plain');
    const toSquare = coordsToSquare(row, col);

    if (!fromSquare || fromSquare === toSquare) {
      setSelectedSquare(null);
      return;
    }

    const move: ChessMove = {
      from: fromSquare,
      to: toSquare,
    };

    const fromCoords = squareToCoords(fromSquare);
    const piece = board[fromCoords.row][fromCoords.col];
    if (piece && piece[1] === 'p' && (row === 0 || row === 7)) {
      move.promotion = 'q';
    }

    try {
      await onMove(move);
      setSelectedSquare(null);
      setLegalMoves([]);
    } catch (error) {
      soundService.playError();
      speechSynthesisService.speak('Invalid move.');
      console.error('Move failed:', error);
      setSelectedSquare(null);
    }
  };

  if (!board || board.length === 0 || board.length !== 8) {
    return (
      <div className="w-full aspect-square bg-bg-secondary rounded-xl flex items-center justify-center shadow-inner">
        <p className="text-text-tertiary">Loading board...</p>
      </div>
    );
  }

  // Flip board for black player
  const displayBoard = playerColor === 'BLACK' ? [...board].reverse().map(row => [...row].reverse()) : board;

  return (
    <div
      role="grid"
      aria-label="Chessboard. Use arrow keys to navigate squares, Enter or Space to select or move."
      className="w-full max-w-[640px] mx-auto aspect-square bg-[#4a6b35] p-3 md:p-4 rounded-xl shadow-2xl border-4 border-[#334c24] relative"
    >
      {/* Board inner container */}
      <div className="w-full h-full rounded-lg overflow-hidden shadow-[inset_0_2px_8px_rgba(0,0,0,0.6)] border-2 border-[#223318]">
        <div className="w-full h-full grid grid-cols-8 grid-rows-8">
          {displayBoard.map((row, rowIndex) =>
            row.map((piece, colIndex) => {
              const actualRow = playerColor === 'BLACK' ? 7 - rowIndex : rowIndex;
              const actualCol = playerColor === 'BLACK' ? 7 - colIndex : colIndex;
              const square = coordsToSquare(actualRow, actualCol);
              const isFocused = rowIndex === focusedRow && colIndex === focusedCol;

              return (
                <div
                  key={`${actualRow}-${actualCol}`}
                  ref={(el) => {
                    if (!squareRefs.current[rowIndex]) squareRefs.current[rowIndex] = [];
                    squareRefs.current[rowIndex][colIndex] = el;
                  }}
                >
                  <Square
                    row={rowIndex}
                    col={colIndex}
                    squareName={square.toUpperCase()}
                    piece={piece}
                    isSelected={selectedSquare === square}
                    isLegalMove={legalMoves.includes(square)}
                    isLastMove={
                      lastMove !== null &&
                      (lastMove.from === square || lastMove.to === square)
                    }
                    isCheck={checkSquare === square}
                    tabIndex={isFocused ? 0 : -1}
                    onClick={() => {
                      setFocusedRow(rowIndex);
                      setFocusedCol(colIndex);
                      handleSquareClick(actualRow, actualCol);
                    }}
                    onKeyDown={(e) => handleKeyDown(e, rowIndex, colIndex)}
                    onDragStart={(e) => handleDragStart(e, actualRow, actualCol)}
                    onDragOver={handleDragOver}
                    onDrop={(e) => handleDrop(e, actualRow, actualCol)}
                  />
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
