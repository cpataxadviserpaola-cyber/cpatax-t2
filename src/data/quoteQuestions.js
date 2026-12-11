// What clients see in the fee estimator: plain-language questions, each tied to lines of the
// workbook's Quote Builder (src/data/quoteCalculator.js). Prices are never set here, only which
// workbook lines an answer uses.
//
// adds(count) lists [line, forms, items]: line = '<section>.<line id>' in quoteCalculator.js.
// A line asked for by two answers is charged once (its items add up). drops lists lines an answer replaces.
// Firm-only inputs (discount, complexity hours, additional bookkeeping hours) are not asked: they stay 0.

const q = (id, label, hint, adds, extra = {}) => ({ id, label, hint, adds, ...extra });
const count = (label, max = 20, start = 1, min = 1) => ({ label, min, max, start });

// Step "Your Personal Return": which return, then filing details.
export const returnTypes = [
  { value: 'resident', label: 'U.S. citizen or resident', text: 'The usual personal return.', line: 'individual.f1040' },
  { value: 'senior', label: '65 or older', text: 'The seniors’ version of the return, same fee.', line: 'individual.f1040sr' },
  { value: 'nonresident', label: 'Not a U.S. resident', text: 'You live outside the U.S. but have U.S. income.', line: 'individual.f1040nr' },
];

export const filingQuestions = [
  q('mfs', 'Married, filing separately', 'You and your spouse file two returns.', () => [['individual.f1040mfs', 1]]),
  q('extension', 'You need more time to file', 'We file an extension for you.', () => [['individual.f4868', 1]]),
  q('estimates', 'Estimated tax payments for next year', 'We work out your four quarterly payments.', () => [
    ['individual.wksEs', 1], ['individual.es1', 1], ['individual.es2', 1], ['individual.es3', 1], ['individual.es4', 1],
  ]),
  q('underpayment', 'You may owe a penalty for paying too little tax during the year', null, () => [['individual.f2210', 1]]),
  q('paymentPlan', 'You need a payment plan with the IRS', null, () => [['individual.f9465', 1]]),
  q('injuredSpouse', 'Your refund may be taken for your spouse’s debt', 'Injured spouse claim.', () => [['individual.f8379', 1]]),
];

