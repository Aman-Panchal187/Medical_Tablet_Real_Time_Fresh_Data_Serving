import { useRef, useState } from 'react';
import { api } from '../api.js';
import FeedbackBox from '../components/FeedbackBox.jsx';
import InteractionResult from '../components/InteractionResult.jsx';
import LoadingAnimation from '../components/LoadingAnimation.jsx';

const EXAMPLES = [
  ['Dolo 650', 'Pantoprazole'],
  ['Ibuprofen', 'Aspirin'],
  ['Azithromycin', 'Cetirizine'],
];

export default function Interactions() {
  const [drugA, setDrugA] = useState('');
  const [drugB, setDrugB] = useState('');
  const [searched, setSearched] = useState(null);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const requestId = useRef(0);

  async function check(first, second, refresh = false) {
    const a = first.trim();
    const b = second.trim();
    if (a.length < 2 || b.length < 2) {
      setError('Enter both medicine names');
      return;
    }
    const id = ++requestId.current; // ignore stale responses
    setError('');
    setLoading(true);
    setSearched([a, b]);
    if (!refresh) setData(null);
    try {
      const params = new URLSearchParams({ drugA: a, drugB: b });
      if (refresh) params.set('refresh', 'true');
      const result = await api(`/tablets/interaction?${params}`);
      if (id === requestId.current) setData(result);
    } catch (err) {
      if (id === requestId.current) {
        setData(null);
        setError(err.message);
      }
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }

  return (
    <main className="container">
      <section className="search-hero">
        <h1>Check two medicines together</h1>
        <p className="muted">
          See whether trusted medical sites report an interaction, and compare the two side by side.
        </p>

        <form
          className="pair-form"
          onSubmit={(e) => {
            e.preventDefault();
            check(drugA, drugB);
          }}
        >
          <input value={drugA} onChange={(e) => setDrugA(e.target.value)} placeholder="First medicine, e.g. Dolo 650" maxLength={80} autoFocus aria-label="First medicine" />
          <span className="pair-plus" aria-hidden="true">+</span>
          <input value={drugB} onChange={(e) => setDrugB(e.target.value)} placeholder="Second medicine" maxLength={80} aria-label="Second medicine" />
          <button className="btn btn-primary" disabled={loading}>
            {loading ? 'Checking…' : 'Check interaction'}
          </button>
        </form>

        <div className="examples">
          <span className="muted small">Try:</span>
          {EXAMPLES.map(([a, b]) => (
            <button
              key={a}
              type="button"
              className="chip-btn"
              disabled={loading}
              onClick={() => {
                setDrugA(a);
                setDrugB(b);
                check(a, b);
              }}
            >
              {a} + {b}
            </button>
          ))}
        </div>
      </section>

      {error && <div className="alert alert-error" role="alert">{error}</div>}

      {loading && !data && <LoadingAnimation name={searched.join(' + ')} />}
      {loading && data && <div className="refresh-bar">Refreshing live data…</div>}

      {data && <InteractionResult data={data} onRefresh={() => check(...searched, true)} refreshing={loading} />}

      <FeedbackBox page="drug-interaction" />

      <footer className="disclaimer">
        ⚕️ For information only. This is not medical advice. Always ask a doctor or pharmacist
        before combining medicines.
      </footer>
    </main>
  );
}
