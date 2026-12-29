import { motion } from 'framer-motion';
import { Card, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card';
import Badge from '@/components/ui/Badge';

const accessibilityFeatures = [
  {
    title: 'Full Keyboard Navigation',
    description: 'Every feature is accessible via keyboard shortcuts without requiring a mouse.',
    badge: 'WCAG AA',
  },
  {
    title: 'Screen Reader Support',
    description: 'Complete ARIA labels and semantic HTML for seamless screen reader experience.',
    badge: 'Compatible',
  },
  {
    title: 'Voice-First Design',
    description: 'Built from the ground up for voice interaction, making chess accessible to all.',
    badge: 'Inclusive',
  },
  {
    title: 'High Contrast Mode',
    description: 'Carefully designed color palette with excellent contrast ratios for visibility.',
    badge: 'Enhanced',
  },
];

export default function AccessibilitySection() {
  return (
    <section className="py-20 bg-bg-secondary">
      <div className="container-page">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
          >
            <h2 className="heading-section mb-4">Built for Everyone</h2>
            <p className="body-base text-text-secondary mb-6">
              Accessibility isn't an afterthought—it's at the core of Blind Chess. We've designed
              every feature to be inclusive and accessible to players of all abilities.
            </p>
            <p className="body-base text-text-secondary mb-8">
              Whether you're visually impaired, prefer voice interaction, or simply want to
              experience chess in a new way, Blind Chess provides a fully accessible platform
              that doesn't compromise on functionality or enjoyment.
            </p>
            <div className="flex flex-wrap gap-3">
              <Badge variant="success">WCAG 2.1 AA Compliant</Badge>
              <Badge variant="info">508 Compliant</Badge>
              <Badge>Screen Reader Tested</Badge>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="space-y-4"
          >
            {accessibilityFeatures.map((feature, index) => (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
              >
                <Card>
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <CardTitle className="text-lg mb-2">{feature.title}</CardTitle>
                        <CardDescription>{feature.description}</CardDescription>
                      </div>
                      <Badge variant="success">{feature.badge}</Badge>
                    </div>
                  </CardHeader>
                </Card>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </div>
    </section>
  );
}
