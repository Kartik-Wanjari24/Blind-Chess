import { useState, FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import { Card } from '../components/ui/Card';
import Spinner from '../components/ui/Spinner';
import { useToast } from '../components/ui/Toast';
import { useAuth } from '../context/AuthContext';
import { API_BASE_URL } from '../config/api';

export default function JoinMatchPage() {
  const [roomCode, setRoomCode] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { token } = useAuth();

  const handleJoinMatch = async (e: FormEvent) => {
    e.preventDefault();

    if (!roomCode.trim()) {
      showToast('Please enter a room code', 'error');
      return;
    }

    setIsLoading(true);

    try {
      const response = await fetch(`${API_BASE_URL}/matches/join`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ roomCode: roomCode.trim() }),
      });

      let data;
      try {
        data = await response.json();
      } catch (jsonError) {
        console.error('Failed to parse JSON response:', jsonError);
        throw new Error('Invalid server response');
      }

      if (!response.ok) {
        throw new Error(data.error || 'Failed to join match');
      }

      showToast('Successfully joined match!', 'success');
      navigate(`/match/${data.data.matchId}`);
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : 'Failed to join match',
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
        className="w-full max-w-md"
      >
        <div className="text-center mb-8">
          <h1 className="text-heading-section font-bold text-text-primary mb-2">
            Join Match
          </h1>
          <p className="text-body-base text-text-secondary">
            Enter the room code to join an existing match
          </p>
        </div>

        <Card>
          <form onSubmit={handleJoinMatch} className="space-y-6">
            <div className="text-center py-4">
              <div className="w-20 h-20 bg-accent-primary/20 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-10 h-10 text-accent-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1" />
                </svg>
              </div>
            </div>

            <Input
              label="Room Code"
              type="text"
              value={roomCode}
              onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
              placeholder="ABC-DEF"
              disabled={isLoading}
              required
              maxLength={7}
            />

            <p className="text-body-small text-text-secondary">
              Enter the 6-character room code provided by the match creator.
              You can enter it with or without the hyphen.
            </p>

            <Button
              type="submit"
              variant="primary"
              fullWidth
              disabled={isLoading}
            >
              {isLoading ? (
                <span className="flex items-center justify-center">
                  <Spinner size="sm" className="mr-2" />
                  Joining...
                </span>
              ) : (
                'Join Match'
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
