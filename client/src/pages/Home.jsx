import { useRef, useState } from 'react';
import { api } from '../api.js';
import LoadingAnimation from '../components/LoadingAnimation.jsx';
import FeedbackBox from '../components/FeedbackBox.jsx';
import TabletResult from '../components/TabletResult.jsx';

const EXAMPLES = ['Dolo 650', 'Crocin', 'Augmentin 625', 'Ibuprofen', 'Pantoprazole'];

export default function Home() {
  const [name, setName] = useState('');
  const [searched, setSearched] = useState('');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const requestId = useRef(0);

  async function search(tabletName, refresh = false) {
    const q = tabletName.trim();
    if (q.length < 2) {
      setError('Enter at least 2 characters');
      return;
    }
    const id = ++requestId.current; // ignore stale responses
    setError('');
    setLoading(true);
    setSearched(q);
    if (!refresh) setData(null);
    try {
      const result = await api(`/tablets/search?name=${encodeURIComponent(q)}${refresh ? '&refresh=true' : ''}`);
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

  const onSubmit = (e) => {
    e.preventDefault();
    search(name);
  };

  return (
    <main className="container">
      <section className="search-hero">
        <h1>Find fresh information about any tablet</h1>
        <p className="muted">
          Indian and international brands. Details are read live from trusted medical sites, with
          source links.
        </p>

        <form className="search-box" onSubmit={onSubmit}>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Enter a tablet name, e.g. Dolo 650"
            maxLength={80}
            autoFocus
            aria-label="Tablet name"
          />
          <button className="btn btn-primary" disabled={loading}>
            {loading ? 'Searching…' : 'Search'}
          </button>
        </form>

        <div className="examples">
          <span className="muted small">Try:</span>
          {EXAMPLES.map((ex) => (
            <button
              key={ex}
              type="button"
              className="chip chip-btn"
              disabled={loading}
              onClick={() => {
                setName(ex);
                search(ex);
              }}
            >
              {ex}
            </button>
          ))}
        </div>
      </section>

      {error && <div className="alert alert-error" role="alert">{error}</div>}

      {loading && !data && <LoadingAnimation name={searched} />}
      {loading && data && <div className="refresh-bar">Refreshing live data…</div>}

      {data && <TabletResult key={data.query} data={data} onRefresh={() => search(searched, true)} refreshing={loading} />}

      <FeedbackBox page="tablet-search" />

      <footer className="disclaimer">
        ⚕️ For information only. This is not medical advice. Always consult a doctor or pharmacist
        before taking any medicine.
      </footer>
    </main>
  );
}
