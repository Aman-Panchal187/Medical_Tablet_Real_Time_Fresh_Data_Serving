import { useEffect, useState } from 'react';

const STEPS = [
  'Searching trusted medical sources…',
  'Reading the fetched pages…',
  'Extracting verified details…',
  'Checking source links…',
  'Almost there…',
];

export default function LoadingAnimation({ name }) {
  const [step, setStep] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setStep((s) => Math.min(s + 1, STEPS.length - 1)), 3500);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="loader card" role="status" aria-live="polite">
      <div className="orbit">
        <div className="ring ring-1" />
        <div className="ring ring-2" />
        <div className="pill-core">💊</div>
        <span className="dot dot-1" />
        <span className="dot dot-2" />
        <span className="dot dot-3" />
      </div>
      <h3>Looking up “{name}”</h3>
      <p className="muted loader-step" key={step}>{STEPS[step]}</p>
      <div className="shimmer-lines" aria-hidden="true">
        <div className="shimmer" style={{ width: '80%' }} />
        <div className="shimmer" style={{ width: '60%' }} />
        <div className="shimmer" style={{ width: '70%' }} />
      </div>
    </div>
  );
}
