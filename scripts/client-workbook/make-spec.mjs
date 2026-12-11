// Usage: node make-spec.mjs <project dir> <unzipped original xlsx dir> <out spec.json>
// Describes the client workbook (every row, answer cell, formula and price) for build-excel.ps1 to build in Excel.
// Questions come from the website (src/data/quoteQuestions.js) so both ask the same things in the same
// words; prices and rates are read from the original workbook itself.
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { loadWorkbook } from './xlsx-reference.mjs';

const [projectDir, xlsxDir, outFile] = process.argv.slice(2);
const load = (file) => import(pathToFileURL(path.join(projectDir, file)).href);
const { quoteSections, complexityLevels, bookkeepingLevels } = await load('src/data/quoteCalculator.js');
const Q = await load('src/data/quoteQuestions.js');
const wb = loadWorkbook(xlsxDir);

// ---------- Price lines: keys from the website, prices from the workbook (same order, checked)
const lines = quoteSections.flatMap((section) =>
  section.lines.map((line) => ({ key: `${section.id}.${line.id}`, form: line.note, label: line.label, part: section.part, bizMin: Boolean(section.businessMinimum) })),
);
if (lines.length !== wb.lines.length) throw new Error('line count differs from the workbook');
lines.forEach((line, i) => {
  Object.assign(line, { perForm: wb.lines[i].perForm, perItem: wb.lines[i].perItem, row: wb.lines[i].row });
});

// ---------- The Fee Estimator sheet, row by row
const YES = 'Yes';
const NO = 'No';
const lists = {
  list_yesno: [NO, YES],
  list_client: ['No, I’m new', 'Yes'],
  list_timing: ['Usual timeline', 'Rush'],
  list_returnType: Q.returnTypes.map((t) => t.label),
  list_books: Q.bookOptions.map((o) => o.label),
  list_records: Q.recordOptions.map((o) => o.label),
};
const rows = [];
const answers = {}; // name -> { kind, gate }
let sectionNumber = 0;
const section = (title, intro) => rows.push({ type: 'section', title: `${++sectionNumber}. ${title}` }, ...(intro ? [{ type: 'intro', text: intro }] : []));
const lead = (text) => rows.push({ type: 'lead', text });
const subhead = (title, grey) => rows.push({ type: 'subhead', title, grey });
const ask = (name, label, hint, kind, opts = {}) => {
  answers[name] = { kind };
  rows.push({ type: 'question', name, label, hint: hint ?? '', kind, ...opts });
};
const yesno = (name, label, hint, grey, def = NO) => ask(name, label, hint, 'list', { list: 'list_yesno', default: def, grey });
const number = (name, label, hint, grey, { min = 0, max = 20, def = 0 } = {}) => ask(name, label, hint, 'number', { min, max, default: def, grey });
const fromQuestion = (prefix, question, grey) => {
  const name = `${prefix}_${question.id}`;
  if (question.count) {
    const hint = `${question.count.label} Type 0 if none.${question.hint ? ' ' + question.hint : ''}`;
    number(name, question.label, hint, grey, { max: question.count.max });
  } else yesno(name, question.label, question.hint, grey);
  return name;
};

const P = 'personalOff';
section('Getting Started', 'Tell us what you need. You can choose both a personal and a business return.');
ask('g_personal', 'Do you need a personal tax return?', 'For you, or you and your spouse.', 'list', { list: 'list_yesno', default: YES });
ask('g_business', 'Do you need a business tax return?', 'S corporation, partnership, C corporation or homeowners association.', 'list', { list: 'list_yesno', default: NO });
ask('g_client', 'Have you worked with us before?', '', 'list', { list: 'list_client', default: 'No, I’m new' });
ask('g_rush', 'When do you need it?', 'Rush means we prioritize your return.', 'list', { list: 'list_timing', default: 'Usual timeline' });

