import { useState, FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import Button from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import Spinner from '../components/ui/Spinner';
import { useToast } from '../components/ui/Toast';
import { useAuth } from '../context/AuthContext';
import { API_BASE_URL } from '../config/api';

interface TimeControlOption {
  label: string;
  category: string;
  minutes: number | null;
  increment: number;
}

const TIME_CONTROLS: TimeControlOption[] = [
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

export default function CreateMatchPage() {
  const [selectedPreset, setSelectedPreset] = useState<number>(6); // Default 10 min + 0 sec (Rapid)
  const [isCustom, setIsCustom] = useState(false);
  const [customMinutes, setCustomMinutes] = useState<number>(10);
  const [customIncrement, setCustomIncrement] = useState<number>(0);
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { token } = useAuth();

  const handleCreateMatch = async (e: FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    let minutes: number | null;
    let increment: number;

    if (isCustom) {
      minutes = customMinutes > 0 ? customMinutes : null;
      increment = customIncrement >= 0 ? customIncrement : 0;
    } else {
      const preset = TIME_CONTROLS[selectedPreset];
      minutes = preset.minutes;
      increment = preset.increment;
    }

    try {
      const response = await fetch(`${API_BASE_URL}/matches/create`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          timeControlMinutes: minutes,
          timeControlIncrement: increment,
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
        throw new Error(data.error || 'Failed to create match');
      }

      showToast('Match created successfully!', 'success');
      navigate(`/match/${data.data.matchId}`);
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : 'Failed to create match',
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
            Create Match
          </h1>
          <p className="text-body-base text-text-secondary">
            Configure your chess clock and time control
          </p>
        </div>

        <Card>
          <form onSubmit={handleCreateMatch} className="space-y-6">
            <div>
              <label className="block text-body-base font-semibold text-text-primary mb-3">
                Select Time Control
              </label>

              <div className="space-y-2 mb-4">
                <div className="flex gap-2 mb-3">
                  <button
                    type="button"
                    onClick={() => setIsCustom(false)}
                    className={`flex-1 py-2 px-4 rounded-lg font-semibold text-body-small transition-colors ${
                      !isCustom
                        ? 'bg-accent-primary text-bg-primary shadow-md'
                        : 'bg-bg-tertiary text-text-secondary hover:text-text-primary'
                    }`}
                  >
                    Standard Presets
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsCustom(true)}
                    className={`flex-1 py-2 px-4 rounded-lg font-semibold text-body-small transition-colors ${
                      isCustom
                        ? 'bg-accent-primary text-bg-primary shadow-md'
                        : 'bg-bg-tertiary text-text-secondary hover:text-text-primary'
                    }`}
                  >
                    Custom Time Control
                  </button>
                </div>

                {!isCustom ? (
                  <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                    {TIME_CONTROLS.map((tc, idx) => (
                      <div
                        key={idx}
                        onClick={() => setSelectedPreset(idx)}
                        className={`p-3 rounded-lg border cursor-pointer transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                          selectedPreset === idx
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
                ) : (
                  <div className="p-4 bg-bg-primary rounded-lg border border-border-secondary space-y-4">
                    <div>
                      <label className="block text-body-small font-medium text-text-secondary mb-1">
                        Starting Time (Minutes): {customMinutes === 0 ? 'Unlimited' : `${customMinutes} min`}
                      </label>
                      <input
                        type="number"
                        min="0"
                        max="180"
                        value={customMinutes}
                        onChange={(e) => setCustomMinutes(parseInt(e.target.value) || 0)}
                        className="w-full bg-bg-secondary border border-border-primary rounded-lg px-3 py-2 text-text-primary"
                      />
                    </div>
                    <div>
                      <label className="block text-body-small font-medium text-text-secondary mb-1">
                        Increment (Seconds): {customIncrement} sec
                      </label>
                      <input
                        type="number"
                        min="0"
                        max="60"
                        value={customIncrement}
                        onChange={(e) => setCustomIncrement(parseInt(e.target.value) || 0)}
                        className="w-full bg-bg-secondary border border-border-primary rounded-lg px-3 py-2 text-text-primary"
                      />
                    </div>
                  </div>
                )}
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
                  Creating Match...
                </span>
              ) : (
                'Create Match with Time Control'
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
