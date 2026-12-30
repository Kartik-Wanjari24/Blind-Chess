import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import Button from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import Spinner from '../components/ui/Spinner';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import { useToast } from '../components/ui/Toast';
import { useAuth } from '../context/AuthContext';
import { API_BASE_URL } from '../config/api';
import Chessboard from '../components/chess/Chessboard';
import MoveHistory from '../components/chess/MoveHistory';
import GameStatusDisplay from '../components/chess/GameStatus';
import GameControls from '../components/chess/GameControls';
import GameSettingsModal from '../components/chess/GameSettingsModal';
import VoiceControl, { VoiceControlHandle } from '../components/voice/VoiceControl';
import ChessClock from '../components/chess/ChessClock';
import GameReview from '../components/chess/GameReview';
import CameraVerification from '../components/verification/CameraVerification';
import VerificationStatusDisplay from '../components/verification/VerificationStatus';
import { VerificationService } from '../services/verification.service';
import { socketService } from '../services/socket.service';
import { speechSynthesisService } from '../services/speechSynthesis.service';
import { VoiceMoveResolver } from '../utils/voiceMoveResolver';
import { getMoveSpeechAnnouncement, getCheckmateAnnouncement } from '../utils/chessUtils';
import type { ChessMove, GameState, MoveHistoryEntry } from '../types/chess';
import type { VerificationStatus } from '../types/verification';
import type { ChessCommand } from '../services/chessCommandParser.service';

interface Player {
  id: string;
  color: string;
  isCreator: boolean;
  user: {
    id: string;
    username: string;
  };
}

interface Match {
  id: string;
  roomCode: string;
  status: string;
  players: Player[];
  creator: {
    id: string;
    username: string;
  };
  fen?: string | null;
  pgn?: string | null;
  currentTurn?: 'WHITE' | 'BLACK' | null;
  moveHistory?: MoveHistoryEntry[];
  gameResult?: 'WHITE_WIN' | 'BLACK_WIN' | 'DRAW' | 'STALEMATE' | null;
  gameEndReason?: string | null;
  timeControlMinutes?: number | null;
  timeControlIncrement?: number;
  whiteTimeRemaining?: number | null;
  blackTimeRemaining?: number | null;
}