section('Your Personal Return', 'A few details about the return itself. If you don’t need a personal return, skip to section 7.');
ask('p_returnType', 'Which describes you?', Q.returnTypes.map((t) => `${t.label}: ${t.text}`).join('\n'), 'list', { list: 'list_returnType', default: Q.returnTypes[0].label, grey: P });
number('p_states', 'How many state returns do you need?', 'Most people file one. Don’t count New York, California or Massachusetts here.', P, { max: 10, def: 1 });
number('p_statesHigh', 'How many New York, California or Massachusetts returns?', 'These take more work, so they’re counted on their own.', P, { max: 3 });
number('p_cities', 'How many city or local returns?', 'Type 0 if none.', P, { max: 10 });
Q.filingQuestions.forEach((question) => fromQuestion('p', question, P));

Q.personalSteps.forEach((step) => {
  section(step.title, step.intro.replace(/Select anything/g, 'Answer Yes to anything').replace(' If nothing did, select Next.', '').replace('this step', 'this section').replace('Open the list if', 'Answer these only if'));
  step.questions.forEach((question) => fromQuestion('p', question, P));
});

section('Your Business', 'Answer Yes for each business return you need, then answer the questions under it. If you don’t need a business return, skip to section 8.');
const bizPrefix = { scorp: 's', partnership: 'pt', ccorp: 'cc', hoa: 'h' };
const bizQuestion = { scorp: 'Do you need an S corporation return?', partnership: 'Do you need a partnership or multi-member LLC return?', ccorp: 'Do you need a C corporation return?', hoa: 'Do you need a homeowners association return?' };
Q.businessTypes.forEach((type) => {
  const p = bizPrefix[type.value];
  const off = `${p}Off`;
  subhead(`${type.label} (${type.hint.replace('Files ', '').replace(/\.$/, '')})`, 'businessOff');
  ask(`${p}_on`, bizQuestion[type.value], type.hint, 'list', { list: 'list_yesno', default: NO, grey: 'businessOff' });
  if (type.owners) number(`${p}_owners`, type.owners.label, 'Each one gets a Schedule K-1.', off, { min: 1, max: 50, def: type.owners.start });
  number(`${p}_states`, 'How many state returns?', 'Type 0 if none.', off, { max: 20, def: 1 });
  if (type.depreciation) number(`${p}_assets`, 'How many assets does it depreciate?', 'Buildings, vehicles, equipment. Type 0 if none.', off, { max: 200 });
  lead('Does the business…');
  type.questions.forEach((question) => fromQuestion(p, question, off));
});

section('Outside the U.S.', 'Foreign income, accounts and companies need extra reporting. Answer everything that applies; an international review is included once. If none apply, skip this section.');
Q.internationalQuestions.forEach((question) => fromQuestion('i', question, 'intlOff'));

section('Your Books', 'Only if you have a business, self-employment or farm income. Your return starts from your business records.');
ask('b_books', 'How are your business’s books?', Q.bookOptions.map((o) => `${o.label}: ${o.text}`).join('\n'), 'list', { list: 'list_books', default: Q.bookOptions[0].label, grey: 'booksOff' });
number('b_businesses', 'How many businesses need this help?', 'Only if your books need work.', 'bookCountOff', { min: 1, max: 20, def: 1 });

section('Other Services', 'Anything else we can help with? If not, go to the next section.');
Q.otherServices.forEach((question) => fromQuestion('o', question));

section('Your Documents', 'How ready your documents are affects how long your return takes.');
ask('d_records', 'How organized are your tax documents?', Q.recordOptions.map((o) => `${o.label}: ${o.text}`).join('\n'), 'list', { list: 'list_records', default: Q.recordOptions[0].label });

section('Your Estimated Fee');
rows.push({ type: 'result' });

