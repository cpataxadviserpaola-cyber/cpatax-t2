// Firm details used across the whole site. Source: cpataxadviser.com.
export const site = {
  name: 'CPA Tax Adviser',
  tagline: 'Licensed CPA Firm',
  slogan: 'Where tax strategy meets real business understanding.',
  description:
    'A South Carolina licensed CPA firm helping business owners, professionals, and individuals nationwide make informed tax decisions.',
  mission:
    'Our mission is simple: to simplify complex tax matters, build lasting relationships, and become a trusted partner in your financial journey.',
  phone: { display: '(864) 432-6922', href: 'tel:+18644326922' },
  fax: '(864) 642-3780',
  email: 'contactus@cpataxadviser.com',
  address: ['677 Fairview Rd #80638', 'Simpsonville, SC 29680'],
  languages: 'English and Spanish',
  // URL of a form service (e.g. Formspree, a custom backend API, or serverless endpoint)
  // that receives contact form submissions. While empty, the form can use Brevo directly
  // or fall back to opening the visitor's email app.
  formEndpoint: import.meta.env.VITE_FORM_ENDPOINT || '',

  // Brevo transactional email configuration
  brevo: {
    apiKey: import.meta.env.VITE_BREVO_API_KEY || '',
    notificationTemplateId: import.meta.env.VITE_BREVO_NOTIFICATION_TEMPLATE_ID || '',
    autoReplyTemplateId: import.meta.env.VITE_BREVO_AUTOREPLY_TEMPLATE_ID || '',
    receiverEmail: import.meta.env.VITE_FORM_RECEIVER_EMAIL || 'contactus@cpataxadviser.com',
  },
};

// Online tools and profiles the firm already uses.
export const links = {
  portal: 'https://cpataxadviser.taxdome.com/',
  payment: 'https://secure.cpacharge.com/pages/cpataxadviser/operating',
  schedule: 'https://calendly.com/paolacpacfp',
  refund: 'https://www.irs.gov/wheres-my-refund',
  irsDirectPay: 'https://www.irs.gov/payments/direct-pay',
  irsAccount: 'https://www.irs.gov/payments/your-online-account',
  irsWithholding: 'https://www.irs.gov/individuals/tax-withholding-estimator',
  pricingGuide: '/files/CPA-Tax-Adviser-Pricing-Guide-2027.pdf',
  financialPlanning: 'https://www.yellowoakfp.com/',
  linkedin: 'https://www.linkedin.com/company/cpataxadviser/',
  x: 'https://x.com/paomartinez85',
  // The site's designer, credited at the bottom of the footer.
  designer: 'https://miltafs.com/',
};

// The Financial Calculators section of the Resources page, and its link in the Resources menu,
// are hidden for now. Set this to true to show them again. Either way the calculator pages stay
// on the site at their own addresses (src/data/calculators.js lists them).
export const showFinancialCalculators = false;

// Key facts shown on the Home and About pages.
export const commitments = [
  { value: '13', unit: '+', label: 'Years of tax preparation experience', short: 'Years of tax experience' },
  { value: '2', unit: '', label: 'Languages: English and Spanish', short: 'Languages: English & Spanish' },
  { value: '12', unit: 'mo', label: 'Of year-round guidance, not just at tax time', short: 'Of year-round guidance' },
];
