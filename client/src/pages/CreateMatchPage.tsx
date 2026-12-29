import { useState, FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import Button from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import Spinner from '../components/ui/Spinner';
import { useToast } from '../components/ui/Toast';
import { useAuth } from '../context/AuthContext';

export default function CreateMatchPage() {
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { token } = useAuth();

  const handleCreateMatch = async (e: FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/matches/create`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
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
        className="w-full max-w-md"
      >
        <div className="text-center mb-8">
          <h1 className="text-heading-section font-bold text-text-primary mb-2">
            Create Match
          </h1>
          <p className="text-body-base text-text-secondary">
            Create a new chess match and invite an opponent
          </p>
        </div>

        <Card>
          <form onSubmit={handleCreateMatch} className="space-y-6">
            <div className="text-center py-8">
              <div className="w-20 h-20 bg-accent-primary/20 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-10 h-10 text-accent-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
              </div>
              <h3 className="text-heading-subsection font-bold text-text-primary mb-2">
                Ready to start a new game?
              </h3>
              <p className="text-body-base text-text-secondary mb-6">
                You'll receive a unique room code to share with your opponent.
                They can join using this code to start the match.
              </p>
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
                'Create Match'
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
