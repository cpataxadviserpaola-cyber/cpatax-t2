// The fee estimator on the Pricing page, as the "Quote Builder" tab of
// "Pricing 2027 - Quote Calculator.xlsx" (Active pricing year 2027): the same inputs, the same
// lines in the same order and the same prices. Forms not repriced on the "2027 Pricing" tab already
// include the workbook's 7% increase. Update this file and the workbook together.

// Rates the Quote Builder summary uses (cells I5–I16).
export const quoteRules = {
  individualMinimum: 675, // 2027 Pricing!J7
  businessMinimum: 1000, // 2027 Pricing!J44 – when a line in the business sections is used (I10)
  newClientFee: 100, // 2027 Pricing!J53
  roundTo: 25, // Settings!B11 – the total is rounded up to this
  complexityHourly: 200, // 2027 Pricing!J52 – each complexity hour
  rushRate: 0.2, // Settings!B10
  bookkeepingHourly: 135, // 2027 Pricing!J51 (Settings marks its $125 base as a placeholder)
};

// Complexity level (Quote Builder D9; Settings rows 30–33): a multiplier on schedules & forms.
export const complexityLevels = [
  {
    value: 'L01',
    label: 'Standard',
    multiplier: 1,
    text: 'Organized client, documents complete, no unusual items, carryovers already set up.',
  },
  {
    value: 'L02',
    label: 'Moderate',
    multiplier: 1.15,
    text: 'Several income sources, some missing or late documents, basis tracking, light research.',
  },
  {
    value: 'L03',
    label: 'Complex',
    multiplier: 1.35,
    text: 'Multiple entities or K-1s, multi-state allocation, prior-year errors or carryover rebuilds, significant research.',
  },
  {
    value: 'L04',
    label: 'Highly complex',
    multiplier: 1.6,
    text: 'IRS notices in play, unfiled years, heavy crypto or equity compensation, trusts, records reconstruction.',
  },
];

// Bookkeeping level (Quote Builder D10; Settings rows 38–41): estimated hours per business.
export const bookkeepingLevels = [
  { value: 'BK0', label: 'Tax-ready books', hours: 0, text: 'Reconciled books, P&L and balance sheet provided.' },
  { value: 'BK1', label: 'Minor cleanup', hours: 2, text: 'A few reclasses, 1–2 accounts to reconcile.' },
  { value: 'BK2', label: 'Moderate cleanup', hours: 6, text: 'Categorize most of the year, bank and credit card reconciliations, 1–3 accounts.' },
  { value: 'BK3', label: 'Major / build from statements', hours: 15, text: 'No books – build from bank statements, multiple accounts.' },
];

// The Quote Builder's line items (rows 22–156), section by section.
//   label, note   what the line is and its form (from the workbook's Form and Description columns)
//   perForm, perItem   $ / Form and $ / Item; line total = # forms × perForm + # items × perItem
//   forms   label for "how many" when a line is charged per return, business, owner, entity or notice
//   items   label for the items count, from the workbook's Notes column
// part: 'A' schedules & forms, 'B' international component, 'C' planning services.
// businessMinimum: lines in rows 103–140, which make the $1,000 business minimum apply (I10).
const states = 'Number of state returns';
const sales = 'Number of transactions, assets or properties';
const line = (id, note, label, perForm, perItem = 0, counts = {}) => ({ id, note, label, perForm, perItem, ...counts });

