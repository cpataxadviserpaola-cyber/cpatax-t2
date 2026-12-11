// Usage: node make-scenarios.mjs <project dir> <unzipped original xlsx dir> <out scenarios.json> [count]
// Client answers (named and random) written as Fee Estimator cell values, each with the fee the
// independent copy of the original workbook's formulas gives (xlsx-reference.mjs).
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { loadWorkbook, quote } from './xlsx-reference.mjs';

const [projectDir, xlsxDir, outFile, countArg] = process.argv.slice(2);
const load = (file) => import(pathToFileURL(path.join(projectDir, file)).href);
const { quoteSections } = await load('src/data/quoteCalculator.js');
const Q = await load('src/data/quoteQuestions.js');
const { workbookInputs, personalQuestions } = await load('src/components/quoteAnswers.js');
const wb = loadWorkbook(xlsxDir);
const keys = quoteSections.flatMap((s) => s.lines.map((l) => `${s.id}.${l.id}`));
const indexOf = Object.fromEntries(keys.map((k, i) => [k, i]));
const prefix = { scorp: 's', partnership: 'pt', ccorp: 'cc', hoa: 'h' };

const expected = (a) => {
  const inputs = workbookInputs(a);
  const counts = wb.lines.map(() => ({ forms: 0, items: 0 }));
  for (const [key, e] of Object.entries(inputs.lines)) counts[indexOf[key]] = { forms: e.forms, items: e.items };
  return {
    fee: quote(wb, { client: inputs.client === 'new' ? 'New' : 'Returning', level: inputs.complexity, bk: inputs.bookkeeping, businesses: inputs.businesses, extraHours: 0, rush: inputs.rush, discount: 0, hours: 0, counts }).I16,
    any: Object.keys(inputs.lines).length > 0,
  };
};
const yn = (b) => (b ? 'Yes' : 'No');
const answerOf = (q, picks) => (q.count ? picks[q.id] ?? 0 : yn(picks[q.id]));
const toExcel = (a) => {
  const v = {
    g_personal: yn(a.personal), g_business: yn(a.business), g_client: a.client === 'new' ? 'No, I’m new' : 'Yes', g_rush: a.rush ? 'Rush' : 'Usual timeline',
    p_returnType: Q.returnTypes.find((t) => t.value === a.returnType).label, p_states: a.states, p_statesHigh: a.statesHigh, p_cities: a.cities,
    b_books: Q.bookOptions.find((o) => o.value === a.books).label, b_businesses: a.bookBusinesses, d_records: Q.recordOptions.find((o) => o.value === a.records).label,
  };
  personalQuestions.forEach((q) => (v[`p_${q.id}`] = answerOf(q, a.picks)));
  Q.internationalQuestions.forEach((q) => (v[`i_${q.id}`] = answerOf(q, a.abroad ? a.intl : {})));
  Q.otherServices.forEach((q) => (v[`o_${q.id}`] = answerOf(q, a.extras)));
  Q.businessTypes.forEach((t) => {
    const p = prefix[t.value];
    const b = a.biz[t.value];
    v[`${p}_on`] = yn(a.bizOn[t.value]);
    if (t.owners) v[`${p}_owners`] = b.owners;
    v[`${p}_states`] = b.states;
    if (t.depreciation) v[`${p}_assets`] = b.assets;
    t.questions.forEach((q) => (v[`${p}_${q.id}`] = answerOf(q, b.picks)));
  });
  return v;
};

const blankBiz = () => Object.fromEntries(Q.businessTypes.map((t) => [t.value, { owners: t.owners?.start ?? 1, states: 1, assets: 0, picks: {} }]));
const base = {
  personal: true, business: false, client: 'new', rush: false, returnType: 'resident', states: 1, statesHigh: 0, cities: 0, picks: {},
  abroad: false, intl: {}, bizOn: {}, biz: blankBiz(), books: 'BK0', bookBusinesses: 1, records: 'L01', extras: {},
};
const named = [
  ['Default answers (new client, personal return, 1 state)', base],
  ['Workbook sample client – $2,000 in the original', { ...base, client: 'returning', records: 'L02', books: 'BK1', picks: { selfEmployed: 1, stocks: 30, rentals: 2 }, abroad: true, intl: { fbar: 1 } }],
  ['Nothing chosen (new client)', { ...base, personal: false }],
  ['Gift tax return only', { ...base, personal: false, client: 'returning', extras: { gift: 1 } }],
  ['S corp + partnership, rush, BK3 × 2', { ...base, personal: false, business: true, rush: true, bizOn: { scorp: true, partnership: true }, books: 'BK3', bookBusinesses: 2, biz: { ...blankBiz(), scorp: { owners: 3, states: 2, assets: 12, picks: { extension: 1 } }, partnership: { owners: 4, states: 1, assets: 0, picks: { balanceSheet: 3, foreignPartners: 1 } } } }],
  ['QBI complex replaces Form 8995', { ...base, picks: { selfEmployed: 2, qbiComplex: 1, f8995: 1 } }],
  ['Business answered but business return = No (ignored)', { ...base, bizOn: { scorp: true }, biz: { ...blankBiz(), scorp: { owners: 5, states: 3, assets: 10, picks: { extension: 1 } } } }],
  ['Personal answers but personal return = No (ignored), planning only', { ...base, personal: false, picks: { stocks: 50, itemize: 1 }, extras: { strategy: 1 } }],
];

let seed = 9137;
const rand = () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const pick = (list) => list[Math.floor(rand() * list.length)];
const some = (questions, chance) => Object.fromEntries(questions.filter(() => rand() < chance).map((q) => [q.id, q.count ? 1 + Math.floor(rand() * Math.min(q.count.max, 15)) : 1]));
const random = Array.from({ length: Number(countArg ?? 300) }, (_, n) => [`Random #${n + 1}`, {
  ...base, personal: rand() < 0.85, business: rand() < 0.4, client: pick(['new', 'returning']), rush: rand() < 0.25,
  returnType: pick(['resident', 'senior', 'nonresident']), states: pick([0, 1, 1, 2, 3]), statesHigh: pick([0, 0, 1, 2]), cities: pick([0, 0, 1]),
  picks: some(personalQuestions, 0.1), abroad: rand() < 0.3, intl: some(Q.internationalQuestions, 0.2),
  bizOn: Object.fromEntries(Q.businessTypes.filter(() => rand() < 0.35).map((t) => [t.value, true])),
  biz: Object.fromEntries(Q.businessTypes.map((t) => [t.value, { owners: 1 + Math.floor(rand() * 6), states: pick([0, 1, 2, 4]), assets: pick([0, 0, 3, 25]), picks: some(t.questions, 0.3) }])),
  books: pick(['BK0', 'BK1', 'BK2', 'BK3']), bookBusinesses: pick([1, 1, 2, 3]), records: pick(['L01', 'L02', 'L03', 'L04']), extras: some(Q.otherServices, 0.15),
}]);

const scenarios = [...named, ...random].map(([name, a]) => ({ name, values: toExcel(a), ...expected(a) }));
writeFileSync(outFile, JSON.stringify(scenarios));
console.log(`${scenarios.length} scenarios; sample client expects $${scenarios[1].fee}`);
