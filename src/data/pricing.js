// Average investment ranges from the CPA Tax Adviser Pricing Guide 2027
// (public/files/CPA-Tax-Adviser-Pricing-Guide-2027.pdf). Update both together.
// The individual tiers' ids are how the complexity assessment (src/data/assessmentQuestions.js) names them.
export const pricingNotes = {
  typical:
    'Because most of our clients have business activity, investments, rental properties, or multi-state considerations, the typical investment falls between $900 and $1,600+.',
  final:
    'The ranges shown reflect the average investment for clients within each complexity tier. Final fees are determined after evaluating your specific tax situation and required reporting.',
  business:
    'Business engagements involving multiple states, ownership changes, significant transactions, or accounting clean-up may exceed these ranges. Final fees are confirmed after reviewing your financial statements and scope of work.',
};

export const pricingTables = [
  {
    id: 'individual',
    title: 'Individual Tax Services',
    columns: ['Complexity level', 'Typical situation', 'Average investment'],
    rows: [
      {
        id: 'core',
        level: 'Core Complexity',
        detail: 'W-2 and retirement income, standard investment activity, limited additional reporting',
        price: '$675 – $900',
      },
      {
        id: 'layered',
        level: 'Layered Complexity',
        detail: 'Business income, rental properties, K-1s, multi-state filings, expanded investment portfolios',
        price: '$900 – $1,600+',
        featured: true,
      },
      {
        id: 'advanced',
        level: 'Advanced & Strategic',
        detail: 'Equity compensation, AMT exposure, multiple entities, 1031 exchanges, significant transactions',
        price: '$1,600 – $2,750+',
      },
      {
        id: 'international',
        level: 'International & Cross-Border',
        detail: 'Nonresident returns, foreign earned income exclusion, foreign tax credit, FBAR and FATCA reporting, foreign entities',
        price: 'Custom pricing',
      },
    ],
  },
  {
    id: 'business',
    title: 'Business Tax Services',
    columns: ['Entity type', 'Scope considerations', 'Average investment'],
    rows: [
      {
        level: 'S Corporations',
        detail: 'Payroll activity, shareholder basis tracking, multi-state filing',
        price: '$1,500 – $3,500+',
      },
      {
        level: 'Partnerships & LLCs',
        detail: 'Number of partners, capital accounts, guaranteed payments, K-1 allocations, state filings',
        price: '$1,500 – $3,500+',
      },
      {
        level: 'C Corporations',
        detail: 'Corporate income tax, officer compensation, cost of goods sold, state filings',
        price: '$1,500 – $3,500+',
      },
      {
        level: 'Advanced Business Reporting',
        detail: 'Multi-state apportionment, ownership changes, prior-year clean-up, restructuring, foreign ownership',
        price: 'Custom pricing',
      },
    ],
  },
];
