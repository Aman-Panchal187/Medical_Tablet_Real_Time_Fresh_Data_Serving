import { useRef, useState } from 'react';
import { api } from '../api.js';
import FeedbackBox from '../components/FeedbackBox.jsx';
import FoodInteractionResult from '../components/FoodInteractionResult.jsx';
import LoadingAnimation from '../components/LoadingAnimation.jsx';

const EXAMPLES = [
  ['Warfarin', 'Spinach'],
  ['Atorvastatin', 'Grapefruit'],
  ['Metronidazole', 'Alcohol'],
  ['Paracetamol', 'Banana'],
];

export default function FoodInteractions() {
  const [drug, setDrug] = useState('');
  const [food, setFood] = useState('');
  const [searched, setSearched] = useState(null);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const requestId = useRef(0);

  async function check(drugName, foodName, refresh = false) {
    const d = drugName.trim();
    const f = foodName.trim();
    if (d.length < 2 || f.length < 2) {
      setError('Enter both the medicine and the food');
      return;
    }
    const id = ++requestId.current; // ignore stale responses
    setError('');
    setLoading(true);
    setSearched([d, f]);
    if (!refresh) setData(null);
    try {
      const params = new URLSearchParams({ drug: d, food: f });
      if (refresh) params.set('refresh', 'true');
      const result = await api(`/tablets/food-interaction?${params}`);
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
        <h1>Can you have this food with your medicine?</h1>
        <p className="muted">
          Check a medicine against a food or drink, see what could happen, and what to do if you
          already had both.
        </p>

        <form
          className="pair-form"
          onSubmit={(e) => {
            e.preventDefault();
            check(drug, food);
          }}
        >
          <input value={drug} onChange={(e) => setDrug(e.target.value)} placeholder="Medicine, e.g. Warfarin" maxLength={80} autoFocus aria-label="Medicine" />
          <span className="pair-plus" aria-hidden="true">+</span>
          <input value={food} onChange={(e) => setFood(e.target.value)} placeholder="Food or drink, e.g. Spinach" maxLength={80} aria-label="Food or drink" />
          <button className="btn btn-primary" disabled={loading}>
            {loading ? 'Checking…' : 'Check food interaction'}
          </button>
        </form>

        <div className="examples">
          <span className="muted small">Try:</span>
          {EXAMPLES.map(([d, f]) => (
            <button
              key={d}
              type="button"
              className="chip-btn"
              disabled={loading}
              onClick={() => {
                setDrug(d);
                setFood(f);
                check(d, f);
              }}
            >
              {d} + {f}
            </button>
          ))}
        </div>
      </section>

      {error && <div className="alert alert-error" role="alert">{error}</div>}

      {loading && !data && <LoadingAnimation name={searched.join(' + ')} />}
      {loading && data && <div className="refresh-bar">Refreshing live data…</div>}

      {data && <FoodInteractionResult data={data} onRefresh={() => check(...searched, true)} refreshing={loading} />}

      <FeedbackBox page="food-drug-interaction" />

      <footer className="disclaimer">
        ⚕️ For information only. This is not medical advice. If you feel unwell after taking a
        medicine with a food or drink, contact a doctor or pharmacist.
      </footer>
    </main>
  );
}
