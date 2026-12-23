import { pricingTables } from './pricing.js';

// The Tax Complexity Assessment on the Pricing page (src/components/ComplexityAssessment.jsx).
// Clients answer plain-language questions and see which of the four individual tiers in the
// pricing guide they appear to fall under, without a price.
//
// Each answer that can raise the tier names it (tier) and the line shown with the result (reason).
// The result is the highest tier any answer points to, and lists the reasons at that tier.
// Answers with no tier never raise it. To move a situation to another tier, change its tier here.

const individualTiers = pricingTables.find((table) => table.id === 'individual').rows;

// Lowest to highest. Names come from the pricing guide (pricing.js); about says what the tier
// covers, in the guide's words.
export const tiers = [
  {
    id: 'core',
    about:
      'This tier covers W-2 and retirement income, standard investment activity and limited additional reporting. Nothing in your answers adds business, rental, multi-state or international reporting.',
  },
  {
    id: 'layered',
    about:
      'This tier is for returns with more to report than wages and investments, such as business income, rental properties, K-1s, multi-state filings or a larger investment portfolio.',
  },
  {
    id: 'advanced',
    about:
      'This tier is for situations that call for planning as well as preparation, such as equity compensation, AMT exposure, multiple entities, 1031 exchanges or significant transactions.',
  },
  {
    id: 'international',
    about:
      'This tier is for situations that involve another country, such as nonresident returns, the foreign earned income exclusion, foreign tax credits, FBAR and FATCA reporting, or foreign entities.',
  },
].map((tier) => ({ ...tier, name: individualTiers.find((row) => row.id === tier.id).level }));

const q = (id, label, hint, tier, reason) => ({ id, label, hint, tier, reason });

// Step "Your Personal Return".
export const residenceOptions = [
  { value: 'resident', label: 'U.S. citizen or resident', text: 'The usual personal return.' },
  {
    value: 'nonresident',
    label: 'Not a U.S. resident',
    text: 'You live outside the U.S. but have U.S. income.',
    tier: 'international',
    reason: 'You file as a nonresident of the U.S.',
  },
];
// More than one state return.
export const multiState = { tier: 'layered', reason: 'You file returns in more than one state.' };

// Step "Your Income". Wages, pensions, Social Security, interest, dividends and everyday investment
// sales are part of every return, so they aren't asked.
export const incomeQuestions = [
  q('selfEmployed', 'Self-employment or a side business', 'Freelance, gig or 1099-NEC income.', 'layered', 'You have business income from self-employment.'),
  q('rentals', 'Rental property', 'Homes, apartments or vacation rentals you rent out.', 'layered', 'You own rental property.'),
  q('k1', 'A K-1 from a partnership, S corporation, trust or estate', null, 'layered', 'You receive a K-1.'),
  q('farm', 'Farm income, or farmland you rent out', null, 'layered', 'You have farm income.'),
  q('portfolio', 'A large or active investment portfolio', 'Many trades, several brokerage accounts, crypto, futures or options.', 'layered', 'You have an expanded investment portfolio.'),
];

// Step "Stock Pay & Major Transactions".
export const strategicQuestions = [
  q('equity', 'Stock options, RSUs or an employee stock purchase plan', 'Stock pay from your employer.', 'advanced', 'You receive equity compensation.'),
  q('amt', 'Alternative minimum tax (AMT)', 'You paid it last year, or exercised incentive stock options.', 'advanced', 'You may owe alternative minimum tax.'),
  q('entities', 'You own two or more businesses', 'Partnerships, S corporations, corporations or LLCs.', 'advanced', 'You own more than one business entity.'),
  q('exchange', 'A 1031 like-kind exchange', 'You swapped one investment property for another.', 'advanced', 'You made a 1031 exchange.'),
  q('propertySale', 'You sold rental or business property', null, 'advanced', 'You sold rental or business property.'),
  q('businessSale', 'You bought or sold a business, or a share of one', null, 'advanced', 'You bought or sold a business interest.'),
  q('unusual', 'Another large or unusual transaction', 'For example, an installment sale or a business loss carried back.', 'advanced', 'You had a significant transaction.'),
];

// Step "Your Business": each business return chosen, then questions about the business.
export const businessTypes = [
  { value: 'scorp', label: 'S corporation', hint: 'Files Form 1120-S.', reason: 'You need an S corporation return.' },
  { value: 'partnership', label: 'Partnership or multi-member LLC', hint: 'Files Form 1065.', reason: 'You need a partnership return.' },
  { value: 'ccorp', label: 'C corporation', hint: 'Files Form 1120.', reason: 'You need a C corporation return.' },
  { value: 'hoa', label: 'Homeowners association', hint: 'Files Form 1120-H.', reason: 'You need a homeowners association return.' },
].map((type) => ({ ...type, tier: 'layered' }));
// More than one business return.
export const multipleBusinesses = { tier: 'advanced', reason: 'You need returns for more than one business.' };

export const businessQuestions = [
  q('multiState', 'Files in more than one state', 'Income is split between states.', 'advanced', 'Your business files in more than one state.'),
  q('ownership', 'Changed owners or structure this year', 'A new or departing owner, a merger or a restructuring.', 'advanced', 'Your business changed owners or structure.'),
  q('cleanup', 'Needs prior-year clean-up', 'Past returns to correct, or unfiled years to catch up.', 'advanced', 'Your business needs prior-year clean-up.'),
  q('bigSale', 'Sold major assets, or bought another business', null, 'advanced', 'Your business had a significant transaction.'),
];

// Step "Outside the U.S.".
export const internationalQuestions = [
  q('accounts', 'Foreign bank or investment accounts', 'Worth over $10,000 in total at any time in the year.', 'international', 'You have foreign financial accounts to report (FBAR or FATCA).'),
  q('abroad', 'You lived and worked abroad', 'Foreign earned income exclusion.', 'international', 'You earned income while living abroad.'),
  q('foreignTax', 'You paid income tax to another country', 'Foreign tax credit.', 'international', 'You paid income tax to another country.'),
  q('foreignEntity', 'You own part of a foreign company or partnership', null, 'international', 'You own part of a foreign entity.'),
  q('foreignFunds', 'Foreign mutual funds or ETFs', null, 'international', 'You hold foreign mutual funds or ETFs.'),
  q('foreignTrust', 'A foreign trust, or a large gift or inheritance from abroad', null, 'international', 'You have a foreign trust, gift or inheritance.'),
  q('moved', 'You moved to or from the U.S. this year', 'A dual-status year.', 'international', 'You moved to or from the U.S. this year.'),
  q('treaty', 'You claim a tax treaty benefit', null, 'international', 'You claim a tax treaty benefit.'),
  q('foreignOwners', 'A U.S. business with foreign owners or partners', '25% or more foreign-owned, or partners who live abroad.', 'international', 'Your business has foreign owners or partners.'),
];
