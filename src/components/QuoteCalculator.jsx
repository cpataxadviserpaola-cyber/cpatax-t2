import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import Icon from './Icon.jsx';
import SectionHead from './SectionHead.jsx';
import { links } from '../data/site.js';
import { quoteRules } from '../data/quoteCalculator.js';
import {
  bookOptions,
  businessTypes,
  filingQuestions,
  internationalQuestions,
  otherServices,
  personalSteps,
  recordOptions,
  returnTypes,
} from '../data/quoteQuestions.js';
import { chosenBusinesses, hasInternational, needsBooks, workbookInputs } from './quoteAnswers.js';
import { estimate } from './quoteEstimate.js';
import { dollars } from './Calculators/format.js';

// Fee estimator for the Pricing page, for clients: one topic per screen in plain language, with a
// progress bar, then the estimated fee. Answers become the Quote Builder workbook's inputs
// (quoteAnswers.js) and are priced exactly as the workbook prices them (quoteEstimate.js).

const blankBusiness = (type) => ({ owners: type.owners?.start ?? 0, states: 1, assets: 0, picks: {} });
const initial = {
  personal: true,
  business: false,
  client: 'new',
  rush: false,
  returnType: 'resident',
  states: 1,
  statesHigh: 0,
  cities: 0,
  picks: {},
  abroad: false,
  intl: {},
  bizOn: {},
  biz: Object.fromEntries(businessTypes.map((type) => [type.value, blankBusiness(type)])),
  books: 'BK0',
  bookBusinesses: 1,
  records: 'L01',
  extras: {},
};

// A number with − and + buttons. While typing, the box keeps what was typed.
function Stepper({ id, label, value, min = 0, max = 99, onChange }) {
  const [typed, setTyped] = useState(null);
  const set = (next) => onChange(Math.min(max, Math.max(min, Math.round(next))));
  return (
    <div className="field quote-count">
      <label htmlFor={id}>{label}</label>
      <div className="calc-stepper">
        <button type="button" aria-label={`Fewer – ${label}`} disabled={value <= min} onClick={() => set(value - 1)}>
          <Icon name="minus" />
        </button>
        <input
          id={id}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          value={typed ?? value}
          onFocus={(event) => event.target.select()}
          onBlur={() => setTyped(null)}
          onChange={(event) => {
            const text = event.target.value.replace(/\D/g, '');
            setTyped(text);
            const next = parseInt(text, 10);
            set(Number.isNaN(next) ? min : next);
          }}
        />
        <button type="button" aria-label={`More – ${label}`} disabled={value >= max} onClick={() => set(value + 1)}>
          <Icon name="plus" />
        </button>
      </div>
    </div>
  );
}

// A yes/no card. Ticked, it can ask "how many?" underneath.
function Chip({ icon, label, hint, checked, onChange, children }) {
  return (
    <div className={`quote-chip${checked ? ' is-on' : ''}`}>
      <label>
        <input type="checkbox" checked={checked} onChange={onChange} />
        {icon && (
          <span className="quote-chip-icon">
            <Icon name={icon} />
          </span>
        )}
        <span className="quote-chip-text">
          {label}
          {hint && <small>{hint}</small>}
        </span>
        <span className="quote-chip-check" aria-hidden="true">
          <Icon name="check" />
        </span>
      </label>
      {checked && children}
    </div>
  );
}

// A list of yes/no questions; picks holds each answer's count (0 = not ticked).
function QuestionList({ prefix, questions, picks, onChange }) {
  return (
    <div className="quote-chips">
      {questions.map((question) => {
        const value = picks[question.id] ?? 0;
        return (
          <Chip
            key={question.id}
            label={question.label}
            hint={question.hint}
            checked={value > 0}
            onChange={() => onChange(question.id, value ? 0 : question.count?.start ?? 1)}
          >
            {question.count && (
              <Stepper
                id={`${prefix}-${question.id}`}
                label={question.count.label}
                value={value}
                min={question.count.min}
                max={question.count.max}
                onChange={(next) => onChange(question.id, next)}
              />
            )}
          </Chip>
        );
      })}
    </div>
  );
}

