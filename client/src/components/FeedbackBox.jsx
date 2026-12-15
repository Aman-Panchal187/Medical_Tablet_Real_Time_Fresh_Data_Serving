import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';

const LABELS = ['', 'Poor', 'Fair', 'Good', 'Very good', 'Excellent'];
const MAX_COMMENT = 500;

export default function FeedbackBox({ page }) {
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);

  const shown = hover || rating;

  async function submit(e) {
    e.preventDefault();
    if (!rating) {
      setError('Please choose a star rating before submitting.');
      return;
    }
    setError('');
    setSending(true);
    try {
      // The comment is optional; the star rating is not.
      await api('/feedback', { method: 'POST', body: { page, rating, comment: comment.trim() || null } });
      setDone(true);
    } catch (err) {
      setError(err.message || 'Could not send your feedback. Please try again.');
    } finally {
      setSending(false);
    }
  }

  function reset() {
    setRating(0);
    setHover(0);
    setComment('');
    setError('');
    setDone(false);
  }

  if (done) {
    return (
      <section className="panel feedback-box feedback-done" aria-live="polite">
        <h3>Thank you!</h3>
        <p>Your feedback is now published.</p>
        <div className="feedback-actions">
          <Link to="/feedback" className="btn btn-primary btn-sm">See all feedback</Link>
          <button type="button" className="btn btn-ghost btn-sm" onClick={reset}>Write another</button>
        </div>
      </section>
    );
  }

  return (
    <form className="panel feedback-box" onSubmit={submit} noValidate>
      <h3>How was this page?</h3>
      <p className="muted small">Rate it from 1 to 5 stars. Adding a comment is optional.</p>

      <div className="star-picker" role="radiogroup" aria-label="Rating" onMouseLeave={() => setHover(0)}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={rating === n}
            aria-label={`${n} star${n > 1 ? 's' : ''}`}
            className={n <= shown ? 'star-btn on' : 'star-btn'}
            onMouseEnter={() => setHover(n)}
            onClick={() => {
              setRating(n);
              setError('');
            }}
          >
            ★
          </button>
        ))}
        <span className="star-label">{LABELS[shown]}</span>
      </div>

      <label className="field feedback-field">
        <span>Comment (optional)</span>
        <textarea
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          maxLength={MAX_COMMENT}
          rows={3}
          placeholder="Tell us what worked well or what could be better"
        />
        <small className="muted counter">{comment.length}/{MAX_COMMENT}</small>
      </label>

      {error && <div className="alert alert-error" role="alert">{error}</div>}

      <button className="btn btn-primary" disabled={sending}>
        {sending ? 'Publishing…' : 'Publish feedback'}
      </button>
    </form>
  );
}
