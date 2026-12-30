import { useState } from 'react';
import Chessboard from './Chessboard';
import Button from '../ui/Button';
import { Card } from '../ui/Card';
import { getFenAtMoveStep } from '../../utils/chessUtils';
import { speechSynthesisService } from '../../services/speechSynthesis.service';
import type { GameState } from '../../types/chess';

interface GameReviewProps {
  match: any;
  gameState: GameState;
  onReturnToDashboard: () => void;
}

export default function GameReview({
  match,
  gameState,
  onReturnToDashboard,
}: GameReviewProps) {
  const moveHistory = gameState.moveHistory || [];
  const [reviewStep, setReviewStep] = useState<number>(moveHistory.length);

  const currentFen = getFenAtMoveStep(moveHistory, reviewStep);

  const reviewGameState: GameState = {
    ...gameState,
    fen: currentFen,
    currentTurn: reviewStep % 2 === 0 ? 'WHITE' : 'BLACK',
  };

  const handleFirst = () => {
    setReviewStep(0);
    speechSynthesisService.speak('Initial starting position.');
  };

  const handlePrevious = () => {
    setReviewStep((prev) => {
      const next = Math.max(0, prev - 1);
      if (next > 0 && moveHistory[next - 1]) {
        const m = moveHistory[next - 1];
        speechSynthesisService.speak(`Move ${Math.floor((next - 1) / 2) + 1}. ${m.san || 'Move'}`);
      } else {
        speechSynthesisService.speak('Initial starting position.');
      }
      return next;
    });
  };

  const handleNext = () => {
    setReviewStep((prev) => {
      const next = Math.min(moveHistory.length, prev + 1);
      if (next > 0 && moveHistory[next - 1]) {
        const m = moveHistory[next - 1];
        speechSynthesisService.speak(`Move ${Math.floor((next - 1) / 2) + 1}. ${m.san || 'Move'}`);
      }
      return next;
    });
  };

  const handleLast = () => {
    setReviewStep(moveHistory.length);
    speechSynthesisService.speak('Final game position.');
  };

  const handleJumpToStep = (step: number) => {
    setReviewStep(step);
    if (step > 0 && moveHistory[step - 1]) {
      const m = moveHistory[step - 1];
      speechSynthesisService.speak(`Jumped to move ${Math.floor((step - 1) / 2) + 1}. ${m.san || 'Move'}`);
    } else {
      speechSynthesisService.speak('Jumped to initial starting position.');
    }
  };

  const whitePlayer = match.players?.find((p: any) => p.color === 'WHITE')?.user?.username || 'White';
  const blackPlayer = match.players?.find((p: any) => p.color === 'BLACK')?.user?.username || 'Black';

  return (
    <div className="min-h-screen bg-bg-primary py-8">
      <div className="container-page space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-bg-secondary p-4 rounded-xl border border-border-primary">
          <div>
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-accent-primary/20 text-accent-primary mb-2 inline-block">
              POST-GAME ANALYSIS & REVIEW
            </span>
            <h1 className="text-heading-section font-bold text-text-primary">
              {whitePlayer} vs {blackPlayer}
            </h1>
            <p className="text-body-small text-text-secondary mt-1">
              Result: <span className="font-semibold text-text-primary">{match.gameResult || gameState.gameResult || 'Completed'}</span> ({match.gameEndReason || gameState.gameEndReason || 'Normal'})
            </p>
          </div>
          <Button variant="primary" onClick={onReturnToDashboard}>
            Return to Dashboard
          </Button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column - Navigation Controls & Move List */}
          <div className="space-y-6 lg:col-span-1">
            {/* Navigation Controls Card */}
            <Card>
              <h3 className="text-heading-subsection font-bold text-text-primary mb-4">
                Review Controls
              </h3>
              <div className="grid grid-cols-4 gap-2 mb-4">
                <Button variant="outline" onClick={handleFirst} title="First Move">
                  {'|<'}
                </Button>
                <Button variant="outline" onClick={handlePrevious} title="Previous Move">
                  {'<'}
                </Button>
                <Button variant="outline" onClick={handleNext} title="Next Move">
                  {'>'}
                </Button>
                <Button variant="outline" onClick={handleLast} title="Last Move">
                  {'>|'}
                </Button>
              </div>
              <p className="text-body-small text-text-secondary text-center">
                Position: Move {reviewStep} of {moveHistory.length}
              </p>
            </Card>

            {/* Move History List */}
            <Card className="max-h-[400px] overflow-y-auto">
              <h3 className="text-heading-subsection font-bold text-text-primary mb-4">
                Move History
              </h3>
              {moveHistory.length === 0 ? (
                <p className="text-body-small text-text-tertiary text-center py-4">
                  No moves recorded in this game.
                </p>
              ) : (
                <div className="space-y-1 font-mono text-sm">
                  {Array.from({ length: Math.ceil(moveHistory.length / 2) }).map((_, idx) => {
                    const whiteIdx = idx * 2;
                    const blackIdx = idx * 2 + 1;
                    const whiteMove = moveHistory[whiteIdx];
                    const blackMove = moveHistory[blackIdx];

                    return (
                      <div key={idx} className="flex items-center gap-2 py-1 px-2 rounded hover:bg-bg-tertiary">
                        <span className="w-8 text-text-tertiary font-bold">{idx + 1}.</span>
                        <button
                          onClick={() => handleJumpToStep(whiteIdx + 1)}
                          className={`flex-1 text-left px-2 py-0.5 rounded transition-colors ${
                            reviewStep === whiteIdx + 1
                              ? 'bg-accent-primary text-bg-primary font-bold'
                              : 'text-text-primary hover:bg-bg-tertiary'
                          }`}
                        >
                          {whiteMove?.san || ''}
                        </button>
                        {blackMove && (
                          <button
                            onClick={() => handleJumpToStep(blackIdx + 1)}
                            className={`flex-1 text-left px-2 py-0.5 rounded transition-colors ${
                              reviewStep === blackIdx + 1
                                ? 'bg-accent-primary text-bg-primary font-bold'
                                : 'text-text-primary hover:bg-bg-tertiary'
                            }`}
                          >
                            {blackMove.san || ''}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </Card>
          </div>

          {/* Right Column - Read-Only Chessboard */}
          <div className="lg:col-span-2">
            <div className="bg-bg-secondary p-4 rounded-xl border border-border-primary space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-body-base font-semibold text-text-secondary">
                  Reviewing Position (Step {reviewStep} / {moveHistory.length})
                </span>
                <span className="text-body-small text-accent-primary font-semibold">
                  Read-Only Mode
                </span>
              </div>
              <Chessboard
                gameState={reviewGameState}
                playerColor="WHITE"
                onMove={async () => {}}
                disabled={true}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
