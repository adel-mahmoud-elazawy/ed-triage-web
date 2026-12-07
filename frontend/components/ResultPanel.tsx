'use client';

import { IconAlert, IconCheck, IconClipboard, IconFlag, IconInfo } from '@/components/icons';
import {
  HIGH_ACUITY_NOTICE_THRESHOLD,
  LOW_CONFIDENCE_THRESHOLD,
  formatPercent,
  titleCase,
} from '@/lib/acuity';
import type { PredictionResult } from '@/lib/types';

export type Status = 'idle' | 'loading' | 'success' | 'error';

interface ResultPanelProps {
  status: Status;
  result: PredictionResult | null;
  error: string | null;
}

function Disclaimer() {
  return (
    <p className="disclaimer">
      <IconInfo width={16} height={16} />
      <span>
        Decision support only. It does not replace clinical judgement or the department&apos;s
        triage protocol. Reassess whenever the patient&apos;s condition changes.
      </span>
    </p>
  );
}

function Derived({ result }: { result: PredictionResult }) {
  const d = result.derived;
  const dash = '—';
  const rows: [string, string][] = [
    ['Age group', titleCase(d.age_group)],
    ['Shift', titleCase(d.shift)],
    ['BMI', d.bmi.toFixed(1)],
    ['Mean arterial pressure', d.mean_arterial_pressure === null ? dash : `${d.mean_arterial_pressure} mmHg`],
    ['Pulse pressure', d.pulse_pressure === null ? dash : `${d.pulse_pressure} mmHg`],
    ['Shock index', d.shock_index === null ? dash : d.shock_index.toFixed(2)],
    ['Missing measurements', String(d.missing_measurements)],
  ];
  return (
    <details className="derived">
      <summary>Calculated values used by the model</summary>
      <dl className="derived__list">
        {rows.map(([k, v]) => (
          <div key={k} className="derived__row">
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
    </details>
  );
}

export default function ResultPanel({ status, result, error }: ResultPanelProps) {
  return (
    <aside className="result" aria-live="polite" aria-busy={status === 'loading'} id="result-panel">
      <div className="result__head">
        <span className="result__eyebrow">Assessment</span>
      </div>

      {status === 'idle' && (
        <div className="result__empty">
          <span className="result__empty-icon">
            <IconClipboard width={26} height={26} />
          </span>
          <p className="result__empty-title">No assessment yet</p>
          <p className="result__empty-text">
            Complete the form and select <strong>Assess acuity</strong>. The predicted level (1 is most
            severe, 5 is least severe) and the probability of each level appear here.
          </p>
        </div>
      )}

      {status === 'loading' && (
        <div className="result__loading" role="status">
          <div className="skeleton skeleton--badge" />
          <div className="skeleton skeleton--line" />
          <div className="skeleton skeleton--line skeleton--short" />
          <div className="skeleton skeleton--block" />
          <span className="sr-only">Assessing patient</span>
        </div>
      )}

      {status === 'error' && (
        <div className="notice notice--error" role="alert">
          <IconAlert width={18} height={18} />
          <div>
            <p className="notice__title">Assessment could not be completed</p>
            <p className="notice__text">{error}</p>
          </div>
        </div>
      )}

      {status === 'success' && result && (
        <div className="result__body">
          <div className="verdict" data-level={result.predicted_level}>
            <div className="verdict__badge" aria-hidden="true">
              {result.predicted_level}
            </div>
            <div>
              <p className="verdict__label">{result.predicted_label}</p>
              <p className="verdict__sub">
                Predicted acuity, level {result.predicted_level} of 5
              </p>
            </div>
          </div>
          <p className="sr-only">
            Predicted acuity level {result.predicted_level}, {result.predicted_label}.
          </p>

          <div className="metrics">
            <div className="metric">
              <span className="metric__value">{formatPercent(result.confidence)}</span>
              <span className="metric__label">Probability of predicted level</span>
            </div>
            <div className="metric">
              <span className="metric__value">{formatPercent(result.high_acuity_probability)}</span>
              <span className="metric__label">Probability of level 1 or 2</span>
            </div>
          </div>

          {result.predicted_level > 2 && result.high_acuity_probability >= HIGH_ACUITY_NOTICE_THRESHOLD && (
            <div className="notice notice--warn" role="note">
              <IconAlert width={18} height={18} />
              <p className="notice__text">
                The model also gives a notable probability ({formatPercent(result.high_acuity_probability)}) to
                level 1 or 2. Consider reviewing this patient for escalation.
              </p>
            </div>
          )}

          {result.confidence < LOW_CONFIDENCE_THRESHOLD && (
            <div className="notice notice--info" role="note">
              <IconInfo width={18} height={18} />
              <p className="notice__text">
                Probability is spread across several levels, so this estimate is uncertain.
              </p>
            </div>
          )}

          <h3 className="result__h">Probability by level</h3>
          <ul className="bars">
            {result.probabilities.map((p) => (
              <li
                key={p.level}
                className={`bar${p.level === result.predicted_level ? ' is-top' : ''}`}
                data-level={p.level}
              >
                <span className="bar__level">
                  <span className="bar__dot" aria-hidden="true" />
                  {p.level}
                </span>
                <span className="bar__name">{p.label}</span>
                <span className="bar__track" aria-hidden="true">
                  <span className="bar__fill" style={{ width: `${Math.max(p.probability * 100, 0.8)}%` }} />
                </span>
                <span className="bar__pct">{formatPercent(p.probability)}</span>
              </li>
            ))}
          </ul>

          <h3 className="result__h">Clinical flags</h3>
          {result.flags.length === 0 ? (
            <p className="flags-none">
              <IconCheck width={16} height={16} />
              No vital-sign thresholds exceeded.
            </p>
          ) : (
            <ul className="flags">
              {result.flags.map((f) => (
                <li key={f.key} className="flag">
                  <IconFlag width={14} height={14} />
                  {f.label}
                </li>
              ))}
            </ul>
          )}

          <Derived result={result} />
        </div>
      )}

      <Disclaimer />
    </aside>
  );
}
