import { useState } from 'react';

function Block({ title, tone, children }) {
  return (
    <section className={`block ${tone ? `block-${tone}` : ''}`}>
      <h3>{title}</h3>
      {children}
    </section>
  );
}

const Tags = ({ items }) => (
  <ul className="tags">
    {items.map((item, i) => (
      <li key={i}>{item}</li>
    ))}
  </ul>
);

const Rows = ({ items }) => (
  <ul className="rows">
    {items.map((item, i) => (
      <li key={i}>{item}</li>
    ))}
  </ul>
);

// Only tabs that actually have content are shown.
function buildTabs(t) {
  const tabs = [];

  if (t.uses.length || t.brand_names.length || t.notes) {
    tabs.push({
      id: 'overview',
      label: 'Overview',
      content: (
        <>
          {t.uses.length > 0 && <Block title="What it is used for"><Tags items={t.uses} /></Block>}
          {t.brand_names.length > 0 && <Block title="Also sold as"><Tags items={t.brand_names} /></Block>}
          {t.notes && <Block title="Good to know"><p>{t.notes}</p></Block>}
        </>
      ),
    });
  }

  if (t.dosage || t.how_to_take || t.storage) {
    tabs.push({
      id: 'dosage',
      label: 'Dosage',
      content: (
        <>
          {t.dosage && <Block title="Recommended dose"><p>{t.dosage}</p></Block>}
          {t.how_to_take && <Block title="How to take it"><p>{t.how_to_take}</p></Block>}
          {t.storage && <Block title="Storage"><p>{t.storage}</p></Block>}
        </>
      ),
    });
  }

  if (t.side_effects_common.length || t.side_effects_serious.length) {
    tabs.push({
      id: 'effects',
      label: 'Side effects',
      content: (
        <>
          {t.side_effects_serious.length > 0 && (
            <Block title="Serious: get medical help" tone="danger">
              <Rows items={t.side_effects_serious} />
            </Block>
          )}
          {t.side_effects_common.length > 0 && (
            <Block title="Common"><Tags items={t.side_effects_common} /></Block>
          )}
        </>
      ),
    });
  }

  if (
    t.warnings.length ||
    t.contraindications.length ||
    t.interactions.length ||
    t.pregnancy_and_breastfeeding
  ) {
    tabs.push({
      id: 'safety',
      label: 'Safety',
      content: (
        <>
          {t.contraindications.length > 0 && (
            <Block title="Do not take it if you have" tone="danger">
              <Rows items={t.contraindications} />
            </Block>
          )}
          {t.warnings.length > 0 && (
            <Block title="Warnings" tone="warn"><Rows items={t.warnings} /></Block>
          )}
          {t.interactions.length > 0 && (
            <Block title="Interactions"><Rows items={t.interactions} /></Block>
          )}
          {t.pregnancy_and_breastfeeding && (
            <Block title="Pregnancy and breastfeeding">
              <p>{t.pregnancy_and_breastfeeding}</p>
            </Block>
          )}
        </>
      ),
    });
  }

  return tabs;
}

export default function TabletResult({ data, onRefresh, refreshing }) {
  const [activeId, setActiveId] = useState(null);

  const status = (
    <div className="status">
      <button className="btn btn-ghost btn-sm" onClick={onRefresh} disabled={refreshing}>
        Refresh
      </button>
    </div>
  );

  if (!data.found) {
    return (
      <div className="result">
        <div className="panel empty">
          <h2>No reliable information found</h2>
          <p>{data.message}</p>
          {status}
        </div>
      </div>
    );
  }

  const t = data.tablet;
  const tabs = buildTabs(t);
  const active = tabs.find((tab) => tab.id === activeId) || tabs[0];

  const facts = [
    ['Composition', t.composition],
    ['Drug class', t.drug_class],
    ['Manufacturer', t.manufacturer],
  ].filter(([, value]) => value);

  return (
    <div className="result">
      <div className="panel summary">
        <div className="summary-head">
          <div>
            <h2>{t.tablet_name || data.query}</h2>
            {t.generic_name && <p className="generic">{t.generic_name}</p>}
          </div>
          {status}
        </div>
        {facts.length > 0 && (
          <dl className="facts">
            {facts.map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>

      {active && (
        <div className="panel details">
          <div className="tabs" role="tablist">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                role="tab"
                aria-selected={tab.id === active.id}
                className={tab.id === active.id ? 'tab active' : 'tab'}
                onClick={() => setActiveId(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <div className="tab-body" role="tabpanel" key={active.id}>
            {active.content}
          </div>
        </div>
      )}

      <section className="sources">
        <h3>Sources</h3>
        <p>Details come from these pages. Check them before relying on anything.</p>
        <ul className="source-list">
          {data.sources.map((s) => (
            <li key={s.url}>
              <a href={s.url} target="_blank" rel="noopener noreferrer">
                <span className="source-domain">{s.domain}</span>
                <span className="source-title">{s.title}</span>
              </a>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
