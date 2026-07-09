import Navbar from '@/components/nav/Navbar';
import HeroSection from '@/components/sections/HeroSection';
import CareerCoreSection from '@/components/sections/CareerCoreSection';
import SkillGalaxySection from '@/components/sections/SkillGalaxySection';
import AINavigatorSection from '@/components/sections/AINavigatorSection';
import CareerTimelineSection from '@/components/sections/CareerTimelineSection';
import FeaturesSection from '@/components/sections/FeaturesSection';
import TestimonialsSection from '@/components/sections/TestimonialsSection';
import PricingSection from '@/components/sections/PricingSection';
import CTASection from '@/components/sections/CTASection';
import Footer from '@/components/sections/Footer';

export default function Home() {
  return (
    <>
      <Navbar />
      <main id="main-content" className="relative overflow-hidden" aria-label="Career OS main content">
        <HeroSection />
        <CareerCoreSection />
        <SkillGalaxySection />
        <AINavigatorSection />
        <CareerTimelineSection />
        <FeaturesSection />
        <TestimonialsSection />
        <PricingSection />
        <CTASection />
      </main>
      <Footer />
    </>
  );
}
