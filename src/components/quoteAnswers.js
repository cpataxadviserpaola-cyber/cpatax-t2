import {
  businessTypes,
  filingQuestions,
  internationalQuestions,
  internationalReview,
  otherServices,
  personalSteps,
  returnTypes,
} from '../data/quoteQuestions.js';

// Turns a client's answers in the fee estimator into the Quote Builder's inputs (lines with their
// # Forms and # Items, plus the engagement settings), so estimate() in quoteEstimate.js prices them
// exactly as the workbook does. Discount, complexity hours and additional bookkeeping hours are
// firm-only and stay 0.

export const personalQuestions = [...filingQuestions, ...personalSteps.flatMap((step) => step.questions)];

export const chosenBusinesses = (answers) =>
  answers.business ? businessTypes.filter((type) => answers.bizOn[type.value]) : [];

export const hasInternational = (answers) =>
  (answers.personal || answers.business) && answers.abroad && internationalQuestions.some((question) => answers.intl[question.id]);

// Bookkeeping is asked when there is a business: self-employment, a farm or a business return.
export const needsBooks = (answers) =>
  Boolean(answers.personal && (answers.picks.selfEmployed || answers.picks.farming)) || chosenBusinesses(answers).length > 0;

export function workbookInputs(answers) {
  const lines = {};
  const dropped = new Set();
  // Within one return, a line asked for twice is charged once (its items add up)…
  const keep = (key, forms, items = 0) => {
    const current = lines[key] ?? { forms: 0, items: 0 };
    lines[key] = { forms: Math.max(current.forms, forms), items: current.items + items };
  };
  // …while each business return adds its own lines.
  const addUp = (key, forms, items = 0) => {
    const current = lines[key] ?? { forms: 0, items: 0 };
    lines[key] = { forms: current.forms + forms, items: current.items + items };
  };
  const ask = (questions, picks, add = keep) =>
    questions.forEach((question) => {
      const count = picks[question.id];
      if (!count) return;
      question.adds(count).forEach(([key, forms, items]) => add(key, forms, items));
      question.drops?.forEach((key) => dropped.add(key));
    });

  if (answers.personal) {
    keep(returnTypes.find((type) => type.value === answers.returnType).line, 1);
    if (answers.states) keep('individual.state', answers.states);
    if (answers.statesHigh) keep('individual.stateHigh', answers.statesHigh);
    if (answers.cities) keep('individual.city', answers.cities);
    ask(personalQuestions, answers.picks);
  }
  if (hasInternational(answers)) {
    ask(internationalQuestions, answers.intl);
    keep(internationalReview, 1);
  }
  chosenBusinesses(answers).forEach((type) => {
    const business = answers.biz[type.value];
    addUp(type.base, 1);
    if (type.owners && business.owners) addUp(type.owners.line, business.owners);
    if (business.states) addUp(type.state, business.states);
    if (type.depreciation && business.assets) addUp(type.depreciation, 1, business.assets);
    ask(type.questions, business.picks, addUp);
  });
  ask(otherServices, answers.extras);
  dropped.forEach((key) => delete lines[key]);

  return {
    client: answers.client,
    complexity: answers.records,
    complexityHours: 0,
    rush: answers.rush,
    discount: 0,
    bookkeeping: needsBooks(answers) ? answers.books : 'BK0',
    businesses: answers.bookBusinesses,
    extraHours: 0,
    lines,
  };
}
