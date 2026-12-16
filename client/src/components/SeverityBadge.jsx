// Severity comes only from what the trusted pages say; never guessed.
const LEVELS = {
  severe: { tone: 'danger', label: 'Severe interaction' },
  moderate: { tone: 'warn', label: 'Moderate interaction' },
  low: { tone: 'low', label: 'Low interaction' },
  not_stated: { tone: 'unknown', label: 'Severity not stated by sources' },
  none: { tone: 'ok', label: 'No interaction reported' },
  unknown: { tone: 'unknown', label: 'Severity unknown' },
};

export default function SeverityBadge({ severity }) {
  const level = LEVELS[severity] || LEVELS.unknown;
  return (
    <span className={`severity severity-${level.tone}`}>
      <span className="severity-dot" />
      {level.label}
    </span>
  );
}
