import Sources from './Sources.jsx';
import SeverityBadge from './SeverityBadge.jsx';

// "No interaction reported" is deliberately not worded or coloured as "safe".
const VERDICTS = {
  avoid: {
    tone: 'danger',
    title: 'No, do not take them together',
    hint: 'A trusted source advises against this combination. Talk to a doctor.',
    nothing: 'The sources advise against this pair but do not describe the effects.',
  },
  caution: {
    tone: 'warn',
    title: 'Only with care',
    hint: 'An interaction or precaution is reported. Ask a doctor or pharmacist first.',
    nothing: 'The sources ask for caution but do not describe the effects.',
  },
  no_interaction_reported: {
    tone: 'ok',
    title: 'No interaction is reported',
    hint: 'This does not guarantee they are safe for you. Check with a doctor or pharmacist.',
    nothing: 'The sources describe no effects from combining them. Each medicine can still cause its own side effects, shown in the comparison below.',
  },
  unclear: {
    tone: 'unknown',
    title: 'Not known from trusted sources',
    hint: 'Do not assume they are safe together. Ask a doctor or pharmacist.',
    nothing: 'The sources do not say what happens when these two are taken together.',
  },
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
  const taken = x.already_taken;

  return (
    <div className="result">
      <div className={`panel verdict verdict-${verdict.tone}`}>
        <div className="summary-head">
          <div>
            <p className="pair">Can you take {a.name} and {b.name} together?</p>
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
        <ListBlock title="Symptoms to watch for" items={x.symptoms_to_watch} />
        <ListBlock title="Advice" items={x.advice} />
      </div>

      {taken && (
        <div className={`panel happens ${taken.needs_recovery ? 'recovery' : 'recovery-none'}`}>
          <h3>What if you have already taken both?</h3>
          {taken.needs_recovery ? (
            <>
              <ListBlock title="What to do" items={taken.steps} />
              <section className="block block-danger">
                {taken.seek_help_if.length > 0 && <h3>Get medical help if</h3>}
                <ul className="rows">
                  {taken.seek_help_if.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              </section>
            </>
          ) : (
            <p>{taken.message}</p>
          )}
        </div>
      )}

      <div className="panel compare">
        <h3>Comparison</h3>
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
