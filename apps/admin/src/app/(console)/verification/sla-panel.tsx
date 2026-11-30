import { DataTable } from '@/components/ui/data-table';
import { medianLabel, slaTotals, type SlaRow } from '@/lib/finance';
import { SUBJECT_LABELS, type SubjectType } from '@/lib/verification';

export interface SlaReport {
  slaWorkingDays: number;
  byType: SlaRow[];
  totalOpen: number;
  totalOverdue: number;
  totalDecided30d: number;
}

/** Service level and throughput by verification type, from /admin/verification/sla. */
export function SlaPanel({ sla }: { sla: SlaReport }) {
  const totals = slaTotals(sla.byType);
  return (
    <section className="card" aria-label="SLA and throughput" style={{ marginBottom: 16 }}>
      <div style={{ padding: '16px 16px 0' }}>
        <h2 style={{ margin: 0 }}>SLA and throughput</h2>
        <p className="muted">
          Service level: {sla.slaWorkingDays} working days. Open cases by age, and decisions made
          recently. The median is hours from submission to decision over the last 30 days.
        </p>
      </div>
      <DataTable
        caption="SLA and throughput by type"
        rows={sla.byType}
        rowKey={(r) => r.subjectType}
        empty="No verification activity yet."
        columns={[
          {
            key: 'type',
            header: 'Type',
            render: (r) => SUBJECT_LABELS[r.subjectType as SubjectType] ?? r.subjectType,
          },
          { key: 'open', header: 'Open', render: (r) => r.open },
          {
            key: 'overdue',
            header: 'Overdue',
            render: (r) =>
              r.overdue > 0 ? <span className="pill danger">{r.overdue}</span> : r.overdue,
          },
          { key: 'u24', header: 'Under 24 h', render: (r) => r.ageUnder24h },
          { key: 'd13', header: '1 to 3 days', render: (r) => r.age1to3d },
          { key: 'o3', header: 'Over 3 days', render: (r) => r.ageOver3d },
          { key: 'ap', header: 'Approved (30 days)', render: (r) => r.approved30d },
          { key: 'rj', header: 'Rejected (30 days)', render: (r) => r.rejected30d },
          { key: 'd7', header: 'Decided (7 days)', render: (r) => r.decided7d },
          {
            key: 'med',
            header: 'Median to decision',
            render: (r) => medianLabel(r.medianHoursToDecision30d),
          },
        ]}
      />
      <p style={{ margin: '0 16px 16px' }}>
        <strong>Totals:</strong> {sla.totalOpen} open, {sla.totalOverdue} overdue,{' '}
        {sla.totalDecided30d} decided in 30 days. Open by age: {totals.ageUnder24h} under 24 h,{' '}
        {totals.age1to3d} at 1 to 3 days, {totals.ageOver3d} over 3 days. Decided in 7 days:{' '}
        {totals.decided7d}.
      </p>
    </section>
  );
}
