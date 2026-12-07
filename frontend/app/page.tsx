'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import ResultPanel, { type Status } from '@/components/ResultPanel';
import TriageForm from '@/components/TriageForm';
import { IconCross } from '@/components/icons';
import { ApiError, fetchHealth, requestPrediction } from '@/lib/api';
import {
  EMPTY_FORM,
  SAMPLE_FORM,
  currentArrival,
  toPayload,
  validate,
  type FormErrors,
  type FormKey,
  type FormState,
} from '@/lib/form';
import type { Health, PredictionResult } from '@/lib/types';

type ServiceState = 'checking' | 'ready' | 'no-model' | 'offline';

function serviceState(h: Health | null | undefined): ServiceState {
  if (h === undefined) return 'checking';
  if (h === null) return 'offline';
  return h.model_loaded ? 'ready' : 'no-model';
}

const SERVICE_TEXT: Record<ServiceState, string> = {
  checking: 'Checking service',
  ready: 'Model ready',
  'no-model': 'Model not loaded',
  offline: 'Service unreachable',
};

export default function Page() {
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [errors, setErrors] = useState<FormErrors>({});
  const [status, setStatus] = useState<Status>('idle');
  const [result, setResult] = useState<PredictionResult | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);
  const [health, setHealth] = useState<Health | null | undefined>(undefined);
  const abortRef = useRef<AbortController | null>(null);

  // Arrival time defaults to "now" (set after mount to avoid hydration mismatch).
  useEffect(() => {
    setForm((prev) => ({ ...prev, ...currentArrival() }));
  }, []);

  useEffect(() => {
    let alive = true;
    fetchHealth().then((h) => {
      if (alive) setHealth(h);
    });
    return () => {
      alive = false;
      abortRef.current?.abort();
    };
  }, []);

  const handleChange = useCallback(<K extends FormKey>(key: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    // Editing a field clears its own error (and the BP errors when the toggle changes).
    setErrors((prev) => {
      const next: FormErrors = { ...prev };
      delete next[key];
      if (key === 'bp_not_measured') {
        delete next.systolic_bp;
        delete next.diastolic_bp;
      }
      return next;
    });
  }, []);

  const resetResult = () => {
    abortRef.current?.abort();
    setStatus('idle');
    setResult(null);
    setApiError(null);
  };

  const handleReset = () => {
    setForm({ ...EMPTY_FORM, ...currentArrival() });
    setErrors({});
    resetResult();
  };

  const handleSample = () => {
    setForm((prev) => ({
      ...SAMPLE_FORM,
      arrival_day: prev.arrival_day,
      arrival_hour: prev.arrival_hour,
      arrival_month: prev.arrival_month,
    }));
    setErrors({});
    resetResult();
  };

  const handleNow = () => {
    setForm((prev) => ({ ...prev, ...currentArrival() }));
    setErrors((prev) => {
      const next = { ...prev };
      delete next.arrival_day;
      delete next.arrival_hour;
      delete next.arrival_month;
      return next;
    });
  };

  const handleSubmit = async () => {
    const found = validate(form);
    setErrors(found);
    const firstKey = Object.keys(found)[0];
    if (firstKey) {
      document.getElementById(`f-${firstKey}`)?.focus();
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setStatus('loading');
    setApiError(null);
    document.getElementById('result-panel')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

    try {
      const data = await requestPrediction(toPayload(form), controller.signal);
      setResult(data);
      setStatus('success');
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      setApiError(err instanceof ApiError ? err.message : 'Unexpected error. Please try again.');
      setStatus('error');
    }
  };

  const service = serviceState(health);

  return (
    <>
      <header className="topbar">
        <div className="container topbar__inner">
          <div className="brand">
            <span className="brand__mark">
              <IconCross width={18} height={18} />
            </span>
            <div>
              <h1 className="brand__title">ED Triage Acuity Assessment</h1>
              <p className="brand__sub">Emergency department decision support</p>
            </div>
          </div>
          <span className={`service service--${service}`} role="status">
            <span className="service__dot" aria-hidden="true" />
            {SERVICE_TEXT[service]}
          </span>
        </div>
      </header>

      <main className="container layout">
        <TriageForm
          form={form}
          errors={errors}
          loading={status === 'loading'}
          onChange={handleChange}
          onSubmit={handleSubmit}
          onReset={handleReset}
          onSample={handleSample}
          onNow={handleNow}
        />
        <ResultPanel status={status} result={result} error={apiError} />
      </main>

      <footer className="container footer">
        <p>
          Acuity levels: 1 most severe, 5 least severe. Predictions are statistical estimates from
          information available at triage and are not a diagnosis. No patient data is stored by this
          application.
        </p>
      </footer>
    </>
  );
}