// Steps with a list of yes/no questions. collapsed: the list opens with a button.
export const personalSteps = [
  {
    id: 'income',
    title: 'Your Income',
    intro: 'W-2 wages, pensions and Social Security are included in every return. Select anything else you had this year.',
    questions: [
      q('interest', 'Interest or dividends', 'Forms 1099-INT or 1099-DIV.', (n) => [['individual.schB', 1, n]], {
        count: count('How many banks or brokers send you these?', 50),
      }),
      q('stocks', 'Sold stocks, funds or crypto', 'Form 1099-B or crypto statements.', (n) => [['individual.schD', 1], ['individual.f8949', 1, n]], {
        count: count('About how many sales?', 1000, 10),
      }),
      q('selfEmployed', 'Self-employed or a side business', 'Freelance, gig or 1099-NEC income.', (n) => [
        ['individual.schC', n], ['individual.schSE', 1], ['individual.sch1', 1], ['individual.f8995', 1],
      ], { count: count('How many businesses?', 10) }),
      q('rentals', 'Rental property', 'Homes, apartments or vacation rentals you rent out.', (n) => [['individual.schE', 0, n]], {
        count: count('How many properties?', 50),
      }),
      q('k1', 'A K-1 from a partnership, S corporation, trust or estate', null, () => [['individual.schE2', 1]]),
      q('farming', 'Farm income', null, () => [['individual.schF', 1]]),
      q('farmRental', 'You rent out farmland', null, () => [['individual.f4835', 1]]),
      q('household', 'You paid a nanny, caregiver or other household employee', null, () => [['individual.schH', 1]]),
      q('clergy', 'Clergy or minister income', null, () => [['individual.wksClergy', 1]]),
    ],
  },
  {
    id: 'investments',
    title: 'Investments, Property & Retirement',
    intro: 'Select anything that happened this year. If nothing did, select Next.',
    questions: [
      q('homeSale', 'You sold your home', null, () => [['individual.wks2119', 1]]),
      q('propertySale', 'You sold business or rental property', null, (n) => [['individual.f4797', 1, n]], {
        count: count('How many sales?', 50),
      }),
      q('exchange', 'A 1031 like-kind exchange', 'You swapped one investment property for another.', () => [['individual.f8824', 1]]),
      q('depreciation', 'You depreciate business or rental assets', 'Buildings, vehicles, equipment.', (n) => [['individual.f4562', 1, n]], {
        count: count('How many assets?', 200),
      }),
      q('lossCarryover', 'Investment losses carried over from last year', null, () => [['individual.wksLoss', 1]]),
      q('futures', 'Futures or index options', 'Section 1256 contracts.', () => [['individual.f6781', 1]]),
      q('investmentInterest', 'You paid margin or investment loan interest', null, () => [['individual.f4952', 1]]),
      q('ira', 'A nondeductible IRA or a backdoor Roth', null, () => [['individual.f8606', 1]]),
      q('roth', 'You put money into a Roth IRA', null, () => [['individual.wksRoth', 1]]),
      q('retirementPenalty', 'Early retirement withdrawal, or a missed required withdrawal', null, () => [['individual.f5329', 1]]),
      q('disasterRetirement', 'A retirement withdrawal because of a federal disaster', null, () => [['individual.f8915f', 1]]),
    ],
  },
  {
    id: 'deductions',
    title: 'Deductions & Credits',
    intro: 'Select anything that applies to you.',
    questions: [
      q('itemize', 'You itemize deductions', 'Mortgage interest, property tax, large gifts to charity.', () => [['individual.schA', 1]]),
      q('noncash', 'You gave goods or property worth over $500 to charity', null, (n) => [['individual.f8283', 1, n]], {
        count: count('How many donations?', 50),
      }),
      q('children', 'Children or other dependents', null, () => [['individual.sch8812', 1]]),
      q('care', 'You paid for child or dependent care', null, () => [['individual.f2441', 1]]),
      q('education', 'College tuition or other education costs', null, () => [['individual.f8863', 1]]),
      q('fafsa', 'Help with the FAFSA for college aid', null, () => [['individual.wksFafsa', 1]]),
      q('studentLoan', 'You paid student loan interest', null, () => [['individual.wksSlid', 1]]),
      q('office', 'Home office – actual expenses', 'A share of rent, utilities and repairs.', () => [['individual.f8829', 1]]),
      q('officeSimple', 'Home office – simplified method', 'A set rate per square foot.', () => [['individual.f8829s', 1]]),
      q('energy', 'Solar panels or energy-saving home upgrades', null, () => [['individual.f5695', 1]]),
      q('ev', 'You bought an electric vehicle', null, () => [['individual.f8936', 1]]),
      q('evCharger', 'You installed an electric vehicle charger at home', null, () => [['individual.f8911', 1]]),
      q('marketplace', 'Health insurance from the Marketplace', 'Form 1095-A.', () => [['individual.f8962', 1], ['individual.f1095a', 1]]),
      q('eic', 'Earned income credit', 'For workers with lower incomes.', () => [['individual.schEIC', 1]]),
      q('mcc', 'A mortgage credit certificate (MCC)', null, () => [['individual.f8396', 1]]),
      q('elderly', 'Credit for the elderly or disabled', null, () => [['individual.schR', 1]]),
      q('casualty', 'A loss from a disaster, fire or theft', null, () => [['individual.f4684', 1]]),
      q('jobExpenses', 'Job expenses as a reservist, performing artist or fee-based official', null, () => [['individual.f2106', 1]]),
      q('moving', 'Moving expenses as active-duty military', null, () => [['individual.f3903', 1]]),
    ],
  },
  {
    id: 'less-common',
    title: 'Less Common Situations',
    intro: 'Most people can skip this step. Open the list if you have higher income, business losses, or know a form from last year’s return.',
    collapsed: true,
    questions: [
      q('highWages', 'Wages or self-employment income over $200,000 ($250,000 married filing jointly)', 'Additional Medicare tax.', () => [['individual.f8959', 1]]),
      q('highInvestment', 'Investment income, and total income over $200,000 ($250,000 married filing jointly)', 'Net investment income tax.', () => [['individual.f8960', 1]]),
      q('amt', 'Alternative minimum tax', 'Often from exercising stock options.', () => [['individual.f6251', 1]]),
      q('amtCredit', 'A credit for alternative minimum tax paid in an earlier year', null, () => [['individual.f8801', 1]]),
      q('passiveLoss', 'Losses from rentals or businesses you don’t actively run', 'Passive activity losses.', () => [['individual.f8582', 1]]),
      q('atRisk', 'Business losses limited by the at-risk rules', null, () => [['individual.f6198', 1]]),
      q('businessCredit', 'Business tax credits', 'General business credit.', () => [['individual.f3800', 1]]),
      q('qbiComplex', 'Higher-income business owner', 'The full version of the qualified business income deduction.', () => [['individual.f8995a', 1]], {
        drops: ['individual.f8995'],
      }),
      q('childInvestment', 'A child’s investment income taxed at your rate', 'Kiddie tax.', () => [['individual.f8615', 1]]),
      q('nol', 'Carrying back a business loss for a quick refund', null, () => [['individual.f1045', 1]]),
      q('accountingMethod', 'A change in accounting method', null, () => [['individual.f3115', 1]]),
      q('election', 'A tax election statement sent with your return', null, () => [['individual.election', 1]]),
      q('sch1', 'Schedule 1 – additional income and adjustments', 'From last year’s return.', () => [['individual.sch1', 1]]),
      q('sch2', 'Schedule 2 – additional taxes', 'From last year’s return.', () => [['individual.sch2', 1]]),
      q('sch3', 'Schedule 3 – additional credits and payments', 'From last year’s return.', () => [['individual.sch3', 1]]),
      q('schSE', 'Schedule SE – self-employment tax', 'From last year’s return.', () => [['individual.schSE', 1]]),
      q('f8995', 'Form 8995 – qualified business income deduction', 'From last year’s return.', () => [['individual.f8995', 1]]),
      q('wksCg', 'Qualified dividends and capital gain tax worksheet', 'From last year’s return.', () => [['individual.wksCg', 1]]),
      q('deprNext', 'Next-year depreciation schedule', 'From last year’s return.', () => [['individual.deprNext', 1]]),
    ],
  },
];

