import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import Button from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import Spinner from '../components/ui/Spinner';
import { useToast } from '../components/ui/Toast';
import { useAuth } from '../context/AuthContext';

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
}

export default function MatchLobbyPage() {
  const { id } = useParams<{ id: string }>();
  const [match, setMatch] = useState<Match | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { token } = useAuth();

  const fetchMatch = async () => {
    if (!id) return;

    try {
      const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/matches/${id}`, {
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

  useEffect(() => {
    fetchMatch();
    // Poll for updates every 3 seconds
    const interval = setInterval(fetchMatch, 3000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const handleLeave = async () => {
    if (!id) return;

    try {
      const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/matches/${id}/leave`, {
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

  const formattedCode = match.roomCode.length === 6
    ? `${match.roomCode.slice(0, 3)}-${match.roomCode.slice(3)}`
    : match.roomCode;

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

              {match.players.length === 2 && (
                <div className="mt-6 p-4 bg-success/10 border border-success/20 rounded-lg">
                  <p className="text-body-base text-success text-center font-semibold">
                    Both players ready! Game will start soon (Phase 7)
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
            </div>
          </motion.div>
        </div>
      </main>
    </div>
  );
}
