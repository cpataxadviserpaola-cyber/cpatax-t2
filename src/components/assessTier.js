import {
  businessQuestions,
  businessTypes,
  incomeQuestions,
  internationalQuestions,
  multipleBusinesses,
  multiState,
  residenceOptions,
  strategicQuestions,
  tiers,
} from '../data/assessmentQuestions.js';

// The complexity assessment's result: the highest tier any answer points to, with the reasons
// at that tier. Only answers on steps the client sees count, so unticking "Personal tax return"
// drops its answers.

const rank = (tierId) => tiers.findIndex((tier) => tier.id === tierId);

export const chosenBusinesses = (answers) =>
  answers.business ? businessTypes.filter((type) => answers.bizOn[type.value]) : [];

export function assessTier(answers) {
  const found = [];
  const note = (item) => item?.tier && found.push(item);
  const ticked = (questions, picks) => questions.filter((question) => picks[question.id]).forEach(note);

  if (answers.personal) {
    note(residenceOptions.find((option) => option.value === answers.residence));
    if (answers.states > 1) note(multiState);
    ticked(incomeQuestions, answers.picks);
    ticked(strategicQuestions, answers.picks);
  }
  const businesses = chosenBusinesses(answers);
  businesses.forEach(note);
  if (businesses.length > 1) note(multipleBusinesses);
  if (businesses.length) ticked(businessQuestions, answers.bizPicks);
  if (answers.personal || businesses.length) ticked(internationalQuestions, answers.intl);

  const top = Math.max(0, ...found.map((item) => rank(item.tier)));
  return {
    tier: tiers[top],
    reasons: found.filter((item) => rank(item.tier) === top).map((item) => item.reason),
  };
}