export default function MatchLobbyPage() {
  const { id } = useParams<{ id: string }>();
  const [match, setMatch] = useState<Match | null>(null);
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isStarting, setIsStarting] = useState(false);
  const [showVerification, setShowVerification] = useState(false);
  const [myVerificationStatus, setMyVerificationStatus] = useState<VerificationStatus | null>(null);
  const [isVerifyingOrSkipping, setIsVerifyingOrSkipping] = useState(false);
  const [showTerminateConfirm, setShowTerminateConfirm] = useState(false);
  const [isTerminating, setIsTerminating] = useState(false);
  const [showGameSettings, setShowGameSettings] = useState(false);
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { token, user } = useAuth();
  const lastAnnouncedMoveCountRef = useRef<number>(0);
  const checkmateAnnouncedRef = useRef<boolean>(false);
  const voiceControlRef = useRef<VoiceControlHandle>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const activeEl = document.activeElement;
      const tagName = activeEl?.tagName?.toLowerCase();
      const isEditable = activeEl?.getAttribute('contenteditable') === 'true';

      if (tagName === 'input' || tagName === 'textarea' || tagName === 'select' || isEditable) {
        return;
      }

      if (showVerification || showTerminateConfirm || showGameSettings) {
        return;
      }

      if (e.key.toLowerCase() === 'j') {
        if (!e.repeat) {
          e.preventDefault();
          voiceControlRef.current?.startListening();
        }
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'j') {
        e.preventDefault();
        voiceControlRef.current?.stopListening();
      }
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        voiceControlRef.current?.stopListening();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [showVerification, showTerminateConfirm, showGameSettings]);

  const playerColor = match?.players?.find(p => p.user.id === user?.id)?.color as 'WHITE' | 'BLACK' | undefined;

  useEffect(() => {
    if (!gameState || !playerColor) return;
    const moveHistory = gameState.moveHistory || [];

    if (moveHistory.length > lastAnnouncedMoveCountRef.current) {
      if (lastAnnouncedMoveCountRef.current === 0) {
        lastAnnouncedMoveCountRef.current = moveHistory.length;
      } else {
        for (let i = lastAnnouncedMoveCountRef.current; i < moveHistory.length; i++) {
          const moveEntry = moveHistory[i];
          const announcement = getMoveSpeechAnnouncement(moveEntry, moveEntry.playerColor, playerColor);
          speechSynthesisService.speak(announcement);
        }
        lastAnnouncedMoveCountRef.current = moveHistory.length;
      }
    }

    const isCheckmate = gameState.gameStatus?.isCheckmate || gameState.gameResult === 'WHITE_WIN' || gameState.gameResult === 'BLACK_WIN' || gameState.gameEndReason === 'CHECKMATE';
    if (isCheckmate && !checkmateAnnouncedRef.current && (gameState.gameResult || gameState.gameStatus?.isCheckmate)) {
      checkmateAnnouncedRef.current = true;
      const winningColor = gameState.gameResult === 'WHITE_WIN' ? 'WHITE' : (gameState.gameResult === 'BLACK_WIN' ? 'BLACK' : (gameState.currentTurn === 'WHITE' ? 'BLACK' : 'WHITE'));
      const announcement = getCheckmateAnnouncement(winningColor, playerColor);
      speechSynthesisService.speak(announcement);
    }
  }, [gameState, playerColor]);

  const handleTerminateMatch = async () => {
    if (!id) return;
    setIsTerminating(true);
    try {
      const response = await fetch(`${API_BASE_URL}/matches/${id}/terminate`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Failed to terminate match');
      showToast('Match terminated successfully', 'success');
      navigate('/dashboard');
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Failed to terminate match', 'error');
    } finally {
      setIsTerminating(false);
      setShowTerminateConfirm(false);
    }
  };

  const fetchVerificationStatus = async () => {
    if (!id || !token) return;
    try {
      const status = await VerificationService.getVerificationStatus(id, token);
      if (status) {
        setMyVerificationStatus(status.status as VerificationStatus);
      }
    } catch (err) {
      console.error('Failed to fetch verification status:', err);
    }
  };

  const fetchMatch = async () => {
    if (!id) return;

    try {
      const response = await fetch(`${API_BASE_URL}/matches/${id}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      let data;
      try {
        data = await response.json();
      } catch (jsonError) {
        console.error('Failed to parse JSON response:', jsonError);
        throw new Error('Invalid server response');
      }

      if (!response.ok) {
        throw new Error(data.error || 'Failed to fetch match');
      }

      setMatch(data.data.match);
      await fetchVerificationStatus();

      if (data.data.match.status === 'IN_PROGRESS' || data.data.match.status === 'COMPLETED' || data.data.match.status === 'TERMINATED') {
        await fetchGameState();
      }
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : 'Failed to load match',
        'error'
      );
      navigate('/dashboard');
    } finally {
      setIsLoading(false);
    }
  };

  const fetchGameState = async () => {
    if (!id) return;

    try {
      const response = await fetch(`${API_BASE_URL}/matches/${id}/state`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) return;

      const data = await response.json();
      if (data.success && data.data) {
        setGameState({
          fen: data.data.fen,
          pgn: data.data.pgn,
          currentTurn: data.data.currentTurn,
          moveHistory: data.data.moveHistory || [],
          gameStatus: data.data.gameStatus,
          gameResult: data.data.gameResult,
          gameEndReason: data.data.gameEndReason,
          whiteTimeRemaining: data.data.whiteTimeRemaining,
          blackTimeRemaining: data.data.blackTimeRemaining,
        });
      }
    } catch (error) {
      console.error('Failed to fetch game state:', error);
    }
  };

  const handleStartGame = async () => {
    if (!id) return;

    setIsStarting(true);
    try {
      const response = await fetch(`${API_BASE_URL}/matches/${id}/start`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to start game');
      }

      showToast('Game started!', 'success');
      speechSynthesisService.speak('Game started. Good luck!');
      await fetchMatch();
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : 'Failed to start game',
        'error'
      );
    } finally {
      setIsStarting(false);
    }
  };

  const handleMove = async (move: ChessMove) => {
    if (!id) return;

    try {
      const response = await fetch(`${API_BASE_URL}/matches/${id}/move`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(move),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Invalid move');
      }

      await fetchGameState();
      await fetchMatch();

      if (data.data.isCheckmate) {
        showToast('Checkmate!', 'success');
        speechSynthesisService.speak('Checkmate! Game over.');
      } else if (data.data.isCheck) {
        showToast('Check!', 'info');
        speechSynthesisService.speak('Check!');
      }
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : 'Failed to make move',
        'error'
      );
      throw error;
    }
  };

  const handleResign = async () => {
    if (!id) return;

    try {
      const response = await fetch(`${API_BASE_URL}/matches/${id}/resign`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to resign');
      }

      showToast('You have resigned', 'info');
      speechSynthesisService.speak('You have resigned. Game over.');
      await fetchMatch();
      await fetchGameState();
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : 'Failed to resign',
        'error'
      );
    }
  };

  useEffect(() => {
    if (!id || !token) return;

    fetchMatch();
    const interval = setInterval(fetchMatch, 4000);

    socketService.connect(token);
    socketService.joinMatch(id);

    socketService.onMoveConfirmed(async () => {
      await fetchGameState();
      await fetchMatch();
    });

    socketService.onGameCompleted(async (data: any) => {
      if (data && data.status === 'TERMINATED') {
        speechSynthesisService.speak('Match terminated by your opponent.');
        showToast('Match terminated by your opponent', 'info');
        navigate('/dashboard');
      } else {
        await fetchGameState();
        await fetchMatch();
      }
    });

    return () => {
      clearInterval(interval);
      socketService.leaveMatch(id);
      socketService.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, token]);

  const handleCommandParsed = (command: ChessCommand) => {
    if (!gameState || !gameState.fen || !playerColor) return;
    const resolution = VoiceMoveResolver.resolveCommand(command, gameState.fen, playerColor);
    if (resolution.clarificationNeeded) {
      speechSynthesisService.speak(resolution.clarificationNeeded);
      showToast(resolution.clarificationNeeded, 'info');
    } else if (resolution.infoResponse) {
      speechSynthesisService.speak(resolution.infoResponse);
      showToast(resolution.infoResponse, 'info');
    } else if (resolution.error) {
      speechSynthesisService.speak(resolution.error);
      showToast(resolution.error, 'error');
    } else if (resolution.success && resolution.move) {
      handleMove(resolution.move);
      speechSynthesisService.speak(`Moving piece from ${resolution.move.from} to ${resolution.move.to}`);
    }
  };

  const handleLeave = async () => {
    if (!id) return;

    try {
      const response = await fetch(`${API_BASE_URL}/matches/${id}/leave`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      let data;
      try {
        data = await response.json();
      } catch (jsonError) {
        console.error('Failed to parse JSON response:', jsonError);
        throw new Error('Invalid server response');
      }

      if (!response.ok) {
        throw new Error(data.error || 'Failed to leave match');
      }

      showToast('Left match successfully', 'success');
      navigate('/dashboard');
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : 'Failed to leave match',
        'error'
      );
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-bg-primary flex items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  if (!match) {
    return null;
  }

  // Render Post-Game Review Screen if match is completed or terminated
  if (match.status === 'COMPLETED' || match.status === 'TERMINATED' || gameState?.gameResult || match.gameResult) {
    return (
      <GameReview
        match={match}
        gameState={gameState || { fen: match.fen || null, pgn: match.pgn || null, currentTurn: null, moveHistory: match.moveHistory || [], gameStatus: null, gameResult: match.gameResult, gameEndReason: match.gameEndReason }}
        onReturnToDashboard={() => navigate('/dashboard')}
      />
    );
  }

  const formattedCode = match.roomCode.length === 6
    ? `${match.roomCode.slice(0, 3)}-${match.roomCode.slice(3)}`
    : match.roomCode;

  const isGameInProgress = match.status === 'IN_PROGRESS';
  const canStartGame = match.status === 'READY';

  // Render camera verification view
  if (showVerification) {
    return (
      <div className="min-h-screen bg-bg-primary py-8">
        <div className="container-page">
          <CameraVerification
            matchId={id!}
            authToken={token!}
            onVerified={async (confidence) => {
              showToast(`Verification successful! (Confidence: ${(confidence * 100).toFixed(0)}%)`, 'success');
              setShowVerification(false);
              await fetchVerificationStatus();
              await fetchMatch();
            }}
            onSkip={async () => {
              setShowVerification(false);
              await fetchVerificationStatus();
              await fetchMatch();
            }}
            onError={(err) => showToast(err, 'error')}
          />
        </div>
      </div>
    );
  }

  // Render game board if match is in progress
  if (isGameInProgress && gameState && playerColor) {
    const isPlayerTurn = gameState.currentTurn === playerColor;
    const opponentColor = playerColor === 'WHITE' ? 'BLACK' : 'WHITE';
    const playerUser = match.players.find(p => p.color === playerColor)?.user;
    const opponentUser = match.players.find(p => p.color === opponentColor)?.user;

    const whiteTime = (gameState as any)?.whiteTimeRemaining ?? match.whiteTimeRemaining ?? null;
    const blackTime = (gameState as any)?.blackTimeRemaining ?? match.blackTimeRemaining ?? null;

    const playerTime = playerColor === 'WHITE' ? whiteTime : blackTime;
    const opponentTime = opponentColor === 'WHITE' ? whiteTime : blackTime;
    const currentTurn = gameState.currentTurn;

    return (
      <div className="min-h-screen bg-bg-primary">
        {/* Header */}
        <header className="bg-bg-secondary border-b border-border-primary">
          <div className="container-page py-4">
            <div className="flex items-center justify-between">
              <h1 className="text-heading-subsection font-bold text-text-primary">
                Chess Game
              </h1>
              <div className="flex items-center gap-4">
                <div className="text-body-small text-text-secondary">
                  Playing as <span className="font-bold text-text-primary">{playerColor}</span>
                </div>
                <Button
                  variant="outline"
                  onClick={() => setShowGameSettings(true)}
                  className="flex items-center gap-1.5 text-xs py-1.5 px-3"
                  aria-label="Game Settings"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                  Settings
                </Button>
                <Button
                  variant="danger"
                  onClick={() => setShowTerminateConfirm(true)}
                  className="bg-error/80 hover:bg-error text-white text-xs py-1.5 px-3"
                >
                  Terminate Match
                </Button>
              </div>
            </div>
          </div>
        </header>

        {/* Main Game Content */}
        <main className="container-page py-8">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left Column - Game Status & Move History */}
            <div className="space-y-6">
              <GameStatusDisplay
                gameStatus={gameState.gameStatus}
                currentTurn={gameState.currentTurn}
                gameResult={gameState.gameResult}
                gameEndReason={gameState.gameEndReason}
              />

              <GameControls
                onResign={handleResign}
                disabled={!!gameState.gameResult}
                isPlayerTurn={isPlayerTurn}
              />

              <VoiceControl ref={voiceControlRef} onCommandParsed={handleCommandParsed} />

              <MoveHistory moveHistory={gameState.moveHistory} />
            </div>

            {/* Center Column - Chessboard with Professional Clocks Layout */}
            <div className="lg:col-span-2 space-y-4">
              <ChessClock
                timeRemainingMs={opponentTime}
                isActive={currentTurn === opponentColor}
                playerName={opponentUser?.username || 'Opponent'}
                playerColor={opponentColor}
              />

              <Chessboard
                gameState={gameState}
                playerColor={playerColor}
                onMove={handleMove}
                disabled={!isPlayerTurn || !!gameState.gameResult}
              />

              <ChessClock
                timeRemainingMs={playerTime}
                isActive={currentTurn === playerColor}
                playerName={playerUser?.username || user?.username || 'Player'}
                playerColor={playerColor}
              />
            </div>
          </div>
        </main>

        <GameSettingsModal
          isOpen={showGameSettings}
          onClose={() => setShowGameSettings(false)}
        />

        <ConfirmDialog
          isOpen={showTerminateConfirm}
          onClose={() => setShowTerminateConfirm(false)}
          onConfirm={handleTerminateMatch}
          title="Terminate Match?"
          description="Are you sure you want to terminate this match? The game will end for both players and both will return to their dashboards."
          confirmText="Yes, Terminate Match"
          variant="danger"
          loading={isTerminating}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bg-primary">
      {/* Header */}
      <header className="bg-bg-secondary border-b border-border-primary">
        <div className="container-page py-4">
          <h1 className="text-heading-subsection font-bold text-text-primary">
            Match Lobby
          </h1>
        </div>
      </header>

      {/* Main Content */}
      <main className="container-page py-8">
        <div className="max-w-2xl mx-auto space-y-6">
          {/* Room Code Card */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <Card>
              <div className="text-center">
                <h2 className="text-heading-subsection font-bold text-text-primary mb-4">
                  Room Code
                </h2>
                <div className="bg-bg-primary rounded-lg py-6 px-4 mb-4">
                  <p className="text-4xl font-bold text-accent-primary tracking-widest">
                    {formattedCode}
                  </p>
                </div>
                <div className="bg-bg-primary rounded-lg p-3 mb-4">
                  <p className="text-body-small text-text-secondary">Time Control</p>
                  <p className="text-body-base font-bold text-text-primary">
                    {match.timeControlMinutes !== null && match.timeControlMinutes !== undefined
                      ? `${match.timeControlMinutes} min + ${match.timeControlIncrement || 0} sec increment`
                      : 'Unlimited (No clock)'}
                  </p>
                </div>
                <p className="text-body-small text-text-secondary">
                  Share this code with your opponent to let them join
                </p>
              </div>
            </Card>
          </motion.div>

          {/* Players Card */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
          >
            <Card>
              <h2 className="text-heading-subsection font-bold text-text-primary mb-4">
                Players
              </h2>

              <div className="space-y-4">
                {/* White Player */}
                <div className="flex items-center justify-between p-4 bg-bg-primary rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-bg-secondary rounded-full flex items-center justify-center border-2 border-text-primary">
                      <span className="text-text-primary font-bold">♔</span>
                    </div>
                    <div>
                      <p className="text-body-base font-semibold text-text-primary">
                        {match.players.find(p => p.color === 'WHITE')?.user.username || 'Waiting...'}
                      </p>
                      <p className="text-body-small text-text-secondary">White</p>
                    </div>
                  </div>
                  {match.players.find(p => p.color === 'WHITE') && (
                    <span className="px-3 py-1 bg-success/20 text-success text-body-small rounded-full">
                      Ready
                    </span>
                  )}
                </div>

                {/* Black Player */}
                <div className="flex items-center justify-between p-4 bg-bg-primary rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-text-primary rounded-full flex items-center justify-center">
                      <span className="text-bg-primary font-bold">♚</span>
                    </div>
                    <div>
                      <p className="text-body-base font-semibold text-text-primary">
                        {match.players.find(p => p.color === 'BLACK')?.user.username || 'Waiting for opponent...'}
                      </p>
                      <p className="text-body-small text-text-secondary">Black</p>
                    </div>
                  </div>
                  {match.players.find(p => p.color === 'BLACK') ? (
                    <span className="px-3 py-1 bg-success/20 text-success text-body-small rounded-full">
                      Ready
                    </span>
                  ) : (
                    <span className="px-3 py-1 bg-warning/20 text-warning text-body-small rounded-full">
                      Waiting
                    </span>
                  )}
                </div>
              </div>

              {match.players.length === 2 && match.status !== 'READY' && (
                <div className="mt-6 space-y-4">
                  <VerificationStatusDisplay status={myVerificationStatus} />

                  {myVerificationStatus !== 'VERIFIED' && myVerificationStatus !== 'SKIPPED' && (
                    <div className="flex gap-3">
                      <Button
                        variant="primary"
                        fullWidth
                        onClick={() => setShowVerification(true)}
                        disabled={isVerifyingOrSkipping}
                      >
                        Start Camera Verification
                      </Button>
                      <Button
                        variant="outline"
                        fullWidth
                        onClick={async () => {
                          setIsVerifyingOrSkipping(true);
                          try {
                            await VerificationService.skipVerification(id!, token!);
                            showToast('Verification skipped (Casual Mode)', 'info');
                            await fetchVerificationStatus();
                            await fetchMatch();
                          } catch (err) {
                            showToast(err instanceof Error ? err.message : 'Failed to skip verification', 'error');
                          } finally {
                            setIsVerifyingOrSkipping(false);
                          }
                        }}
                        disabled={isVerifyingOrSkipping}
                      >
                        Skip Verification
                      </Button>
                    </div>
                  )}
                </div>
              )}

              {match.players.length === 2 && canStartGame && (
                <div className="mt-6 space-y-3">
                  <div className="p-4 bg-success/10 border border-success/20 rounded-lg">
                    <p className="text-body-base text-success text-center font-semibold">
                      Both players ready! Ready to start the game?
                    </p>
                  </div>
                  <Button
                    variant="primary"
                    fullWidth
                    onClick={handleStartGame}
                    disabled={isStarting}
                  >
                    {isStarting ? 'Starting Game...' : 'Start Game'}
                  </Button>
                </div>
              )}

              {match.status === 'WAITING' && match.players.length < 2 && (
                <div className="mt-6 p-4 bg-warning/10 border border-warning/20 rounded-lg">
                  <p className="text-body-base text-warning text-center font-semibold">
                    Waiting for opponent to join...
                  </p>
                </div>
              )}
            </Card>
          </motion.div>

          {/* Actions */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
          >
            <div className="flex gap-4">
              <Button
                variant="outline"
                fullWidth
                onClick={handleLeave}
              >
                Leave Match
              </Button>
              <Button
                variant="danger"
                fullWidth
                onClick={() => setShowTerminateConfirm(true)}
                className="bg-error/80 hover:bg-error text-white"
              >
                Terminate Match
              </Button>
            </div>
          </motion.div>

          <ConfirmDialog
            isOpen={showTerminateConfirm}
            onClose={() => setShowTerminateConfirm(false)}
            onConfirm={handleTerminateMatch}
            title="Terminate Match?"
            description="Are you sure you want to terminate this match? The game will end for both players and both will return to their dashboards."
            confirmText="Yes, Terminate Match"
            variant="danger"
            loading={isTerminating}
          />
        </div>
      </main>
    </div>
  );
}
