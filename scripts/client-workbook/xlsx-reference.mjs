// An independent copy of the Quote Builder summary (cells I5–I16), written from the workbook's
// formulas and reading every price and rate from the unzipped .xlsx – none from the website code.
import { readFileSync } from 'node:fs';
import path from 'node:path';

const readSheet = (dir, n) => {
  const xml = readFileSync(path.join(dir, 'xl', 'worksheets', `sheet${n}.xml`), 'utf8');
  const cells = {};
  for (const m of xml.matchAll(/<c r="([A-Z]+\d+)"([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
    const inner = m[3] || '';
    const v = inner.match(/<v>([\s\S]*?)<\/v>/);
    const t = [...inner.matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map((x) => x[1]).join('');
    cells[m[1]] = t || (v ? v[1] : '');
  }
  return cells;
};
const num = (v) => (v === undefined || v === '' || Number.isNaN(Number(v)) ? 0 : Number(v));

// Excel's ROUND (15 significant digits, half away from zero) and CEILING.
export const xround = (x, d = 2) => Math.sign(x) * Math.round(Number((Math.abs(x) * 10 ** d).toPrecision(15))) / 10 ** d;
const xceiling = (x, step) => Math.ceil(Number((x / step).toPrecision(15))) * step;

export function loadWorkbook(dir) {
  const qb = readSheet(dir, 1); // Quote Builder
  const pricing = readSheet(dir, 3); // 2027 Pricing
  const settings = readSheet(dir, 5); // Settings
  const lines = [];
  for (let r = 22; r <= 156; r++) {
    if (/^[ABC]\. /.test(qb[`B${r}`] ?? '') || !qb[`C${r}`]) continue;
    lines.push({
      row: r,
      form: qb[`C${r}`],
      perForm: num(qb[`E${r}`]),
      perItem: num(qb[`F${r}`]),
      sampleForms: num(qb[`G${r}`]),
      sampleItems: num(qb[`H${r}`]),
    });
  }
  const levels = Object.fromEntries([30, 31, 32, 33].map((r) => [settings[`A${r}`], num(settings[`D${r}`])]));
  const bkHours = Object.fromEntries([38, 39, 40, 41].map((r) => [settings[`A${r}`], num(settings[`D${r}`])]));
  const rates = {
    minIndividual: num(pricing.J7), minBusiness: num(pricing.J44), bookkeeping: num(pricing.J51),
    complexityHour: num(pricing.J52), newClient: num(pricing.J53), rush: num(settings.B10), roundTo: num(settings.B11),
  };
  const sample = {
    client: qb.D8, level: qb.D9, bk: qb.D10, businesses: num(qb.D11), extraHours: num(qb.D12),
    rush: qb.D13 === 'Yes', discount: num(qb.D14), hours: num(qb.D15),
    counts: lines.map((l) => ({ forms: l.sampleForms, items: l.sampleItems })),
  };
  const cached = Object.fromEntries([5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16].map((r) => [`I${r}`, num(qb[`I${r}`])]));
  return { lines, levels, bkHours, rates, sample, cached };
}

// inputs: { client 'New'|'Returning', level 'L01'…, bk 'BK0'…, businesses, extraHours, rush, discount (fraction), hours,
//           counts: [{forms, items}] in line order }
export function quote(wb, inputs) {
  const { lines, levels, bkHours, rates } = wb;
  const total = (filter) => lines.reduce((s, l, i) => (filter(l.row) ? s + inputs.counts[i].forms * l.perForm + inputs.counts[i].items * l.perItem : s), 0);
  const I5 = total((r) => r >= 22 && r <= 140);
  const I6 = xround(I5 * (levels[inputs.level] - 1)) + inputs.hours * rates.complexityHour;
  const I7 = total((r) => r >= 142 && r <= 151);
  const I8 = inputs.rush ? xround((I5 + I6 + I7) * rates.rush) : 0;
  const I9 = -xround((I5 + I6 + I7) * inputs.discount);
  const business = total((r) => r >= 103 && r <= 140) > 0; // SUM(I103:I140) – as the workbook has it
  const I10 = I5 > 0 ? Math.max(0, (business ? rates.minBusiness : rates.minIndividual) - (I5 + I6 + I7 + I8 + I9)) : 0;
  const I11 = I5 + I6 + I7 + I8 + I9 + I10;
  const I12 = xround((bkHours[inputs.bk] * inputs.businesses + inputs.extraHours) * rates.bookkeeping);
  const I13 = total((r) => r >= 153 && r <= 156);
  const I14 = inputs.client === 'New' ? rates.newClient : 0;
  const s = I11 + I12 + I13 + I14;
  const I15 = s > 0 ? xceiling(s, rates.roundTo) - s : 0;
  return { I5, I6, I7, I8, I9, I10, I11, I12, I13, I14, I15, I16: xround(I11 + I12 + I13 + I14 + I15) };
}
