import Sources from './Sources.jsx';
import SeverityBadge from './SeverityBadge.jsx';

// "No interaction reported" is deliberately not worded or coloured as "safe".
const VERDICTS = {
  avoid: {
    tone: 'danger',
    title: 'No, avoid taking them together',
    hint: 'A trusted source advises against this combination. Talk to a doctor or pharmacist.',
    nothing: 'The sources advise against this combination but do not describe the effects.',
  },
  caution: {
    tone: 'warn',
    title: 'Only with care',
    hint: 'An interaction or precaution is reported. Follow the advice below and ask a doctor or pharmacist.',
    nothing: 'The sources ask for caution but do not describe the effects.',
  },
  no_interaction_reported: {
    tone: 'ok',
    title: 'No interaction is reported',
    hint: 'This does not guarantee it is right for you. Check with a doctor or pharmacist.',
    nothing: 'The sources describe no effects from having this food with the medicine.',
  },
  unclear: {
    tone: 'unknown',
    title: 'Not known from trusted sources',
    hint: 'Do not assume it is fine. Ask a doctor or pharmacist.',
    nothing: 'The sources do not say what happens when they are taken together.',
  },
};

function List({ title, items, tone }) {
  if (!items.length) return null;
  return (
    <section className={`block ${tone ? `block-${tone}` : ''}`}>
      <h3>{title}</h3>
      <ul className="rows">
        {items.map((item, i) => (
          <li key={i}>{item}</li>
        ))}
      </ul>
    </section>
  );
}

export default function FoodInteractionResult({ data, onRefresh, refreshing }) {
  const refresh = (
    <button className="btn btn-ghost btn-sm" onClick={onRefresh} disabled={refreshing}>
      Refresh
    </button>
  );

  if (!data.found) {
    return (
      <div className="result">
        <div className="panel empty">
          <h2>Could not check this combination</h2>
          <p>{data.message}</p>
          {refresh}
        </div>
        <Sources items={data.sources} />
      </div>
    );
  }

  const x = data.interaction;
  const verdict = VERDICTS[x.verdict] || VERDICTS.unclear;
  const taken = x.already_taken;

  return (
    <div className="result">
      <div className={`panel verdict verdict-${verdict.tone}`}>
        <div className="summary-head">
          <div>
            <p className="pair">Can you have {x.food.name} with {x.drug.name}?</p>
            <h2>{verdict.title}</h2>
          </div>
          {refresh}
        </div>
        <SeverityBadge severity={x.severity} />
        {x.summary && <p className="verdict-summary">{x.summary}</p>}
        <p className="verdict-hint">{verdict.hint}</p>
      </div>

      <div className="panel happens">
        <h3>What happens if you take them together?</h3>
        {x.what_happens.length > 0 ? (
          <ul className="rows">
            {x.what_happens.map((item, i) => (
              <li key={i}>{item}</li>
            ))}
          </ul>
        ) : (
          <p>{verdict.nothing}</p>
        )}
        <List title="How to take them safely" items={x.timing_advice} />
      </div>

      <div className={`panel happens ${taken.needs_recovery ? 'recovery' : 'recovery-none'}`}>
        <h3>What if you have already had both?</h3>
        {taken.needs_recovery ? (
          <>
            <List title="What to do" items={taken.steps} />
            <List title="Get medical help if" items={taken.seek_help_if} tone="danger" />
          </>
        ) : (
          <p>{taken.message}</p>
        )}
      </div>

      <Sources items={data.sources} />
    </div>
  );
}