// ---------- Calculation: each answer as a count, gated by its section (website: quoteAnswers.js)
const gates = [
  ['personalOn', 'Personal return chosen', '=g_personal="Yes"'],
  ['businessOn', 'Business return chosen', '=g_business="Yes"'],
  ...Object.entries(bizPrefix).map(([type, p]) => [`biz_${p}`, `${Q.businessTypes.find((t) => t.value === type).label} return chosen`, `=AND(businessOn,${p}_on="Yes")`]),
  ['anyBiz', 'Any business return chosen', `=OR(${Object.values(bizPrefix).map((p) => `biz_${p}`).join(',')})`],
  ['intlAny', 'Any international answer', `=OR(${Q.internationalQuestions.map((q) => (q.count ? `N(i_${q.id})>0` : `i_${q.id}="Yes"`)).join(',')})`],
  ['intlOn', 'International lines apply', '=AND(OR(personalOn,businessOn),intlAny)'],
  ['needsBooks', 'Bookkeeping question applies', '=OR(AND(personalOn,OR(N(p_selfEmployed)>0,p_farming="Yes")),anyBiz)'],
  ['isNew', 'New client', '=g_client="No, I’m new"'],
  ['rushOn', 'Rush', '=g_rush="Rush"'],
  ['levelCode', 'Complexity level (Quote Builder D9)', '=INDEX(lvl_code,MATCH(d_records,lvl_label,0))'],
  ['levelMult', 'Complexity multiplier', '=INDEX(lvl_mult,MATCH(d_records,lvl_label,0))'],
  ['bkCode', 'Bookkeeping level (Quote Builder D10)', '=IF(needsBooks,INDEX(bk_code,MATCH(b_books,bk_label,0)),"BK0")'],
  ['bkHours', 'Bookkeeping hours per business', '=INDEX(bk_hours,MATCH(bkCode,bk_code,0))'],
  ['bkBusinesses', '# businesses needing bookkeeping (Quote Builder D11)', '=N(b_businesses)'],
  // Grey-out flags for the Fee Estimator (conditional formatting)
  ['personalOff', 'Grey out personal sections', '=NOT(personalOn)'],
  ['businessOff', 'Grey out business section', '=NOT(businessOn)'],
  ...Object.values(bizPrefix).map((p) => [`${p}Off`, `Grey out ${p} questions`, `=NOT(biz_${p})`]),
  ['intlOff', 'Grey out international section', '=NOT(OR(personalOn,businessOn))'],
  ['booksOff', 'Grey out books section', '=NOT(needsBooks)'],
  ['bookCountOff', 'Grey out "how many businesses"', `=OR(NOT(needsBooks),b_books=${JSON.stringify(Q.bookOptions[0].label)})`],
];

const counts = []; // [name, label, formula]
const raw = (name) => (answers[name].kind === 'number' ? `N(${name})` : `(${name}="Yes")`);
const gateOf = (name) => {
  if (name.startsWith('p_')) return 'personalOn';
  if (name.startsWith('i_')) return 'intlOn';
  if (name.startsWith('o_')) return null;
  const p = name.split('_')[0];
  if (Object.values(bizPrefix).includes(p)) return `biz_${p}`;
  throw new Error(`no gate for ${name}`);
};
const countName = (name) => {
  const n = `n_${name}`;
  if (!counts.some((c) => c[0] === n)) {
    const gate = gateOf(name);
    counts.push([n, name, gate ? `=${gate}*${raw(name)}` : `=1*${raw(name)}`]);
  }
  return n;
};