// Step "Outside the U.S." – the international review is added once when any of these is selected.
export const internationalQuestions = [
  q('fbar', 'Foreign bank or investment accounts worth over $10,000 in total', null, () => [['individual.fbar', 1]]),
  q('fatca', 'Larger foreign financial assets', 'Usually over $50,000; we’ll confirm.', () => [['individual.f8938', 1]]),
  q('abroad', 'You lived and worked abroad', 'Foreign earned income exclusion.', () => [['individual.f2555', 1]]),
  q('foreignTax', 'You paid income tax to another country', 'Foreign tax credit.', () => [['individual.f1116', 1]]),
  q('foreignCorp', 'You own part of a foreign corporation', null, (n) => [['international.f5471', n]], { count: count('How many companies?', 10) }),
  q('foreignPartnership', 'You own part of a foreign partnership', null, (n) => [['international.f8865', n]], { count: count('How many partnerships?', 10) }),
  q('foreignBranch', 'You own a foreign single-owner company or branch', null, (n) => [['international.f8858', n]], { count: count('How many?', 10) }),
  q('foreignOwned', 'A U.S. company or LLC that is 25% or more foreign-owned', null, (n) => [['international.f5472', n]], { count: count('How many companies?', 10) }),
  q('pfic', 'Foreign mutual funds or ETFs', null, (n) => [['international.f8621', n]], { count: count('How many funds?', 30) }),
  q('foreignTrust', 'A foreign trust, or a large gift or inheritance from abroad', null, (n) => [['international.f3520', n]], { count: count('How many filings?', 10) }),
  q('treaty', 'You claim a tax treaty benefit', null, (n) => [['international.f8833', n]], { count: count('How many treaty positions?', 10) }),
  q('dualStatus', 'You moved to or from the U.S. this year', 'Dual-status year or closer connection.', () => [['international.f8840', 1]]),
  q('corporateFtc', 'Your corporation claims a foreign tax credit', null, () => [['international.f1118', 1]]),
];
export const internationalReview = 'international.review';

