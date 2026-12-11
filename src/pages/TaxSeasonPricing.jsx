import PageHero from '../components/PageHero.jsx';
import CtaSection from '../components/CtaSection.jsx';
import QuoteCalculator from '../components/QuoteCalculator.jsx';
import { TaxSeasonPricingContent } from '../components/TaxSeasonSections.jsx';

// The fee estimator (src/components/QuoteCalculator.jsx) is hidden for now. Set this to true
// to show it again, below the pricing guide.
const showFeeEstimator = false;

export default function TaxSeasonPricing() {
  return (
    <div className="pricing-page">
      <PageHero
        page="Pricing"
        parents={[{ to: '/tax-season', label: 'Tax Season' }]}
        eyebrow="Clear, transparent pricing"
        title={<>Tax Preparation <em>Pricing</em></>}
      >
        Our fees reflect how organized your financial information is and the complexity of your tax
        situation. Review our pricing guide and learn what can affect the cost of preparation.
      </PageHero>
      <section className="section section-white">
        <div className="container">
          <TaxSeasonPricingContent />
        </div>
      </section>
      {showFeeEstimator && (
        <section className="section" id="estimate">
          <div className="container">
            <QuoteCalculator />
          </div>
        </section>
      )}
      <CtaSection title={<>Questions About <em>Pricing?</em></>} text="Contact us to discuss your situation and the services you need." />
    </div>
  );
}