// One choice from a few, each with a line on what it means.
function Options({ name, label, options, value, onChange }) {
  return (
    <div className="quote-options" role="radiogroup" aria-label={label}>
      {options.map((option) => (
        <label className={`quote-option${value === option.value ? ' is-on' : ''}`} key={option.value}>
          <input type="radio" name={name} value={option.value} checked={value === option.value} onChange={() => onChange(option.value)} />
          <strong>{option.label}</strong>
          {option.text && <span>{option.text}</span>}
        </label>
      ))}
    </div>
  );
}

// Two or three short choices side by side.
function Switch({ name, label, options, value, onChange }) {
  return (
    <div className="field">
      <span className="quote-field-label" id={`${name}-label`}>
        {label}
      </span>
      <div className="calc-switch" role="radiogroup" aria-labelledby={`${name}-label`} style={{ '--n': options.length }}>
        {options.map((option) => (
          <label key={option.value}>
            <input type="radio" name={name} value={option.value} checked={value === option.value} onChange={() => onChange(option.value)} />
            <span>{option.label}</span>
          </label>
        ))}
      </div>
    </div>
  );
}

function Question({ label, children }) {
  return (
    <div className="quote-question">
      <p className="quote-question-label">{label}</p>
      {children}
    </div>
  );
}

export default function QuoteCalculator() {
  const [answers, setAnswers] = useState(initial);
  const [current, setCurrent] = useState('start');
  // Steps whose list starts closed ("Less Common Situations") and has been opened.
  const [opened, setOpened] = useState({});
  const wizardRef = useRef(null);
  const headingRef = useRef(null);
  const moved = useRef(false);

  const update = (changes) => setAnswers((now) => ({ ...now, ...changes }));
  const setIn = (key, id, value) => setAnswers((now) => ({ ...now, [key]: { ...now[key], [id]: value } }));
  const setBusiness = (type, changes) =>
    setAnswers((now) => ({ ...now, biz: { ...now.biz, [type]: { ...now.biz[type], ...changes } } }));
  const setBusinessPick = (type, id, value) =>
    setAnswers((now) => ({
      ...now,
      biz: { ...now.biz, [type]: { ...now.biz[type], picks: { ...now.biz[type].picks, [id]: value } } },
    }));

  const inputs = workbookInputs(answers);
  const result = estimate(inputs);
  const hasAnything = Object.keys(inputs.lines).length > 0;

  const steps = [
    { id: 'start', title: 'Getting Started' },
    answers.personal && { id: 'personal', title: 'Your Personal Return' },
    ...(answers.personal ? personalSteps.map((step) => ({ id: step.id, title: step.title })) : []),
    answers.business && { id: 'business', title: 'Your Business' },
    (answers.personal || answers.business) && { id: 'abroad', title: 'Outside the U.S.' },
    needsBooks(answers) && { id: 'books', title: 'Your Books' },
    { id: 'other', title: 'Other Services' },
    result.forms > 0 && { id: 'documents', title: 'Your Documents' },
    { id: 'result', title: 'Your Estimate' },
  ].filter(Boolean);
  const index = Math.max(0, steps.findIndex((step) => step.id === current));
  const step = steps[index];
  const isResult = step.id === 'result';
  const questionSteps = steps.length - 1;
  // The progress bar fills up to and including the current step.
  const done = isResult ? questionSteps : index + 1;

  const go = (id) => {
    moved.current = true;
    setCurrent(id);
  };
  const startOver = () => {
    setAnswers(initial);
    setOpened({});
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

  const service = chosenBusinesses(answers).length
    ? 'business-tax'
    : hasInternational(answers)
      ? 'international'
      : result.planning > 0 && result.forms === 0
        ? 'planning'
        : 'individual';

  const personalStep = personalSteps.find((item) => item.id === step.id);

  return (
    <div className="quote">
      <SectionHead eyebrow="Fee estimator" title={<>Estimate Your <em>2027 Fee</em></>} center>
        Answer a few simple questions, one topic at a time. It takes about five minutes, and you'll see
        your estimated fee at the end.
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
            aria-label="Estimator progress"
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
            <p className="quote-panel-intro">Tell us what you need. You can choose both.</p>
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
            <div className="quote-row is-two">
              <Switch
                name="client"
                label="Have you worked with us before?"
                options={[
                  { value: 'new', label: 'No, I’m new' },
                  { value: 'returning', label: 'Yes' },
                ]}
                value={answers.client}
                onChange={(client) => update({ client })}
              />
              <Switch
                name="rush"
                label="When do you need it?"
                options={[
                  { value: 'standard', label: 'Usual timeline' },
                  { value: 'rush', label: 'Rush' },
                ]}
                value={answers.rush ? 'rush' : 'standard'}
                onChange={(timing) => update({ rush: timing === 'rush' })}
              />
            </div>
            {!answers.personal && !answers.business && (
              <p className="quote-note">Only need planning, a gift tax return or an amended return? Select Next.</p>
            )}
          </>
        )}

        {step.id === 'personal' && (
          <>
            <p className="quote-panel-intro">A few details about the return itself.</p>
            <Question label="Which describes you?">
              <Options
                name="returnType"
                label="Which describes you?"
                options={returnTypes}
                value={answers.returnType}
                onChange={(returnType) => update({ returnType })}
              />
            </Question>
            <Question label="How many state and local returns do you need?">
              <div className="quote-row is-three">
                <Stepper id="quote-states" label="State returns" value={answers.states} max={10} onChange={(states) => update({ states })} />
                <Stepper
                  id="quote-states-high"
                  label="New York, California or Massachusetts"
                  value={answers.statesHigh}
                  max={3}
                  onChange={(statesHigh) => update({ statesHigh })}
                />
                <Stepper id="quote-cities" label="City or local returns" value={answers.cities} max={10} onChange={(cities) => update({ cities })} />
              </div>
              <p className="quote-note">Most people file one state return. New York, California and Massachusetts returns take more work, so they're counted on their own.</p>
            </Question>
            <Question label="Do any of these apply?">
              <QuestionList prefix="quote" questions={filingQuestions} picks={answers.picks} onChange={(id, value) => setIn('picks', id, value)} />
            </Question>
          </>
        )}

        {personalStep && (
          <>
            <p className="quote-panel-intro">{personalStep.intro}</p>
            {personalStep.collapsed &&
            !opened[personalStep.id] &&
            !personalStep.questions.some((question) => answers.picks[question.id]) ? (
              <button className="btn btn-outline quote-more" type="button" onClick={() => setOpened((now) => ({ ...now, [personalStep.id]: true }))}>
                Show the List
                <Icon name="chevron" />
              </button>
            ) : (
              <QuestionList prefix="quote" questions={personalStep.questions} picks={answers.picks} onChange={(id, value) => setIn('picks', id, value)} />
            )}
          </>
        )}

        {step.id === 'business' && (
          <>
            <p className="quote-panel-intro">Which business returns do you need? Choose each one, then answer a few questions about it.</p>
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
            {chosenBusinesses(answers).map((type) => {
              const business = answers.biz[type.value];
              return (
                <div className="quote-business" key={type.value}>
                  <p className="quote-business-name">{type.label}</p>
                  <div className="quote-row is-three">
                    {type.owners && (
                      <Stepper
                        id={`quote-${type.value}-owners`}
                        label={type.owners.label}
                        value={business.owners}
                        min={1}
                        max={50}
                        onChange={(owners) => setBusiness(type.value, { owners })}
                      />
                    )}
                    <Stepper
                      id={`quote-${type.value}-states`}
                      label="How many state returns?"
                      value={business.states}
                      max={20}
                      onChange={(states) => setBusiness(type.value, { states })}
                    />
                    {type.depreciation && (
                      <Stepper
                        id={`quote-${type.value}-assets`}
                        label="Assets it depreciates"
                        value={business.assets}
                        max={200}
                        onChange={(assets) => setBusiness(type.value, { assets })}
                      />
                    )}
                  </div>
                  <p className="quote-question-label">Does the business…</p>
                  <QuestionList
                    prefix={`quote-${type.value}`}
                    questions={type.questions}
                    picks={business.picks}
                    onChange={(id, value) => setBusinessPick(type.value, id, value)}
                  />
                </div>
              );
            })}
            {chosenBusinesses(answers).length === 0 && <p className="quote-note">Choose at least one business return, or go back and untick Business tax return.</p>}
          </>
        )}

        {step.id === 'abroad' && (
          <>
            <p className="quote-panel-intro">Foreign income, accounts and companies need extra reporting.</p>
            <div className="quote-row">
              <Switch
                name="abroad"
                label="Do you have any income, accounts, companies or trusts outside the U.S.?"
                options={[
                  { value: 'no', label: 'No' },
                  { value: 'yes', label: 'Yes' },
                ]}
                value={answers.abroad ? 'yes' : 'no'}
                onChange={(abroad) => update({ abroad: abroad === 'yes' })}
              />
            </div>
            {answers.abroad && (
              <Question label="Select everything that applies. An international review is included once.">
                <QuestionList prefix="quote-intl" questions={internationalQuestions} picks={answers.intl} onChange={(id, value) => setIn('intl', id, value)} />
              </Question>
            )}
          </>
        )}

        {step.id === 'books' && (
          <>
            <p className="quote-panel-intro">Your return starts from your business records. Tell us how ready they are.</p>
            <Question label="How are your business's books?">
              <Options name="books" label="How are your business's books?" options={bookOptions} value={answers.books} onChange={(books) => update({ books })} />
            </Question>
            {answers.books !== 'BK0' && (
              <div className="quote-row">
                <Stepper
                  id="quote-book-businesses"
                  label="How many businesses need this help?"
                  value={answers.bookBusinesses}
                  min={1}
                  max={20}
                  onChange={(bookBusinesses) => update({ bookBusinesses })}
                />
              </div>
            )}
          </>
        )}

        {step.id === 'other' && (
          <>
            <p className="quote-panel-intro">Anything else we can help with? If not, select Next.</p>
            <QuestionList prefix="quote-other" questions={otherServices} picks={answers.extras} onChange={(id, value) => setIn('extras', id, value)} />
          </>
        )}

        {step.id === 'documents' && (
          <>
            <p className="quote-panel-intro">Last question. How ready your documents are affects how long your return takes.</p>
            <Options name="records" label="How organized are your tax documents?" options={recordOptions} value={answers.records} onChange={(records) => update({ records })} />
          </>
        )}

        {isResult && (
          <div className="quote-result surface-dark" aria-live="polite">
            {hasAnything ? (
              <>
                <p className="quote-result-label">Your estimated fee</p>
                <p className="quote-total">{dollars(result.total)}</p>
                <p className="quote-result-text">
                  Based on your answers and our 2027 pricing. We confirm your final fee after we review your documents.
                </p>
                <div className="quote-actions">
                  <Link className="btn btn-gold" to={`/contact?service=${service}`}>
                    Request My Formal Quote
                    <Icon name="arrow" />
                  </Link>
                  <a className="btn btn-ghost-light" href={links.schedule} target="_blank" rel="noopener noreferrer">
                    Book a Consultation
                  </a>
                </div>
                <p className="quote-fine">
                  Rounded up to the nearest ${quoteRules.roundTo}. Bookkeeping hours are an estimate. Extra time beyond a
                  normal return is ${quoteRules.complexityHourly} an hour, and we always ask first.
                </p>
              </>
            ) : (
              <>
                <p className="quote-result-label">Nothing selected yet</p>
                <p className="quote-result-text">Go back and choose a return or a service to see your estimated fee.</p>
              </>
            )}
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
            <button className="btn btn-primary" type="button" onClick={() => go(steps[index + 1].id)}>
              {steps[index + 1].id === 'result' ? 'See My Estimate' : 'Next'}
              <Icon name="arrow" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
