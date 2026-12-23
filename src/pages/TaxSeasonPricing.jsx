import PageHero from '../components/PageHero.jsx';
import CtaSection from '../components/CtaSection.jsx';
import ComplexityAssessment from '../components/ComplexityAssessment.jsx';
import { TaxSeasonPricingContent } from '../components/TaxSeasonSections.jsx';

// Below the pricing guide, the Tax Complexity Assessment tells clients which tier they appear to
// fall under, without a price. The fee estimator (src/components/QuoteCalculator.jsx) is not
// imported here: even unshown, importing it puts its form prices in the page's script.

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
      <section className="section" id="assessment">
        <div className="container">
          <ComplexityAssessment />
        </div>
      </section>
      <CtaSection title={<>Questions About <em>Pricing?</em></>} text="Contact us to discuss your situation and the services you need." />
    </div>
  );
}
