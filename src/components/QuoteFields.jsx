import { useState } from 'react';
import Icon from './Icon.jsx';

// The question controls shared by the Pricing page's complexity assessment
// (ComplexityAssessment.jsx) and the fee estimator (QuoteCalculator.jsx).

// A number with − and + buttons. While typing, the box keeps what was typed.
export function Stepper({ id, label, value, min = 0, max = 99, onChange }) {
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
export function Chip({ icon, label, hint, checked, onChange, children }) {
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
export function QuestionList({ prefix, questions, picks, onChange }) {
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
export function Options({ name, label, options, value, onChange }) {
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
export function Switch({ name, label, options, value, onChange }) {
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

export function Question({ label, children }) {
  return (
    <div className="quote-question">
      <p className="quote-question-label">{label}</p>
      {children}
    </div>
  );
}