// Step "Your Business": each business return picked asks its own questions.
//   base: the return itself; owners: K-1s; state, depreciation: per-business counts.
export const businessTypes = [
  {
    value: 'scorp',
    label: 'S corporation',
    hint: 'Files Form 1120-S.',
    base: 'scorp.base',
    owners: { line: 'scorp.k1', label: 'How many shareholders?', start: 1 },
    state: 'scorp.state',
    depreciation: 'scorp.f4562',
    questions: [
      q('capitalGains', 'Sold investments or has built-in gains', null, () => [['scorp.schD', 1]]),
      q('propertySale', 'Sold business property', null, () => [['scorp.f4797', 1]]),
      q('extension', 'Needs more time to file', 'Extension.', () => [['scorp.f7004', 1]]),
    ],
  },
  {
    value: 'partnership',
    label: 'Partnership or multi-member LLC',
    hint: 'Files Form 1065.',
    base: 'partnership.base',
    owners: { line: 'partnership.k1', label: 'How many partners?', start: 2 },
    state: 'partnership.state',
    depreciation: 'partnership.f4562',
    questions: [
      q('foreignPartners', 'Has partners who live outside the U.S.', null, () => [['partnership.f8804', 1], ['partnership.f8805', 1]]),
      q('research', 'Claims the research credit', null, () => [['partnership.f6765', 1]]),
      q('healthCredit', 'Claims the small employer health insurance credit', null, () => [['partnership.f8941', 1]]),
      q('balanceSheet', 'Has “other” assets or liabilities on its balance sheet', 'Each needs its own statement.', (n) =>
        ['partnership.schL1', 'partnership.schL2', 'partnership.schL3', 'partnership.schL4'].slice(0, n).map((line) => [line, 1]),
      { count: count('How many statements?', 4) }),
      q('capitalDecreases', 'Has other decreases to partners’ capital', null, () => [['partnership.schM2', 1]]),
      q('basis', 'Needs partner basis worksheets', null, () => [['partnership.wksBasis', 1]]),
      q('deprNext', 'Needs a depreciation schedule for next year', null, () => [['partnership.deprNext', 1]]),
      q('classification', 'Is making an entity classification election', null, () => [['partnership.f8832', 1]]),
      q('extension', 'Needs more time to file', 'Extension.', () => [['partnership.f7004', 1]]),
    ],
  },
  {
    value: 'ccorp',
    label: 'C corporation',
    hint: 'Files Form 1120.',
    base: 'ccorp.base',
    state: 'ccorp.state',
    depreciation: 'ccorp.f4562',
    questions: [
      q('inventory', 'Sells products and keeps inventory', 'Cost of goods sold.', () => [['ccorp.f1125a', 1]]),
      q('officers', 'Pays its officers', 'Officer compensation.', () => [['ccorp.f1125e', 1]]),
      q('capitalGains', 'Sold investments', null, () => [['ccorp.schD', 1]]),
      q('propertySale', 'Sold business property', null, (n) => [['ccorp.f4797', 1, n]], { count: count('How many sales?', 50) }),
      q('extension', 'Needs more time to file', 'Extension.', () => [['ccorp.f7004', 1]]),
    ],
  },
  {
    // The workbook lists Form 1120-H in its C corporation section, so these are C corporation lines.
    value: 'hoa',
    label: 'Homeowners association',
    hint: 'Files Form 1120-H.',
    base: 'ccorp.f1120h',
    state: 'ccorp.state',
    questions: [q('extension', 'Needs more time to file', 'Extension.', () => [['ccorp.f7004', 1]])],
  },
];

// Step "Your Books": the workbook's bookkeeping levels BK0–BK3, in plain words.
export const bookOptions = [
  { value: 'BK0', label: 'Ready for tax time', text: 'Reconciled books, with a profit and loss statement and balance sheet.' },
  { value: 'BK1', label: 'A little tidying', text: 'A few transactions to reclassify and one or two accounts to reconcile.' },
  { value: 'BK2', label: 'Needs catching up', text: 'Most of the year still to categorize, with bank and card accounts to reconcile.' },
  { value: 'BK3', label: 'No books yet', text: 'We build your books from your bank statements.' },
];

// Step "Your Documents": the workbook's complexity levels L01–L04, in plain words.
export const recordOptions = [
  { value: 'L01', label: 'Organized and complete', text: 'Everything is ready, nothing unusual, and last year’s carryovers are set up.' },
  { value: 'L02', label: 'A few loose ends', text: 'Several income sources, a few documents missing or late, or cost basis to track.' },
  { value: 'L03', label: 'Complex', text: 'Several businesses or K-1s, more than one state, past errors to fix, or research needed.' },
  { value: 'L04', label: 'Very complex', text: 'IRS notices, unfiled years, lots of crypto or stock pay, trusts, or records to rebuild.' },
];

// Step "Other Services".
export const otherServices = [
  q('amended', 'Amend a return you already filed', null, () => [['individual.f1040x', 1]]),
  q('gift', 'A gift tax return', 'For gifts over the yearly limit.', () => [['gift.base', 1]]),
  q('projection', 'A tax projection for this year', 'With a payment or withholding plan.', (n) => [['planning.projection', n]], {
    count: count('How many projections?', 4),
  }),
  q('strategy', 'A tax strategy session', 'A 60-minute planning meeting.', (n) => [['planning.strategy', n]], {
    count: count('How many sessions?', 4),
  }),
  q('quarterly', 'Quarterly estimate updates', 'We recalculate your payments each quarter.', () => [['planning.quarterly', 1]]),
  q('notice', 'Help with an IRS letter', 'Simple notices such as a CP2000.', (n) => [['planning.notice', n]], {
    count: count('How many letters?', 10),
  }),
];