// contributions[key] = { mode, forms: [expr], items: [expr] }
const contributions = {};
const add = (mode, key, formsExpr, itemsExpr) => {
  const c = (contributions[key] ??= { mode, forms: [], items: [] });
  if (c.mode !== mode) throw new Error(`${key} is both keep and addUp`);
  if (formsExpr) c.forms.push(formsExpr);
  if (itemsExpr) c.items.push(itemsExpr);
};
// How a question's [line, forms, items] depend on its count n: constant, n × k, or "from n = t".
const shape = (question, max) => {
  const top = Math.max(2, Math.min(max ?? 1, 6));
  const table = {};
  for (let n = 1; n <= top; n++) {
    for (const [key, forms = 0, items = 0] of question.adds(n)) {
      table[key] ??= { forms: Array(top + 1).fill(0), items: Array(top + 1).fill(0) };
      table[key].forms[n] = forms;
      table[key].items[n] = items;
    }
  }
  const describe = (values) => {
    const v = values.slice(1);
    if (v.every((x) => x === 0)) return null;
    if (v.every((x) => x === v[0])) return { kind: 'const', c: v[0] };
    if (v.every((x, i) => x === v[0] * (i + 1))) return { kind: 'linear', k: v[0] };
    const t = v.findIndex((x) => x !== 0) + 1;
    if (v.slice(t - 1).every((x) => x === v[t - 1]) && v.slice(0, t - 1).every((x) => x === 0)) return { kind: 'threshold', t, c: v[t - 1] };
    throw new Error(`can't describe ${question.id}: ${values}`);
  };
  return Object.entries(table).map(([key, t]) => ({ key, forms: describe(t.forms), items: describe(t.items) }));
};
const expr = (n, spec) => {
  if (!spec) return null;
  if (spec.kind === 'const') return `IF(${n}>0,${spec.c},0)`;
  if (spec.kind === 'linear') return spec.k === 1 ? n : `${spec.k}*${n}`;
  return `IF(${n}>=${spec.t},${spec.c},0)`;
};
const addQuestion = (mode, name, question) => {
  const n = countName(name);
  shape(question, question.count?.max).forEach(({ key, forms, items }) => add(mode, key, expr(n, forms), expr(n, items)));
};
const keepCount = (key, label, formula) => {
  counts.push([label, key, formula]);
  return label;
};

// Personal return (website keep(): a line asked twice is charged once, its items add up)
Q.returnTypes.forEach((type) => add('keep', type.line, keepCount(type.line, `n_rt_${type.value}`, `=personalOn*(p_returnType=${JSON.stringify(type.label)})`)));
add('keep', 'individual.state', countName('p_states'));
add('keep', 'individual.stateHigh', countName('p_statesHigh'));
add('keep', 'individual.city', countName('p_cities'));
Q.filingQuestions.forEach((question) => addQuestion('keep', `p_${question.id}`, question));
Q.personalSteps.forEach((step) => step.questions.forEach((question) => addQuestion('keep', `p_${question.id}`, question)));
Q.internationalQuestions.forEach((question) => addQuestion('keep', `i_${question.id}`, question));
add('keep', Q.internationalReview, keepCount(Q.internationalReview, 'n_intlReview', '=1*intlOn'));
Q.otherServices.forEach((question) => addQuestion('keep', `o_${question.id}`, question));
// Business returns (website addUp(): each business adds its own lines)
Q.businessTypes.forEach((type) => {
  const p = bizPrefix[type.value];
  add('addUp', type.base, keepCount(type.base + ':' + p, `n_${p}_on`, `=1*biz_${p}`));
  if (type.owners) add('addUp', type.owners.line, countName(`${p}_owners`));
  add('addUp', type.state, countName(`${p}_states`));
  if (type.depreciation) {
    const n = countName(`${p}_assets`);
    add('addUp', type.depreciation, `IF(${n}>0,1,0)`, n);
  }
  type.questions.forEach((question) => addQuestion('addUp', `${p}_${question.id}`, question));
});
// Answers that replace a line (website: drops)
const drops = {};
[...Q.filingQuestions, ...Q.personalSteps.flatMap((s) => s.questions)].forEach((question) =>
  question.drops?.forEach((key) => (drops[key] ??= []).push(`n_p_${question.id}`)),
);

const join = (list, mode) => {
  if (!list.length) return '0';
  if (list.length === 1) return list[0];
  return mode === 'keep' ? `MAX(${list.join(',')})` : list.join('+');
};
lines.forEach((line) => {
  const c = contributions[line.key];
  if (!c) throw new Error(`${line.key} is not reachable`);
  let forms = join(c.forms, c.mode);
  let items = c.items.length ? c.items.join('+') : '0';
  if (drops[line.key]) {
    const keepIt = drops[line.key].map((n) => `(${n}=0)`).join('*');
    forms = `(${forms})*${keepIt}`;
    items = items === '0' ? '0' : `(${items})*${keepIt}`;
  }
  line.formsFormula = `=${forms}`;
  line.itemsFormula = `=${items}`;
});

