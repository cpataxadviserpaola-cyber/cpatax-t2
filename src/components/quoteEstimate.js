import { bookkeepingLevels, complexityLevels, quoteRules, quoteSections } from '../data/quoteCalculator.js';

// The fee estimate behind QuoteCalculator.jsx: the Quote Builder workbook's summary, cell by cell.
//   I5   Schedules & forms (A)        lines in section A
//   I6   Complexity adjustment        A × (level multiplier − 1) + complexity hours × $200
//   I7   International component (B)  lines in section B
//   I8   Rush fee                     if rush: 20% × (A + complexity + B)
//   I9   Discount                     − discount % × (A + complexity + B)
//   I10  Minimum fee adjustment       if A > 0: up to $1,000 when a business-section line is used, else $675
//   I11  Return preparation fee       I5 to I10
//   I12  Bookkeeping                  (level hours × businesses + additional hours) × $135
//   I13  Planning services (C)        lines in section C
//   I14  New client setup             $100 for a new client
//   I15  Rounding                     up to the next $25
//   I16  TOTAL

// The workbook's ROUND(…, 2). Excel works to 15 significant digits first, so 1,333.30 × 0.15 is
// 199.995 and rounds to 200.00 (in plain JavaScript it is 199.99499… and would round down).
const cents = (amount) => Math.round(Number((amount * 100).toPrecision(15))) / 100;

export const lineKey = (section, line) => `${section.id}.${line.id}`;

// # Forms × $ / Form + # Items × $ / Item
export const lineTotal = (line, entry) => (entry ? (entry.forms ?? 0) * line.perForm + (entry.items ?? 0) * line.perItem : 0);

const sectionTotal = (section, lines) =>
  section.lines.reduce((total, line) => total + lineTotal(line, lines[lineKey(section, line)]), 0);

const partTotal = (part, lines) =>
  quoteSections.filter((section) => section.part === part).reduce((total, section) => total + sectionTotal(section, lines), 0);

export function estimate(state) {
  const level = complexityLevels.find((item) => item.value === state.complexity);
  const books = bookkeepingLevels.find((item) => item.value === state.bookkeeping);

  const forms = cents(partTotal('A', state.lines));
  const complexity = cents(forms * (level.multiplier - 1)) + state.complexityHours * quoteRules.complexityHourly;
  const international = cents(partTotal('B', state.lines));
  const base = forms + complexity + international;
  const rush = state.rush ? cents(base * quoteRules.rushRate) : 0;
  const discount = -cents(base * (state.discount / 100));
  const businessUsed = quoteSections.some((section) => section.businessMinimum && sectionTotal(section, state.lines) > 0);
  const minimum = businessUsed ? quoteRules.businessMinimum : quoteRules.individualMinimum;
  const minimumAdjustment = forms > 0 ? Math.max(0, minimum - (base + rush + discount)) : 0;
  const preparation = base + rush + discount + minimumAdjustment;
  const bookkeepingHours = books.hours * state.businesses + state.extraHours;
  const bookkeeping = cents(bookkeepingHours * quoteRules.bookkeepingHourly);
  const planning = cents(partTotal('C', state.lines));
  const setup = state.client === 'new' ? quoteRules.newClientFee : 0;
  const subtotal = cents(preparation + bookkeeping + planning + setup);
  const rounding = subtotal > 0 ? cents(Math.ceil(subtotal / quoteRules.roundTo) * quoteRules.roundTo - subtotal) : 0;

  return {
    forms,
    complexity,
    international,
    rush,
    discount,
    minimumAdjustment,
    preparation,
    bookkeeping,
    bookkeepingHours,
    planning,
    setup,
    rounding,
    total: cents(subtotal + rounding),
  };
}
