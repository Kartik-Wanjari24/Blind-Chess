import { Link } from 'react-router-dom';
import Button from '@/components/ui/Button';
import { motion } from 'framer-motion';

export default function CTASection() {
  return (
    <section className="py-20">
      <div className="container-page">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="relative overflow-hidden rounded-2xl border border-border-primary bg-gradient-to-br from-bg-secondary to-bg-tertiary p-12 md:p-16 text-center"
        >
          <div className="absolute inset-0 bg-gradient-to-r from-accent-primary/5 to-transparent" />
          <div className="relative z-10">
            <h2 className="heading-page mb-4">Ready to Play?</h2>
            <p className="body-large text-text-secondary mb-8 max-w-2xl mx-auto">
              Join thousands of players experiencing chess in a revolutionary way.
              Sign up now and start playing for free.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link to="/register">
                <Button size="lg" variant="primary">
                  Create Free Account
                </Button>
              </Link>
              <Link to="/login">
                <Button size="lg" variant="outline">
                  Sign In
                </Button>
              </Link>
            </div>
            <p className="caption mt-6">
              No credit card required • Free forever • Play unlimited games
            </p>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
