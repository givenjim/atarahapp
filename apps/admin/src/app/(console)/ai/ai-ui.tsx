import {
  capabilityLabel,
  outcomeLabel,
  percent,
  providerSummary,
  type AiProviderInfo,
  type AiUsage,
} from '@/lib/ai';

const n = (v: number) => v.toLocaleString('en-KE');

export function ProviderCard({ provider }: { provider: AiProviderInfo }) {
  return (
    <section className="card" aria-labelledby="ai-provider-title">
      <div style={{ padding: 16 }}>
        <h2 id="ai-provider-title" className="section-title">
          Provider
        </h2>
        <p>{providerSummary(provider)}</p>
        <dl className="kv">
          <dt>Configured adapter</dt>
          <dd>{provider.reference}</dd>
          <dt>Model</dt>
          <dd>{provider.model}</dd>
          <dt>API key</dt>
          <dd>{provider.keyConfigured ? 'Present in the secret store' : 'Not configured'}</dd>
        </dl>
        <p className="muted notice">
          The key is read from the server&apos;s secret store (ATARAH_AI_API_KEY). It is never shown
          here and never stored in the database.
        </p>
      </div>
    </section>
  );
}

/** Aggregates only. There is deliberately nowhere on this screen that could show a member's request or answer. */
export function UsageView({ usage }: { usage: AiUsage }) {
  const outcomes = Object.entries(usage.byOutcome).sort((a, b) => b[1] - a[1]);
  return (
    <>
      <section className="card" aria-label="Usage summary">
        <div className="stat-row" style={{ padding: 16 }}>
          <Stat label="Requests" value={n(usage.total)} />
          <Stat label="Members who used AI" value={n(usage.uniqueMembers)} />
          <Stat label="Answered" value={percent(usage.byOutcome.OK ?? 0, usage.total)} />
          <Stat label="Test-mode calls" value={n(usage.testModeCalls)} />
        </div>
      </section>

      <section className="card" aria-labelledby="ai-by-capability">
        <div style={{ padding: '16px 16px 0' }}>
          <h2 id="ai-by-capability" className="section-title">
            By capability
          </h2>
        </div>
        {usage.byCapability.length === 0 ? (
          <p className="empty">No AI requests in this period.</p>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th scope="col">Capability</th>
                <th scope="col">Requests</th>
                <th scope="col">Answered</th>
                <th scope="col">Blocked</th>
                <th scope="col">Failed</th>
                <th scope="col">Limited or off</th>
                <th scope="col">Tokens in / out</th>
                <th scope="col">Avg latency</th>
              </tr>
            </thead>
            <tbody>
              {usage.byCapability.map((c) => (
                <tr key={c.capability}>
                  <th scope="row">{capabilityLabel(c.capability)}</th>
                  <td>{n(c.total)}</td>
                  <td>{n(c.ok)}</td>
                  <td>{n(c.blocked)}</td>
                  <td>{n(c.failed)}</td>
                  <td>{n(c.limited)}</td>
                  <td>
                    {n(c.inputTokens)} / {n(c.outputTokens)}
                  </td>
                  <td>{c.avgLatencyMs ? `${n(c.avgLatencyMs)} ms` : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      {outcomes.length > 0 ? (
        <section className="card" aria-labelledby="ai-by-outcome">
          <div style={{ padding: '16px 16px 0' }}>
            <h2 id="ai-by-outcome" className="section-title">
              Outcomes
            </h2>
          </div>
          <table className="table">
            <thead>
              <tr>
                <th scope="col">Outcome</th>
                <th scope="col">Requests</th>
              </tr>
            </thead>
            <tbody>
              {outcomes.map(([o, count]) => (
                <tr key={o}>
                  <th scope="row">{outcomeLabel(o)}</th>
                  <td>{n(count)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ) : null}

      {usage.byDay.length > 0 ? (
        <section className="card" aria-labelledby="ai-by-day">
          <div style={{ padding: '16px 16px 0' }}>
            <h2 id="ai-by-day" className="section-title">
              Requests per day
            </h2>
          </div>
          <table className="table">
            <thead>
              <tr>
                <th scope="col">Day (Nairobi)</th>
                <th scope="col">Requests</th>
              </tr>
            </thead>
            <tbody>
              {usage.byDay.map((d) => (
                <tr key={d.date}>
                  <th scope="row">{d.date}</th>
                  <td>{n(d.count)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ) : null}
    </>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="stat">
      <div className="muted">{label}</div>
      <strong>{value}</strong>
    </div>
  );
}
