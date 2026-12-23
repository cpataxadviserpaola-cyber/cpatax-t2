import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import Icon from './Icon.jsx';
import SectionHead from './SectionHead.jsx';
import { Chip, Options, Question, QuestionList, Stepper } from './QuoteFields.jsx';
import { links } from '../data/site.js';
import {
  businessQuestions,
  businessTypes,
  incomeQuestions,
  internationalQuestions,
  residenceOptions,
  strategicQuestions,
  tiers,
} from '../data/assessmentQuestions.js';
import { assessTier, chosenBusinesses } from './assessTier.js';

// Tax Complexity Assessment for the Pricing page: one topic per screen in plain language, with a
// progress bar, then the tier of the pricing guide the client appears to fall under and why. It
// never shows a price: the next step is a consultation for a personalized quote. The questions
// and the tier each answer points to are in src/data/assessmentQuestions.js.

const initial = {
  personal: true,
  business: false,
  residence: 'resident',
  states: 1,
  picks: {},
  bizOn: {},
  bizPicks: {},
  intl: {},
};

export default function ComplexityAssessment() {
  const [answers, setAnswers] = useState(initial);
  const [current, setCurrent] = useState('start');
  const wizardRef = useRef(null);
  const headingRef = useRef(null);
  const moved = useRef(false);

  const update = (changes) => setAnswers((now) => ({ ...now, ...changes }));
  const setIn = (key, id, value) => setAnswers((now) => ({ ...now, [key]: { ...now[key], [id]: value } }));

  const businesses = chosenBusinesses(answers);
  const steps = [
    { id: 'start', title: 'Getting Started' },
    answers.personal && { id: 'personal', title: 'Your Personal Return' },
    answers.personal && { id: 'income', title: 'Your Income' },
    answers.personal && { id: 'strategic', title: 'Stock Pay & Major Transactions' },
    answers.business && { id: 'business', title: 'Your Business' },
    { id: 'abroad', title: 'Outside the U.S.' },
    { id: 'result', title: 'Your Assessment' },
  ].filter(Boolean);
  const index = Math.max(0, steps.findIndex((step) => step.id === current));
  const step = steps[index];
  const isResult = step.id === 'result';
  const questionSteps = steps.length - 1;
  // The progress bar fills up to and including the current step.
  const done = isResult ? questionSteps : index + 1;
  // Next waits for a return to be chosen.
  const blocked =
    (step.id === 'start' && !answers.personal && !answers.business) || (step.id === 'business' && businesses.length === 0);

  const { tier, reasons } = assessTier(answers);
  const service = tier.id === 'international' ? 'international' : businesses.length ? 'business-tax' : 'individual';

  const go = (id) => {
    moved.current = true;
    setCurrent(id);
  };
  const startOver = () => {
    setAnswers(initial);
    go('start');
  };

  // After Next or Back, bring the top of the card into view below the site header (its scroll-margin)
  // and move focus to the new heading.
  useEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    const card = wizardRef.current;
    const top = card.getBoundingClientRect().top;
    const headerRoom = parseFloat(getComputedStyle(card).scrollMarginTop) || 0;
    if (top < headerRoom || top > window.innerHeight * 0.4) card.scrollIntoView({ block: 'start' });
    headingRef.current?.focus({ preventScroll: true });
  }, [current]);

  return (
    <div className="quote">
      <SectionHead eyebrow="Complexity assessment" title={<>Find Your <em>Complexity Tier</em></>} center>
        Answer a few questions about your tax situation. In about two minutes, you'll see which of our
        four service tiers fits you, and you can book a consultation for your personalized quote.
      </SectionHead>

      <div className="quote-wizard form-card" ref={wizardRef}>
        <div className="quote-progress">
          <div className="quote-progress-top">
            <span>{isResult ? 'All done' : `Step ${index + 1} of ${questionSteps}`}</span>
            {!isResult && (
              <button className="quote-restart" type="button" onClick={startOver}>
                Start over
              </button>
            )}
          </div>
          <div
            className="quote-progress-track"
            role="progressbar"
            aria-label="Assessment progress"
            aria-valuemin={0}
            aria-valuemax={questionSteps}
            aria-valuenow={done}
          >
            <span className="quote-progress-fill" style={{ width: `${(done / questionSteps) * 100}%` }} />
          </div>
        </div>

        <h3 className="quote-panel-title" ref={headingRef} tabIndex={-1}>
          {step.title}
        </h3>

        {step.id === 'start' && (
          <>
            <p className="quote-panel-intro">Which returns do you need help with? You can choose both.</p>
            <div className="quote-chips is-two">
              <Chip
                icon="user"
                label="Personal tax return"
                hint="For you, or you and your spouse"
                checked={answers.personal}
                onChange={() => update({ personal: !answers.personal })}
              />
              <Chip
                icon="building"
                label="Business tax return"
                hint="S corporation, partnership, C corporation or HOA"
                checked={answers.business}
                onChange={() => update({ business: !answers.business })}
              />
            </div>
            {blocked && <p className="quote-note">Choose at least one to continue.</p>}
          </>
        )}

        {step.id === 'personal' && (
          <>
            <p className="quote-panel-intro">Two questions about the return itself.</p>
            <Question label="Which describes you?">
              <Options
                name="residence"
                label="Which describes you?"
                options={residenceOptions}
                value={answers.residence}
                onChange={(residence) => update({ residence })}
              />
            </Question>
            <Question label="How many state returns do you file?">
              <div className="quote-row">
                <Stepper id="assess-states" label="State returns" value={answers.states} max={10} onChange={(states) => update({ states })} />
              </div>
              <p className="quote-note">Most people file one. Choose 0 if your state has no income tax.</p>
            </Question>
          </>
        )}

        {step.id === 'income' && (
          <>
            <p className="quote-panel-intro">
              Wages, pensions, Social Security, interest, dividends and everyday investment sales are part of
              every return. Select anything else you have. If nothing applies, select Next.
            </p>
            <QuestionList prefix="assess" questions={incomeQuestions} picks={answers.picks} onChange={(id, value) => setIn('picks', id, value)} />
          </>
        )}

        {step.id === 'strategic' && (
          <>
            <p className="quote-panel-intro">Select anything that applies this year. If nothing does, select Next.</p>
            <QuestionList prefix="assess" questions={strategicQuestions} picks={answers.picks} onChange={(id, value) => setIn('picks', id, value)} />
          </>
        )}

        {step.id === 'business' && (
          <>
            <p className="quote-panel-intro">Which business returns do you need? Choose each one.</p>
            <div className="quote-chips">
              {businessTypes.map((type) => (
                <Chip
                  key={type.value}
                  label={type.label}
                  hint={type.hint}
                  checked={Boolean(answers.bizOn[type.value])}
                  onChange={() => setIn('bizOn', type.value, !answers.bizOn[type.value])}
                />
              ))}
            </div>
            {blocked ? (
              <p className="quote-note">Choose at least one business return, or go back and untick Business tax return.</p>
            ) : (
              <Question label="Does any of these businesses…">
                <QuestionList
                  prefix="assess-business"
                  questions={businessQuestions}
                  picks={answers.bizPicks}
                  onChange={(id, value) => setIn('bizPicks', id, value)}
                />
              </Question>
            )}
          </>
        )}

        {step.id === 'abroad' && (
          <>
            <p className="quote-panel-intro">Income, accounts and companies outside the U.S. need extra reporting. Select anything that applies. If none do, select Next.</p>
            <QuestionList prefix="assess-intl" questions={internationalQuestions} picks={answers.intl} onChange={(id, value) => setIn('intl', id, value)} />
          </>
        )}

        {isResult && (
          <div className="quote-result assess-result surface-dark" aria-live="polite">
            <p className="quote-result-label">Your complexity tier</p>
            <p className="assess-tier">{tier.name}</p>
            <p className="quote-result-text">
              Based on your answers, you appear to fall under our <strong>{tier.name}</strong> tier.
            </p>

            <ol className="assess-scale" aria-label="Our four service tiers, from simplest to most complex">
              {tiers.map((item) => (
                <li key={item.id} className={item.id === tier.id ? 'is-on' : undefined} aria-current={item.id === tier.id ? 'true' : undefined}>
                  {item.name}
                </li>
              ))}
            </ol>

            <div className="assess-why">
              <p className="assess-why-title">Why this tier may apply</p>
              <p>{tier.about}</p>
              {reasons.length > 0 && (
                <ul>
                  {reasons.map((reason) => (
                    <li key={reason}>
                      <Icon name="check" />
                      {reason}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <p className="assess-cta">Book a consultation to receive your personalized quote.</p>
            <div className="quote-actions">
              <a className="btn btn-gold" href={links.schedule} target="_blank" rel="noopener noreferrer">
                Book a Consultation
                <Icon name="arrow" />
              </a>
              <Link className="btn btn-ghost-light" to={`/contact?service=${service}`}>
                Contact Us
              </Link>
            </div>
            <p className="quote-fine">
              This assessment is an initial indication based only on your answers. It is not a formal quote
              or an offer of services. We confirm your tier, scope and fee after we review your tax situation
              and documents.
            </p>
          </div>
        )}

        <div className="quote-nav">
          {index > 0 ? (
            <button className="btn btn-outline quote-back" type="button" onClick={() => go(steps[index - 1].id)}>
              <Icon name="arrow" />
              {isResult ? 'Change My Answers' : 'Back'}
            </button>
          ) : (
            <span />
          )}
          {isResult ? (
            <button className="btn btn-outline" type="button" onClick={startOver}>
              Start Over
            </button>
          ) : (
            <button className="btn btn-primary" type="button" disabled={blocked} onClick={() => go(steps[index + 1].id)}>
              {steps[index + 1].id === 'result' ? 'See My Tier' : 'Next'}
              <Icon name="arrow" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
