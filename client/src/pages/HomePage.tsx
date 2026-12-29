import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiService } from '@/services/api.service';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';
import Navbar from '@/components/layout/Navbar';

export default function HomePage() {
  const [healthStatus, setHealthStatus] = useState<string>('Checking...');
  const [isConnected, setIsConnected] = useState<boolean>(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    checkHealth();
  }, []);

  async function checkHealth() {
    setLoading(true);
    try {
      const response = await apiService.get<{ success: boolean; message: string }>('/health');
      if (response.success) {
        setHealthStatus(response.message);
        setIsConnected(true);
      }
    } catch (error) {
      setHealthStatus('Failed to connect to server');
      setIsConnected(false);
    } finally {
      setLoading(false);
    }
  }

  const isDevelopment = import.meta.env.MODE === 'development';

  return (
    <>
      <Navbar>
        <div className="flex items-center gap-2">
          <h1 className="text-xl font-bold text-text-primary">Blind Chess</h1>
          <Badge variant="info">Phase 2</Badge>
        </div>
        {isDevelopment && (
          <Link to="/dev/design-system">
            <Button variant="ghost" size="sm">
              Design System
            </Button>
          </Link>
        )}
      </Navbar>

      <main className="container-page py-12">
        <div className="text-center mb-12">
          <h2 className="heading-page mb-4">Welcome to Blind Chess</h2>
          <p className="body-large text-text-secondary">
            Voice-first multiplayer chess platform with eye-cover verification
          </p>
        </div>

        <div className="max-w-md mx-auto">
          <Card>
            <CardHeader>
              <CardTitle>Server Status</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-center gap-3 mb-6">
                <span
                  className={`inline-block w-3 h-3 rounded-full ${
                    isConnected ? 'bg-success' : 'bg-error'
                  }`}
                />
                <p className="body-base text-text-primary">{healthStatus}</p>
              </div>
              <Button onClick={checkHealth} loading={loading} fullWidth>
                Refresh Status
              </Button>
            </CardContent>
          </Card>
        </div>
      </main>
    </>
  );
}