// ---------- Rates (each from the original workbook, with its cell)
const rates = [
  ['r_minInd', 'Minimum fee – individual return', wb.rates.minIndividual, '$', "2027 Pricing!J7"],
  ['r_minBiz', 'Minimum fee – when a business, gift or HOA return is included', wb.rates.minBusiness, '$', "2027 Pricing!J44"],
  ['r_bkRate', 'Bookkeeping, per hour', wb.rates.bookkeeping, '$', "2027 Pricing!J51"],
  ['r_cxHour', 'Complexity time beyond a normal return, per hour', wb.rates.complexityHour, '$', "2027 Pricing!J52"],
  ['r_newClient', 'New client setup', wb.rates.newClient, '$', "2027 Pricing!J53"],
  ['r_rush', 'Rush fee, share of preparation', wb.rates.rush, '%', 'Settings!B10'],
  ['r_roundTo', 'Total rounded up to the nearest', wb.rates.roundTo, '$', 'Settings!B11'],
  ['r_discount', 'Discount (firm only – always 0 for clients)', 0, '%', 'Quote Builder D14'],
  ['r_cxHours', 'Complexity hours (firm only – always 0 for clients)', 0, '#', 'Quote Builder D15'],
  ['r_extraHours', 'Additional bookkeeping hours (firm only – always 0 for clients)', 0, '#', 'Quote Builder D12'],
];
const levels = complexityLevels.map((level, i) => ({
  label: Q.recordOptions[i].label, code: level.value, name: level.label, value: wb.levels[level.value],
}));
const books = bookkeepingLevels.map((level, i) => ({
  label: Q.bookOptions[i].label, code: level.value, name: level.label, value: wb.bkHours[level.value],
}));
levels.forEach((l) => { if (Q.recordOptions.find((o) => o.value === l.code).label !== l.label) throw new Error('level order'); });
books.forEach((l) => { if (Q.bookOptions.find((o) => o.value === l.code).label !== l.label) throw new Error('book order'); });

