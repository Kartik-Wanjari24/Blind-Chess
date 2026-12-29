import LandingNavbar from '@/components/landing/LandingNavbar';
import HeroSection from '@/components/landing/HeroSection';
import HowItWorksSection from '@/components/landing/HowItWorksSection';
import FeaturesSection from '@/components/landing/FeaturesSection';
import AccessibilitySection from '@/components/landing/AccessibilitySection';
import CTASection from '@/components/landing/CTASection';
import Footer from '@/components/landing/Footer';

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-bg-primary">
      <LandingNavbar />
      <main>
        <HeroSection />
        <section id="how-it-works">
          <HowItWorksSection />
        </section>
        <section id="features">
          <FeaturesSection />
        </section>
        <section id="accessibility">
          <AccessibilitySection />
        </section>
        <CTASection />
      </main>
      <Footer />
    </div>
  );
}
