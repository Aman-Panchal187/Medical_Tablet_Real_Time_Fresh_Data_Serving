import Sources from './Sources.jsx';

// "No interaction reported" is deliberately not worded or coloured as "safe".
const VERDICTS = {
  avoid: { tone: 'danger', title: 'Do not take these together', hint: 'A trusted source advises against this combination. Talk to a doctor.' },
  caution: { tone: 'warn', title: 'Take together only with care', hint: 'An interaction or precaution is reported. Ask a doctor or pharmacist first.' },
  no_interaction_reported: { tone: 'ok', title: 'No interaction reported', hint: 'The sources report none. That does not guarantee it is safe for you.' },
  unclear: { tone: 'unknown', title: 'Not enough information', hint: 'The sources do not say either way. Do not assume they are safe together.' },
};

const ROWS = [
  ['Active ingredient', 'generic_name'],
  ['Drug class', 'drug_class'],
  ['Used for', 'uses'],
  ['How to take', 'how_to_take'],
  ['Side effects', 'side_effects'],
  ['Warnings', 'warnings'],
];

function Cell({ value }) {
  if (Array.isArray(value)) {
    if (!value.length) return <span className="muted">Not stated</span>;
    return (
      <ul>
        {value.map((v, i) => (
          <li key={i}>{v}</li>
        ))}
      </ul>
    );
  }
  return value ? <span>{value}</span> : <span className="muted">Not stated</span>;
}

function ListBlock({ title, items }) {
  if (!items.length) return null;
  return (
    <section className="block">
      <h3>{title}</h3>
      <ul className="rows">
        {items.map((item, i) => (
          <li key={i}>{item}</li>
        ))}
      </ul>
    </section>
  );
}

export default function InteractionResult({ data, onRefresh, refreshing }) {
  const refresh = (
    <button className="btn btn-ghost btn-sm" onClick={onRefresh} disabled={refreshing}>
      Refresh
    </button>
  );

  if (!data.found) {
    return (
      <div className="result">
        <div className="panel empty">
          <h2>Could not check this pair</h2>
          <p>{data.message}</p>
          {refresh}
        </div>
        <Sources items={data.sources} />
      </div>
    );
  }

  const x = data.interaction;
  const verdict = VERDICTS[x.verdict] || VERDICTS.unclear;
  const [a, b] = x.drugs;
  const hasDetails = x.what_happens.length || x.symptoms_to_watch.length || x.advice.length;

  return (
    <div className="result">
      <div className={`panel verdict verdict-${verdict.tone}`}>
        <div className="summary-head">
          <div>
            <p className="pair">{a.name} + {b.name}</p>
            <h2>{verdict.title}</h2>
          </div>
          {refresh}
        </div>
        {x.summary && <p className="verdict-summary">{x.summary}</p>}
        <p className="verdict-hint">{verdict.hint}</p>
      </div>

      {hasDetails > 0 && (
        <div className="panel">
          <div className="tab-body">
            <ListBlock title="What happens if taken together" items={x.what_happens} />
            <ListBlock title="Symptoms to watch for" items={x.symptoms_to_watch} />
            <ListBlock title="Advice" items={x.advice} />
          </div>
        </div>
      )}

      <div className="panel compare">
        <h3>Side-by-side comparison</h3>
        <div className="compare-names">
          <span>{a.name}</span>
          <span>{b.name}</span>
        </div>
        {ROWS.filter(([, key]) => a[key]?.length || b[key]?.length).map(([label, key]) => (
          <div className="compare-row" key={key}>
            <h4>{label}</h4>
            <div className="compare-cells">
              <div><Cell value={a[key]} /></div>
              <div><Cell value={b[key]} /></div>
            </div>
          </div>
        ))}
      </div>

      <Sources items={data.sources} />
    </div>
  );
}
