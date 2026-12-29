import { Link } from 'react-router-dom';
import Button from '@/components/ui/Button';
import { motion } from 'framer-motion';

export default function HeroSection() {
  return (
    <section className="relative overflow-hidden py-20 md:py-32">
      <div className="container-page">
        <div className="max-w-4xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <h1 className="heading-display mb-6">
              Play Chess with Your{' '}
              <span className="text-accent-primary">Voice</span>
            </h1>
            <p className="body-large text-text-secondary mb-8 max-w-2xl mx-auto">
              Experience chess in a revolutionary way. Blind Chess combines voice commands,
              eye-cover verification, and multiplayer gameplay for an unprecedented chess experience.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link to="/register">
                <Button size="lg" variant="primary">
                  Get Started Free
                </Button>
              </Link>
              <Link to="/demo">
                <Button size="lg" variant="outline">
                  Watch Demo
                </Button>
              </Link>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="mt-16"
          >
            <div className="relative rounded-2xl overflow-hidden border border-border-primary bg-bg-tertiary p-2 shadow-xl">
              <div className="aspect-video rounded-lg bg-gradient-to-br from-bg-primary to-bg-secondary flex items-center justify-center">
                <div className="text-center">
                  <svg
                    className="h-24 w-24 mx-auto text-accent-primary mb-4"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={1.5}
                      d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"
                    />
                  </svg>
                  <p className="text-text-secondary">Voice-Controlled Chess Demo</p>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
