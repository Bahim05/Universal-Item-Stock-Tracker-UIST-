import { useEffect } from 'react';
import { useAuth } from '../auth/AuthProvider';
import { AudienceSection } from './AudienceSection';
import { BeforeAfterSection } from './BeforeAfterSection';
import { BehindSection } from './BehindSection';
import { ClosingSection } from './ClosingSection';
import { ComingSoonSection } from './ComingSoonSection';
import { FaqSection } from './FaqSection';
import { FeaturesSection } from './FeaturesSection';
import { GallerySection } from './GallerySection';
import { Hero } from './Hero';
import { LandingFooter } from './LandingFooter';
import { LandingHeader } from './LandingHeader';
import { Marquee } from './Marquee';
import { PricingSection } from './PricingSection';
import { ProblemSection } from './ProblemSection';
import { ScrollProgress } from './ScrollProgress';
import { StepsSection } from './StepsSection';
import { TeamSection } from './TeamSection';
import { TryItSection } from './TryItSection';
import { WhySection } from './WhySection';

/*
 * Halaman publik di "/". Susunan awalnya mengikuti video LandingPage.mp4,
 * lalu diperkaya (revisi 13 Des): latar selang-seling pinus, krem, mint, dan
 * aqua, serta seksi cerita, coba sendiri, di balik layar, dan lainnya.
 * Tidak ada testimoni atau statistik karangan.
 */
export function LandingPage() {
  const { session } = useAuth();
  const signedIn = session !== null;

  useEffect(() => {
    const previous = document.title;
    document.title = 'UIST - Stok sama di semua marketplace';
    return () => {
      document.title = previous;
    };
  }, []);

  return (
    <div data-landing className="overflow-x-clip bg-cream-100">
      <ScrollProgress />
      <LandingHeader signedIn={signedIn} />
      <main id="atas">
        <Hero signedIn={signedIn} />
        <Marquee />
        <ProblemSection />
        <BeforeAfterSection />
        <FeaturesSection />
        <TryItSection />
        <StepsSection />
        <BehindSection />
        <AudienceSection />
        <WhySection />
        <GallerySection />
        <PricingSection signedIn={signedIn} />
        <ComingSoonSection />
        <TeamSection />
        <FaqSection />
        <ClosingSection signedIn={signedIn} />
      </main>
      <LandingFooter signedIn={signedIn} />
    </div>
  );
}
