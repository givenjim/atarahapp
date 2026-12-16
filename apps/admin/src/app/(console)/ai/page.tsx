import { errorOf } from '@/lib/api';
import { can, currentAdmin } from '@/lib/admin';
import { AI_PERMISSION } from '@/lib/ai';
import { getAiSettings, getAiUsage } from '@/lib/ai-api';
import { apiRange, parseFinanceRange } from '@/lib/finance';
import { RangeForm } from '../finance/finance-ui';
import { AiFlagSwitch, LimitsForm } from './ai-controls';
import { ProviderCard, UsageView } from './ai-ui';

export const metadata = { title: 'AI' };

type SearchParams = Promise<{ from?: string; to?: string }>;

export default async function AiPage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const me = await currentAdmin();
  if (!can(me.permissions, AI_PERMISSION)) {
    return (
      <div className="card empty" role="alert">
        You do not have access to AI settings.
      </div>
    );
  }
  const range = parseFinanceRange(sp);
  const [settings, usage] = await Promise.all([getAiSettings(), getAiUsage(apiRange(range))]);

  return (
    <>
      <div className="page-head">
        <h1>AI</h1>
        <p>
          Switch AI features on and off, set limits, and see how much AI is used. Usage is shown as
          totals only: administrators cannot read what members asked or what AI answered, and by
          default Atarah does not store it. Turning a switch off takes effect within about half a
          minute.
        </p>
      </div>

      {!settings.data ? (
        <p className="alert" role="alert">
          {errorOf(settings.error, settings.response).message}
        </p>
      ) : (
        <>
          <ProviderCard provider={settings.data.data.provider} />
          <section className="card" aria-labelledby="ai-switches-title">
            <div style={{ padding: '16px 16px 0' }}>
              <h2 id="ai-switches-title" className="section-title">
                Switches
              </h2>
              <p className="muted">
                A feature runs only when the master switch and its own switch are both on. Every
                change needs a fresh authenticator code and is recorded in the audit log.
              </p>
            </div>
            {settings.data.data.flags.map((f) => (
              <AiFlagSwitch key={f.key} flag={f} />
            ))}
          </section>
          <section className="card" aria-labelledby="ai-limits-title">
            <div style={{ padding: '16px 16px 0' }}>
              <h2 id="ai-limits-title" className="section-title">
                Limits
              </h2>
            </div>
            <LimitsForm limits={settings.data.data.limits} />
          </section>
        </>
      )}

      <div className="page-head">
        <h2 className="section-title">Usage</h2>
      </div>
      <RangeForm range={range} action="/ai" />
      {!usage.data ? (
        <p className="alert" role="alert">
          {errorOf(usage.error, usage.response).message}
        </p>
      ) : (
        <UsageView usage={usage.data.data} />
      )}
    </>
  );
}
