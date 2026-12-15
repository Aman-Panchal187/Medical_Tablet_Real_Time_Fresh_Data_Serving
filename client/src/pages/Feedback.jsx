import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../api.js';
import Stars from '../components/Stars.jsx';
import { PAGE_LABELS } from '../pageLabels.js';

const PAGE_SIZE = 10;

const dateFormat = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', year: 'numeric' });

export function FeedbackCard({ item }) {
  return (
    <li className={`panel fb-card ${item.isMine ? 'is-mine' : ''}`}>
      <div className="fb-head">
        <span className="fb-avatar" aria-hidden="true">{item.userName.trim().charAt(0).toUpperCase()}</span>
        <div className="fb-who">
          <strong>{item.userName}</strong>
          {item.isMine && <span className="you-badge">You</span>}
          <span className="muted small">{dateFormat.format(new Date(item.createdAt))}</span>
        </div>
        <span className="fb-page">{PAGE_LABELS[item.page] || item.page}</span>
      </div>
      <Stars value={item.rating} />
      {item.comment && <p className="fb-comment">{item.comment}</p>}
    </li>
  );
}

export default function Feedback() {
  const [pageFilter, setPageFilter] = useState('');
  const [mine, setMine] = useState(false);
  const [items, setItems] = useState([]);
  const [summary, setSummary] = useState({ total: 0, average: null, hasMore: false });
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const requestId = useRef(0);

  const fetchPage = useCallback(
    async (offset) => {
      const params = new URLSearchParams({ limit: String(PAGE_SIZE), offset: String(offset) });
      if (pageFilter) params.set('page', pageFilter);
      if (mine) params.set('mine', 'true');
      return api(`/feedback?${params}`);
    },
    [pageFilter, mine],
  );

  // Reload from the start whenever a filter changes.
  useEffect(() => {
    const id = ++requestId.current;
    setLoading(true);
    setError('');
    fetchPage(0)
      .then((data) => {
        if (id !== requestId.current) return;
        setItems(data.items);
        setSummary({ total: data.total, average: data.average, hasMore: data.hasMore });
      })
      .catch((err) => id === requestId.current && setError(err.message))
      .finally(() => id === requestId.current && setLoading(false));
  }, [fetchPage]);

  async function loadMore() {
    const id = requestId.current;
    setLoadingMore(true);
    setError('');
    try {
      const data = await fetchPage(items.length);
      if (id !== requestId.current) return;
      setItems((prev) => [...prev, ...data.items]);
      setSummary({ total: data.total, average: data.average, hasMore: data.hasMore });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingMore(false);
    }
  }

  const filters = [['', 'All pages'], ...Object.entries(PAGE_LABELS)];

  return (
    <main className="container">
      <section className="search-hero">
        <h1>Feedback</h1>
        <p className="muted">See what other people think, and your own feedback too.</p>
      </section>

      <div className="fb-toolbar">
        <div className="fb-filters" role="group" aria-label="Filter by page">
          {filters.map(([value, label]) => (
            <button
              key={value || 'all'}
              type="button"
              className={pageFilter === value ? 'filter-chip active' : 'filter-chip'}
              onClick={() => setPageFilter(value)}
            >
              {label}
            </button>
          ))}
        </div>
        <label className="toggle">
          <input type="checkbox" checked={mine} onChange={(e) => setMine(e.target.checked)} />
          <span>Only my feedback</span>
        </label>
      </div>

      {summary.total > 0 && (
        <div className="fb-summary">
          <span className="fb-average">{summary.average?.toFixed(1)}</span>
          <Stars value={summary.average || 0} />
          <span className="muted">
            {summary.total} {summary.total === 1 ? 'review' : 'reviews'}
          </span>
        </div>
      )}

      {error && <div className="alert alert-error" role="alert">{error}</div>}

      {loading ? (
        <div className="center-inline"><div className="spinner" aria-label="Loading" /></div>
      ) : items.length === 0 && !error ? (
        <div className="panel empty">
          <h2>{mine ? 'You have not given feedback yet' : 'No feedback yet'}</h2>
          <p>Use the feedback box at the bottom of any page to be the first.</p>
        </div>
      ) : (
        <ul className="fb-list">
          {items.map((item) => (
            <FeedbackCard key={item.id} item={item} />
          ))}
        </ul>
      )}

      {!loading && summary.hasMore && (
        <div className="center-inline">
          <button className="btn btn-ghost" onClick={loadMore} disabled={loadingMore}>
            {loadingMore ? 'Loading…' : 'Load more'}
          </button>
        </div>
      )}
    </main>
  );
}
