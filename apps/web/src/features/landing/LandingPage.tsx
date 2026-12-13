import { useEffect } from 'react';
import { useAuth } from '../auth/AuthProvider';
import { ClosingSection } from './ClosingSection';
import { FaqSection } from './FaqSection';
import { FeaturesSection } from './FeaturesSection';
import { GallerySection } from './GallerySection';
import { Hero } from './Hero';
import { LandingFooter } from './LandingFooter';
import { LandingHeader } from './LandingHeader';
import { Marquee } from './Marquee';
import { PricingSection } from './PricingSection';
import { ProblemSection } from './ProblemSection';
import { StepsSection } from './StepsSection';
import { TeamSection } from './TeamSection';
import { WhySection } from './WhySection';

/*
 * Halaman publik di "/". Urutan dan komposisi seksinya mengikuti video
 * LandingPage.mp4 (docs/07), dengan palet UIST dan isi soal sinkron stok.
 * Tidak ada testimoni atau statistik karangan.
 */
export function LandingPage() {
  const { session } = useAuth();
  const signedIn = session !== null;

  useEffect(() => {
    const previous = document.title;
    document.title = 'UIST · Stok sama di semua marketplace';
    return () => {
      document.title = previous;
    };
  }, []);

  return (
    <div data-landing className="bg-paper">
      <LandingHeader signedIn={signedIn} />
      <main id="atas">
        <Hero signedIn={signedIn} />
        <Marquee />
        <ProblemSection />
        <FeaturesSection />
        <StepsSection />
        <Marquee reverse />
        <WhySection />
        <GallerySection />
        <PricingSection signedIn={signedIn} />
        <TeamSection />
        <FaqSection signedIn={signedIn} />
        <ClosingSection signedIn={signedIn} />
      </main>
      <LandingFooter signedIn={signedIn} />
    </div>
  );
}
