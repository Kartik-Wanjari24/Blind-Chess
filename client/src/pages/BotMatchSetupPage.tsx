import { useState, FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import Button from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import Spinner from '../components/ui/Spinner';
import { useToast } from '../components/ui/Toast';
import { useAuth } from '../context/AuthContext';
import { API_BASE_URL } from '../config/api';

const DIFFICULTIES = ['Beginner', 'Easy', 'Medium', 'Hard', 'Expert'];
const COLORS = [
  { label: 'White (Move First)', value: 'WHITE' },
  { label: 'Black (Move Second)', value: 'BLACK' },
  { label: 'Random Color', value: 'RANDOM' },
];

const TIME_CONTROLS = [
  { label: '1 min + 0 sec (Bullet)', category: 'Bullet', minutes: 1, increment: 0 },
  { label: '2 min + 1 sec (Bullet)', category: 'Bullet', minutes: 2, increment: 1 },
  { label: '3 min + 0 sec (Blitz)', category: 'Blitz', minutes: 3, increment: 0 },
  { label: '3 min + 2 sec (Blitz)', category: 'Blitz', minutes: 3, increment: 2 },
  { label: '5 min + 0 sec (Blitz)', category: 'Blitz', minutes: 5, increment: 0 },
  { label: '5 min + 3 sec (Blitz)', category: 'Blitz', minutes: 5, increment: 3 },
  { label: '10 min + 0 sec (Rapid)', category: 'Rapid', minutes: 10, increment: 0 },
  { label: '10 min + 5 sec (Rapid)', category: 'Rapid', minutes: 10, increment: 5 },
  { label: '15 min + 10 sec (Rapid)', category: 'Rapid', minutes: 15, increment: 10 },
  { label: '30 min + 0 sec (Classical)', category: 'Classical', minutes: 30, increment: 0 },
  { label: '60 min + 0 sec (Classical)', category: 'Classical', minutes: 60, increment: 0 },
  { label: 'Unlimited (No clock)', category: 'Unlimited', minutes: null, increment: 0 },
];

export default function BotMatchSetupPage() {
  const [difficulty, setDifficulty] = useState<string>('Medium');
  const [playerColor, setPlayerColor] = useState<'WHITE' | 'BLACK' | 'RANDOM'>('WHITE');
  const [selectedTc, setSelectedTc] = useState<number>(3); // 10 min default
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { token } = useAuth();

  const handleStartBotMatch = async (e: FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    const tc = TIME_CONTROLS[selectedTc];

    try {
      const response = await fetch(`${API_BASE_URL}/matches/bot`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          difficulty,
          playerColor,
          timeControlMinutes: tc.minutes,
          timeControlIncrement: tc.increment,
        }),
      });

      let data;
      try {
        data = await response.json();
      } catch (jsonError) {
        console.error('Failed to parse JSON response:', jsonError);
        throw new Error('Invalid server response');
      }

      if (!response.ok) {
        throw new Error(data.error || 'Failed to start bot match');
      }

      showToast('Bot match started!', 'success');
      navigate(`/match/${data.data.matchId}`);
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : 'Failed to start bot match',
        'error'
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-bg-primary flex items-center justify-center px-4 py-12">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-lg"
      >
        <div className="text-center mb-8">
          <h1 className="text-heading-section font-bold text-text-primary mb-2">
            Practice Against AI Bot
          </h1>
          <p className="text-body-base text-text-secondary">
            Configure difficulty, color, and time control for your practice match
          </p>
        </div>

        <Card>
          <form onSubmit={handleStartBotMatch} className="space-y-6">
            {/* Difficulty Selection */}
            <div>
              <label className="block text-body-base font-semibold text-text-primary mb-3">
                Bot Difficulty
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {DIFFICULTIES.map((diff) => (
                  <button
                    key={diff}
                    type="button"
                    onClick={() => setDifficulty(diff)}
                    className={`py-2.5 px-3 rounded-lg font-semibold text-body-small transition-all border ${
                      difficulty === diff
                        ? 'bg-accent-primary text-bg-primary border-accent-primary shadow-md'
                        : 'bg-bg-primary text-text-secondary border-border-secondary hover:border-border-primary'
                    }`}
                  >
                    {diff}
                  </button>
                ))}
              </div>
            </div>

            {/* Player Color Selection */}
            <div>
              <label className="block text-body-base font-semibold text-text-primary mb-3">
                Play As
              </label>
              <div className="space-y-2">
                {COLORS.map((c) => (
                  <div
                    key={c.value}
                    onClick={() => setPlayerColor(c.value as any)}
                    className={`p-3 rounded-lg border cursor-pointer transition-all flex items-center justify-between ${
                      playerColor === c.value
                        ? 'bg-accent-primary/10 border-accent-primary text-text-primary font-semibold'
                        : 'bg-bg-primary border-border-secondary text-text-secondary hover:border-border-primary'
                    }`}
                  >
                    <span>{c.label}</span>
                    <span className="w-4 h-4 rounded-full border border-border-primary flex items-center justify-center">
                      {playerColor === c.value && <span className="w-2 h-2 rounded-full bg-accent-primary" />}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Time Control Selection */}
            <div>
              <label className="block text-body-base font-semibold text-text-primary mb-3">
                Time Control
              </label>
              <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                {TIME_CONTROLS.map((tc, idx) => (
                  <div
                    key={idx}
                    onClick={() => setSelectedTc(idx)}
                    className={`p-3 rounded-lg border cursor-pointer transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                      selectedTc === idx
                        ? 'bg-accent-primary/10 border-accent-primary text-text-primary font-semibold ring-1 ring-accent-primary'
                        : 'bg-bg-primary border-border-secondary text-text-secondary hover:border-border-primary'
                    }`}
                  >
                    <span className="whitespace-normal break-words flex-1">{tc.label}</span>
                    <span className="text-xs px-2.5 py-1 rounded bg-bg-tertiary text-text-tertiary w-fit">
                      {tc.category}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <Button
              type="submit"
              variant="primary"
              fullWidth
              disabled={isLoading}
            >
              {isLoading ? (
                <span className="flex items-center justify-center">
                  <Spinner size="sm" className="mr-2" />
                  Starting Bot Match...
                </span>
              ) : (
                'Start Game vs Bot'
              )}
            </Button>

            <Button
              type="button"
              variant="ghost"
              fullWidth
              onClick={() => navigate('/dashboard')}
              disabled={isLoading}
            >
              Cancel
            </Button>
          </form>
        </Card>
      </motion.div>
    </div>
  );
}