// ---------- Wording for the Start Here sheet, the top of the Fee Estimator and the result box
const resultSection = sectionNumber;
const texts = {
  title: '2027 Fee Estimator',
  firm: 'CPA Tax Adviser',
  instructions: `Answer each question in a gold cell: click it, then pick from the drop-down arrow or type a number. If a section doesn’t apply to you, skip it: its answers turn grey and are ignored. Your estimated fee is in section ${resultSection}, at the bottom.`,
  goToFee: 'Go to my estimated fee ↓',
  header: ['Question', 'Your answer', 'Notes'],
  feeLabel: 'YOUR ESTIMATED FEE',
  feeText: 'Based on your answers and our 2027 pricing. We confirm your final fee after we review your documents.',
  feeEmpty: 'Answer the questions above to see your estimated fee.',
  feeFormula: '=IF(hasAnything,q_total,"—")',
  feeTextFormula: '=IF(hasAnything,"Based on your answers and our 2027 pricing. We confirm your final fee after we review your documents.","Choose a return or a service above to see your estimated fee.")',
  // Built as a formula so it follows the rates on the Calculation sheet.
  fineFormula: '="Rounded up to the nearest "&TEXT(r_roundTo,"$#,##0")&". Bookkeeping hours are an estimate. Extra time beyond a normal return is "&TEXT(r_cxHour,"$#,##0")&" an hour, and we always ask first."',
  next: [
    ['Request your formal quote', 'https://www.cpataxadviser.com/contact', 'cpataxadviser.com/contact'],
    ['Book a consultation', 'https://calendly.com/paolacpacfp', 'calendly.com/paolacpacfp'],
    ['Call us', 'tel:+18644326922', '(864) 432-6922'],
    ['Email us', 'mailto:contactus@cpataxadviser.com', 'contactus@cpataxadviser.com'],
  ],
  address: 'CPA Tax Adviser · 677 Fairview Rd #80638, Simpsonville, SC 29680 · cpataxadviser.com',
  start: [
    ['title', '2027 Fee Estimator'],
    ['firm', 'CPA Tax Adviser'],
    ['gap'],
    ['heading', 'What this is'],
    ['text', 'A quick way to estimate your 2027 tax preparation fee with CPA Tax Adviser. You answer plain questions, one topic at a time, and the estimate is worked out from our 2027 pricing. It takes about five minutes.'],
    ['gap'],
    ['heading', 'How to use it'],
    ['step', '1', 'Open the Fee Estimator tab at the bottom of the window.'],
    ['step', '2', 'Answer each question in a gold cell. Click the cell, then pick from the drop-down arrow, or type a number. Type 0 if something doesn’t apply.'],
    ['step', '3', 'Go through the sections in order. If a section doesn’t apply to you, skip it: its answers turn grey and are ignored.'],
    ['step', '4', `Your estimated fee is in section ${resultSection}, at the bottom of the Fee Estimator tab. It updates as you answer.`],
    ['step', '5', 'Save the file and send it to us, or request a formal quote at cpataxadviser.com/contact.'],
    ['gap'],
    ['heading', 'What the colors mean'],
    ['swatch', 'gold', 'Yes', 'Your answer. Gold cells are the only cells you can change.'],
    ['swatch', 'grey', 'No', 'Doesn’t apply to your answers, so it’s ignored.'],
    ['gap'],
    ['heading', 'Example: how answers look'],
    ['example', 'Do you need a personal tax return?', 'Yes', 'Picked from the drop-down list.'],
    ['example', 'Interest or dividends', '2', 'Typed: two banks send you Form 1099-INT or 1099-DIV.'],
    ['example', 'Married, filing separately', 'No', 'Picked from the drop-down list.'],
    ['gap'],
    ['heading', 'Good to know'],
    ['bullet', 'This is an estimate from our 2027 pricing. We confirm your final fee after we review your documents.'],
    ['bulletFormula', '="The total is rounded up to the nearest "&TEXT(r_roundTo,"$#,##0")&". Bookkeeping hours are an estimate."'],
    ['bulletFormula', '="Extra time beyond a normal return is "&TEXT(r_cxHour,"$#,##0")&" an hour, and we always ask first."'],
    ['bullet', 'To start over, open a fresh copy of this file.'],
    ['gap'],
    ['heading', 'Questions?'],
    ['text', 'Call (864) 432-6922, email contactus@cpataxadviser.com, or visit cpataxadviser.com.'],
  ],
  calcNote: 'Hidden sheet. Prices and rates were copied from “Pricing 2027 - Quote Calculator.xlsx” (Quote Builder rows 22–156, 2027 Pricing and Settings tabs). The summary uses the same formulas as Quote Builder I5–I16. Discount, complexity hours and additional bookkeeping hours are firm-only and stay 0. When prices change, update this sheet, the original workbook and the website (src/data/quoteCalculator.js) together.',
};

writeFileSync(outFile, JSON.stringify({ rows, lists, gates, counts, lines, rates, levels, books, texts }, null, 1));
console.log(`rows ${rows.length}, answers ${Object.keys(answers).length}, counts ${counts.length}, lines ${lines.length}, gates ${gates.length}`);
console.log('sample formulas:');
for (const key of ['individual.f1040', 'individual.schB', 'individual.sch1', 'individual.f8995', 'individual.f4562', 'partnership.schL2', 'ccorp.state', 'ccorp.f4797', 'international.review', 'scorp.f4562']) {
  const l = lines.find((x) => x.key === key);
  console.log(`  ${key}: forms ${l.formsFormula}   items ${l.itemsFormula}`);
}
