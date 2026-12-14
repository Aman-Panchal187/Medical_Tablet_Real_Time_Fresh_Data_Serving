export default function Sources({ items }) {
  if (!items.length) return null;
  return (
    <section className="sources">
      <h3>Sources</h3>
      <p>Details come from these pages. Check them before relying on anything.</p>
      <ul className="source-list">
        {items.map((s) => (
          <li key={s.url}>
            <a href={s.url} target="_blank" rel="noopener noreferrer">
              <span className="source-domain">{s.domain}</span>
              <span className="source-title">{s.title}</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
