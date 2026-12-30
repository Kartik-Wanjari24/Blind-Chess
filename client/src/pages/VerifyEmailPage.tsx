import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import Button from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import Spinner from '../components/ui/Spinner';
import { useToast } from '../components/ui/Toast';
import { API_BASE_URL } from '../config/api';

export default function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const [status, setStatus] = useState<'verifying' | 'success' | 'error'>('verifying');
  const navigate = useNavigate();
  const { showToast } = useToast();

  useEffect(() => {
    const verifyEmail = async () => {
      const token = searchParams.get('token');

      if (!token) {
        setStatus('error');
        showToast('Invalid verification link', 'error');
        return;
      }

      try {
        const response = await fetch(`${API_BASE_URL}/auth/verify-email`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ token }),
        });

        let data;
        try {
          data = await response.json();
        } catch (jsonError) {
          console.error('Failed to parse JSON response:', jsonError);
          throw new Error('Invalid server response. Please check your connection.');
        }

        if (!response.ok) {
          throw new Error(data.error || 'Verification failed');
        }

        setStatus('success');
        showToast('Email verified successfully!', 'success');
      } catch (error) {
        setStatus('error');
        showToast(
          error instanceof Error ? error.message : 'Email verification failed',
          'error'
        );
      }
    };

    verifyEmail();
  }, [searchParams, showToast]);

  return (
    <div className="min-h-screen bg-bg-primary flex items-center justify-center px-4 py-12">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md"
      >
        <Card>
          {status === 'verifying' && (
            <div className="text-center py-8">
              <Spinner size="lg" className="mx-auto mb-4" />
              <h2 className="text-heading-subsection font-bold text-text-primary mb-2">
                Verifying Email
              </h2>
              <p className="text-body-base text-text-secondary">
                Please wait while we verify your email address...
              </p>
            </div>
          )}

          {status === 'success' && (
            <div className="text-center py-6">
              <div className="w-16 h-16 bg-success/20 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg
                  className="w-8 h-8 text-success"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M5 13l4 4L19 7"
                  />
                </svg>
              </div>
              <h2 className="text-heading-subsection font-bold text-text-primary mb-2">
                Email Verified!
              </h2>
              <p className="text-body-base text-text-secondary mb-6">
                Your email has been successfully verified. You can now use all features of Blind Chess.
              </p>
              <Button variant="primary" fullWidth onClick={() => navigate('/login')}>
                Go to Login
              </Button>
            </div>
          )}

          {status === 'error' && (
            <div className="text-center py-6">
              <div className="w-16 h-16 bg-error/20 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg
                  className="w-8 h-8 text-error"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </div>
              <h2 className="text-heading-subsection font-bold text-text-primary mb-2">
                Verification Failed
              </h2>
              <p className="text-body-base text-text-secondary mb-6">
                The verification link is invalid or has expired. Please request a new verification email.
              </p>
              <Button variant="primary" fullWidth onClick={() => navigate('/login')}>
                Go to Login
              </Button>
            </div>
          )}
        </Card>
      </motion.div>
    </div>
  );
}