export const quoteSections = [
  {
    id: 'individual',
    title: 'Individual – Form 1040 Family',
    part: 'A',
    lines: [
      line('stateHigh', 'State return', 'State return – NY / CA / MA', 175, 0, { forms: states }),
      line('state', 'State return', 'State return – other states', 150, 0, { forms: states }),
      line('city', 'Local return', 'City / locality return', 50, 0, { forms: 'Number of local returns' }),
      line('f1040x', 'Form 1040-X', 'Amended Income Tax Return', 425),
      line('f1040nr', 'Form 1040-NR', 'U.S. Nonresident Income Tax Return', 500),
      line('f1040', 'Form 1040', 'U.S. Individual Income Tax Return', 385),
      line('f1040sr', 'Form 1040-SR', 'U.S. Tax Return for Seniors', 385),
      line('f2210', 'Form 2210', 'Underpayment Penalty', 32.1),
      line('sch1', 'Schedule 1', 'Additional Income and Adjustments to Income', 21.4),
      line('sch2', 'Schedule 2', 'Additional Taxes', 21.4),
      line('sch3', 'Schedule 3', 'Additional Credits and Payments', 21.4),
      line('schA', 'Schedule A', 'Itemized Deductions', 60),
      line('schB', 'Schedule B', 'Interest and Ordinary Dividends', 35, 2.14, { items: 'Number of payers' }),
      line('schC', 'Schedule C', 'Profit or Loss from Business', 175, 0, { forms: 'Number of businesses' }),
      line('schD', 'Schedule D', 'Capital Gains and Losses', 45),
      line('schE', 'Schedule E', 'Supplemental Income and Loss (rental properties)', 0, 125, { items: 'Number of rental properties' }),
      line('schE2', 'Schedule E page 2', 'Supplemental Income and Loss, page 2', 58.85),
      line('schF', 'Schedule F', 'Profit or Loss from Farming', 128.4),
      line('schH', 'Schedule H', 'Household Employment Taxes', 69.55),
      line('schR', 'Schedule R', 'Credit for the Elderly or the Disabled', 16.05),
      line('schSE', 'Schedule SE', 'Self-Employment Tax', 32.1),
      line('f1116', 'Form 1116', 'Foreign Tax Credit', 75),
      line('f2441', 'Form 2441', 'Child and Dependent Care Expenses', 48.15),
      line('f3800', 'Form 3800', 'General Business Credit', 32.1),
      line('f4684', 'Form 4684', 'Casualties and Thefts', 53.5),
      line('f4797', 'Form 4797', 'Sales of Business Property', 53.5, 10.7, { items: sales }),
      line('f5329', 'Form 5329', 'Additional Taxes on Qualified Plans', 16.05),
      line('f6198', 'Form 6198', 'At-Risk Limitations', 21.4),
      line('f6251', 'Form 6251', 'Alternative Minimum Tax', 69.55),
      line('f8615', 'Form 8615', 'Tax for Certain Children Who Have Unearned Income', 37.45),
      line('f2555', 'Form 2555', 'Foreign Earned Income Exclusion', 175),
      line('f4835', 'Form 4835', 'Farm Rental Income and Expenses', 128.4),
      line('schEIC', 'Schedule EIC', 'Earned Income Credit', 42.8),
      line('sch8812', 'Schedule 8812', 'Qualifying Children and Other Dependents Credit', 37.45),
      line('f8606', 'Form 8606', 'Nondeductible IRAs', 42.8),
      line('f8863', 'Form 8863', 'Education Credits', 37.45),
      line('f4952', 'Form 4952', 'Investment Interest Expense Deduction', 32.1),
      line('f2106', 'Form 2106', 'Employee Business Expenses', 42.8),
      line('f8936', 'Form 8936', 'Clean Vehicle Credits', 26.75),
      line('f3903', 'Form 3903', 'Moving Expenses', 32.1),
      line('f8829', 'Form 8829', 'Expenses for Business Use of Your Home', 58.85),
      line('f4562', 'Form 4562', 'Depreciation and Amortization', 48.15, 3.21, { items: sales }),
      line('f8801', 'Form 8801', 'Credit for Prior Year Minimum Tax', 53.5),
      line('f6781', 'Form 6781', 'Gains and Losses from Contracts and Straddles', 58.85),
      line('f8379', 'Form 8379', 'Injured Spouse Allocation', 64.2),
      line('f8824', 'Form 8824', 'Like-Kind Exchanges', 267.5),
      line('f8396', 'Form 8396', 'Mortgage Interest Credit', 37.45),
      line('f8911', 'Form 8911', 'Alternative Fuel Vehicle Refueling Property Credit', 21.4),
      line('f8283', 'Form 8283', 'Non-Cash Charitable Contributions', 37.45, 3.21, { items: sales }),
      line('f8949', 'Form 8949', 'Sale and Other Disposition of Capital Assets', 37.45, 3.21, { items: sales }),
      line('f5695', 'Form 5695', 'Residential Energy Credits', 37.45),
      line('f1045', 'Form 1045', 'Application for Tentative Refund', 69.55),
      line('f9465', 'Form 9465', 'Installment Agreement Request', 69.55),
      line('f4868', 'Form 4868', 'Application for Automatic Extension', 64.2),
      line('wksFafsa', 'FAFSA worksheet', 'Worksheet to Aid with FAFSA', 37.45),
      line('f8938', 'Form 8938', 'Specified Foreign Financial Assets', 85),
      line('f8959', 'Form 8959', 'Additional Medicare Tax', 26.75),
      line('f8960', 'Form 8960', 'Net Investment Income Tax', 26.75),
      line('f8829s', 'Form 8829 – simplified', 'Office in Home – Simplified Method', 26.75),
      line('f8995', 'Form 8995', 'Qualified Business Income Deduction – Simple', 16.05),
      line('f8995a', 'Form 8995-A', 'Qualified Business Income Deduction – Complex', 26.75),
      line('f8962', 'Form 8962', 'Premium Tax Credit', 58.85),
      line('f8582', 'Form 8582', 'Passive Activity Loss Limitations', 48.15),
      line('es1', 'Form 1040-ES April', 'Estimated Tax Voucher 1', 5.35),
      line('es2', 'Form 1040-ES June', 'Estimated Tax Voucher 2', 5.35),
      line('es3', 'Form 1040-ES September', 'Estimated Tax Voucher 3', 5.35),
      line('es4', 'Form 1040-ES January', 'Estimated Tax Voucher 4', 5.35),
      line('wksClergy', 'Clergy worksheet', 'Worksheet for Clergy', 26.75),
      line('wksSlid', 'Student loan interest worksheet', 'Student Loan Interest Limitation Worksheet', 10.7),
      line('wksCg', 'Capital gain worksheet', 'Qualified Dividends and Capital Gain Tax Worksheet', 10.7),
      line('wksLoss', 'Capital loss worksheet', 'Schedule D Worksheet – Capital Loss Carryover', 10.7),
      line('wks2119', 'Home sale worksheet', 'Form 2119 – Taxable Gain on Sale of Home', 58.85),
      line('wksRoth', 'Roth IRA worksheet', 'Roth IRA Contribution Worksheet', 10.7),
      line('wksEs', 'Estimated tax worksheet', 'Estimated Tax Worksheet', 58.85),
      line('deprNext', 'Depreciation schedule', 'Next Year Depreciation Schedule', 16.05),
      line('f1040mfs', 'Form 1040 MFS', 'Married Filing Separately – Form 1040', 58.85),
      line('f1095a', 'Form 1095-A', 'Health Insurance Marketplace Statement', 37.45),
      line('f3115', 'Form 3115', 'Application for Change in Accounting Method', 481.5),
      line('fbar', 'Form 114 (FBAR)', 'Report of Foreign Bank and Financial Accounts', 125),
      line('f8915f', 'Form 8915-F', 'Qualified Disaster Retirement Plan Distributions', 64.2),
      line('election', 'Election', 'Election Explanation Sent with the E-filed Return', 112.35),
    ],
  },
  {
    id: 'scorp',
    title: 'S Corporation – Form 1120-S',
    part: 'A',
    businessMinimum: true,
    lines: [
      line('base', 'Form 1120-S', 'U.S. S Corporation Income Tax Return – base', 1195),
      line('state', 'State return', 'State return', 240, 0, { forms: states }),
      line('k1', 'Schedule K-1', "Shareholder's share – each K-1", 75, 0, { forms: 'Number of shareholders' }),
      line('schD', 'Schedule D', 'Capital Gains and Losses and Built-In Gains', 42.8),
      line('f4562', 'Form 4562', 'Depreciation and Amortization', 49.22, 10.7, { items: sales }),
      line('f7004', 'Form 7004', 'Application for Automatic Extension', 165.85),
      line('f4797', 'Form 4797', 'Sales of Business Property', 94.16),
    ],
  },
  {
    id: 'partnership',
    title: 'Partnership – Form 1065',
    part: 'A',
    businessMinimum: true,
    lines: [
      line('base', 'Form 1065', 'U.S. Partnership Return of Income – base', 1150),
      line('state', 'State return', 'State return', 250, 0, { forms: states }),
      line('k1', 'Schedule K-1', "Partner's share – each K-1", 75, 0, { forms: 'Number of partners' }),
      line('f4562', 'Form 4562', 'Depreciation and Amortization', 42.8, 5.35, { items: sales }),
      line('f6765', 'Form 6765', 'Credit for Increasing Research Activities', 304.95),
      line('f8804', 'Form 8804', 'Annual Return for Partnership Withholding Tax', 58.85),
      line('f8805', 'Form 8805', "Foreign Partner's Information Statement", 58.85),
      line('f8941', 'Form 8941', 'Small Employer Health Insurance Premium Credit', 66.34),
      line('f7004', 'Form 7004', 'Extension of Time to File', 165.85),
      line('schL1', 'Schedule L statement', 'Schedule L – Other Current Assets', 53.5),
      line('schL2', 'Schedule L statement', 'Schedule L – Other Assets', 53.5),
      line('schL3', 'Schedule L statement', 'Schedule L – Other Current Liabilities', 53.5),
      line('schL4', 'Schedule L statement', 'Schedule L – Other Liabilities', 53.5),
      line('schM2', 'Schedule M-2 statement', 'Schedule M-2 – Itemized Other Decreases', 42.8),
      line('wksBasis', 'Adjusted basis worksheet', "Partner's Adjusted Basis Worksheet", 10.7),
      line('deprNext', 'Depreciation schedule', 'Next Year Depreciation Schedule', 58.85),
      line('f8832', 'Form 8832', 'Entity Classification Election', 55.64),
    ],
  },
  {
    id: 'ccorp',
    title: 'C Corporation – Form 1120',
    part: 'A',
    businessMinimum: true,
    lines: [
      line('base', 'Form 1120', 'U.S. Corporation Income Tax Return – base', 1150),
      line('state', 'State return', 'State return', 240, 0, { forms: states }),
      line('f1120h', 'Form 1120-H', "U.S. Return for Homeowners' Associations", 690.15),
      line('schD', 'Schedule D', 'Capital Gains and Losses', 58.85),
      line('f7004', 'Form 7004', 'Application for Automatic Extension', 165.85),
      line('f1125a', 'Form 1125-A', 'Cost of Goods Sold', 171.2),
      line('f1125e', 'Form 1125-E', 'Compensation of Officers', 43.87),
      line('f4797', 'Form 4797', 'Sales of Business Property', 94.16, 2.14, { items: sales }),
      line('f4562', 'Form 4562', 'Depreciation and Amortization', 55.64, 16.05, { items: sales }),
    ],
  },
  {
    id: 'gift',
    title: 'Gift – Form 709',
    part: 'A',
    // The workbook's minimum check (SUM(I103:I140)) includes this row, so a gift return also
    // brings in the $1,000 business minimum.
    businessMinimum: true,
    lines: [line('base', 'Form 709', 'U.S. Gift Tax Return – base', 550)],
  },
  {
    id: 'international',
    title: 'International',
    part: 'B',
    lines: [
      line('review', 'Per return', 'International review fee – treaty and residency review, foreign-source income, currency conversions', 175),
      line('f5471', 'Form 5471 – per entity', 'Foreign corporation', 1250, 0, { forms: 'Number of entities' }),
      line('f5472', 'Form 5472 – per filing', 'Foreign-owned U.S. corporation or disregarded entity (25% foreign-owned)', 600, 0, { forms: 'Number of filings' }),
      line('f8865', 'Form 8865 – per entity', 'Foreign partnership', 1250, 0, { forms: 'Number of entities' }),
      line('f8858', 'Form 8858 – per entity', 'Foreign disregarded entity or branch', 600, 0, { forms: 'Number of entities' }),
      line('f3520', 'Form 3520 / 3520-A – per filing', 'Foreign trust or gift', 850, 0, { forms: 'Number of filings' }),
      line('f8621', 'Form 8621 – per fund', 'PFIC – foreign mutual funds and ETFs', 350, 0, { forms: 'Number of funds' }),
      line('f8833', 'Form 8833 – per filing', 'Treaty position', 225, 0, { forms: 'Number of filings' }),
      line('f8840', 'Form 8840 – per return', 'Closer connection or dual-status year with Form 1040-NR', 400),
      line('f1118', 'Form 1118 – per return', 'Corporate foreign tax credit', 700),
    ],
  },
  {
    id: 'planning',
    title: 'Planning Services',
    part: 'C',
    lines: [
      line('projection', 'Each', 'Current-year tax projection – fall projection with an estimated payment or withholding recommendation', 325, 0, { forms: 'Number of projections' }),
      line('strategy', 'Each', 'Tax strategy session – 60-minute planning meeting: entity, retirement, Roth, charitable and timing strategies', 395, 0, { forms: 'Number of sessions' }),
      line('quarterly', 'Per year', 'Quarterly estimate updates – 1040-ES or 1120-W recalculated each quarter', 350),
      line('notice', 'Per notice', 'IRS notice response – simple CP2000 and CP letters; complex representation is billed hourly', 195, 0, { forms: 'Number of notices' }),
    ],
  },
];
