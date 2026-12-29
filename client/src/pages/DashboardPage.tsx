import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import Button from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import Spinner from '../components/ui/Spinner';

interface UserStats {
  totalGames: number;
  wins: number;
  losses: number;
  draws: number;
}

interface Match {
  id: string;
  roomCode: string;
  status: string;
  createdAt: string;
  players: Array<{
    user: {
      id: string;
      username: string;
    };
    color: string;
  }>;
}

export default function DashboardPage() {
  const { user, logout, token } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState<UserStats>({ totalGames: 0, wins: 0, losses: 0, draws: 0 });
  const [recentMatches, setRecentMatches] = useState<Match[]>([]);
  const [isLoadingStats, setIsLoadingStats] = useState(true);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        // Fetch user stats
        const statsResponse = await fetch(`${import.meta.env.VITE_API_BASE_URL}/matches/stats`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (statsResponse.ok) {
          const statsData = await statsResponse.json();
          setStats(statsData.data.stats);
        }

        // Fetch recent matches
        const matchesResponse = await fetch(`${import.meta.env.VITE_API_BASE_URL}/matches/my-matches`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (matchesResponse.ok) {
          const matchesData = await matchesResponse.json();
          setRecentMatches(matchesData.data.matches);
        }
      } catch (error) {
        console.error('Failed to fetch dashboard data:', error);
      } finally {
        setIsLoadingStats(false);
      }
    };

    if (token) {
      fetchDashboardData();
    }
  }, [token]);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  if (!user) {
    return null;
  }

  // Format join date
  const joinDate = new Date(user.createdAt).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <div className="min-h-screen bg-bg-primary">
      {/* Header */}
      <header className="bg-bg-secondary border-b border-border-primary">
        <div className="container-page py-4 flex items-center justify-between">
          <h1 className="text-heading-subsection font-bold text-text-primary">
            Blind Chess
          </h1>
          <Button variant="ghost" onClick={handleLogout}>
            Logout
          </Button>
        </div>
      </header>

      {/* Main Content */}
      <main className="container-page py-8">
        {/* Welcome Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-8"
        >
          <h2 className="text-heading-section font-bold text-text-primary mb-2">
            Welcome back, {user.username}!
          </h2>
          <p className="text-body-large text-text-secondary">
            Ready to play some chess?
          </p>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column - Profile & Actions */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="lg:col-span-1 space-y-6"
          >
            {/* User Profile Card */}
            <Card>
              <div className="text-center">
                {/* Avatar */}
                <div className="w-24 h-24 bg-accent-primary/20 rounded-full flex items-center justify-center mx-auto mb-4">
                  <span className="text-4xl font-bold text-accent-primary">
                    {user.username.charAt(0).toUpperCase()}
                  </span>
                </div>

                {/* User Info */}
                <h3 className="text-heading-subsection font-bold text-text-primary mb-1">
                  {user.username}
                </h3>
                <p className="text-body-small text-text-secondary mb-4">
                  {user.email}
                </p>

                {/* Email Verification Badge */}
                <div className="flex items-center justify-center gap-2 mb-4">
                  {user.emailVerified ? (
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-success/20 text-success text-body-small">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                      Verified
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-warning/20 text-warning text-body-small">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                      </svg>
                      Not Verified
                    </span>
                  )}
                </div>

                {/* Join Date */}
                <p className="text-body-small text-text-tertiary mb-4">
                  Member since {joinDate}
                </p>

                {/* Profile Settings Link */}
                <Button
                  variant="outline"
                  fullWidth
                  onClick={() => navigate('/profile/settings')}
                >
                  Profile Settings
                </Button>
              </div>
            </Card>

            {/* Quick Stats */}
            <Card>
              <h4 className="text-heading-subsection font-semibold text-text-primary mb-4">
                Statistics
              </h4>
              {isLoadingStats ? (
                <div className="flex justify-center py-6">
                  <Spinner size="md" />
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-body-base text-text-secondary">Total Games</span>
                    <span className="text-heading-subsection font-bold text-text-primary">{stats.totalGames}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-body-base text-text-secondary">Wins</span>
                    <span className="text-heading-subsection font-bold text-success">{stats.wins}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-body-base text-text-secondary">Losses</span>
                    <span className="text-heading-subsection font-bold text-error">{stats.losses}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-body-base text-text-secondary">Draws</span>
                    <span className="text-heading-subsection font-bold text-text-primary">{stats.draws}</span>
                  </div>
                </div>
              )}
            </Card>
          </motion.div>

          {/* Right Column - Actions & Recent Matches */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="lg:col-span-2 space-y-6"
          >
            {/* Match Actions */}
            <Card>
              <h3 className="text-heading-subsection font-bold text-text-primary mb-4">
                Start Playing
              </h3>
              <p className="text-body-base text-text-secondary mb-6">
                Create a new match or join an existing one to start playing chess.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Button
                  variant="primary"
                  fullWidth
                  onClick={() => navigate('/match/create')}
                >
                  <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                  Create Match
                </Button>
                <Button
                  variant="outline"
                  fullWidth
                  onClick={() => navigate('/match/join')}
                >
                  <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1" />
                  </svg>
                  Join Match
                </Button>
              </div>
            </Card>

            {/* Recent Matches */}
            <Card>
              <h3 className="text-heading-subsection font-bold text-text-primary mb-4">
                Recent Matches
              </h3>

              {isLoadingStats ? (
                <div className="flex justify-center py-12">
                  <Spinner size="md" />
                </div>
              ) : recentMatches.length === 0 ? (
                <div className="text-center py-12">
                  <div className="w-16 h-16 bg-bg-tertiary rounded-full flex items-center justify-center mx-auto mb-4">
                    <svg className="w-8 h-8 text-text-tertiary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                    </svg>
                  </div>
                  <h4 className="text-heading-subsection font-semibold text-text-primary mb-2">
                    No matches yet
                  </h4>
                  <p className="text-body-base text-text-secondary mb-6">
                    Start your first match to see your game history here.
                  </p>
                  <Button
                    variant="primary"
                    onClick={() => navigate('/match/create')}
                  >
                    Create Your First Match
                  </Button>
                </div>
              ) : (
                <div className="space-y-3">
                  {recentMatches.slice(0, 5).map((match) => {
                    const opponent = match.players.find(p => p.user.id !== user.id);
                    const statusColors = {
                      WAITING: 'bg-warning/20 text-warning',
                      PLAYER_JOINED: 'bg-info/20 text-info',
                      IN_PROGRESS: 'bg-success/20 text-success',
                      COMPLETED: 'bg-text-tertiary/20 text-text-tertiary',
                      CANCELLED: 'bg-error/20 text-error',
                      EXPIRED: 'bg-error/20 text-error',
                    };
                    const statusColor = statusColors[match.status as keyof typeof statusColors] || 'bg-text-tertiary/20 text-text-tertiary';

                    return (
                      <div
                        key={match.id}
                        className="p-4 bg-bg-primary rounded-lg hover:bg-bg-tertiary/50 transition-colors cursor-pointer"
                        onClick={() => {
                          if (match.status === 'WAITING' || match.status === 'PLAYER_JOINED') {
                            navigate(`/match/${match.id}`);
                          }
                        }}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <span className="text-body-base font-semibold text-text-primary">
                                {opponent ? `vs ${opponent.user.username}` : 'Waiting for opponent'}
                              </span>
                              <span className={`px-2 py-0.5 rounded text-body-small ${statusColor}`}>
                                {match.status.replace('_', ' ')}
                              </span>
                            </div>
                            <p className="text-body-small text-text-secondary">
                              {new Date(match.createdAt).toLocaleDateString('en-US', {
                                month: 'short',
                                day: 'numeric',
                                year: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </p>
                          </div>
                          {(match.status === 'WAITING' || match.status === 'PLAYER_JOINED') && (
                            <svg className="w-5 h-5 text-text-tertiary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                            </svg>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </Card>
          </motion.div>
        </div>
      </main>
    </div>
  );
}
