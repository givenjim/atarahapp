import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { FinanceSummary, ReconcileReport } from '@/lib/finance-api';
import { SlaPanel } from '../verification/sla-panel';
import { ExportButtons } from './exports/export-buttons';
import { FailedTable, IntegrityBanner, SummaryView } from './finance-ui';
import { FinanceTabs } from './finance-tabs';
import { ReconcileForm, ReconcileReportView } from './reconciliation/reconcile-form';

vi.mock('next/navigation', () => ({ usePathname: () => '/finance/failed' }));
const actions = vi.hoisted(() => ({ reconcileAction: vi.fn() }));
vi.mock('@/app/finance-actions', () => actions);
const auth = vi.hoisted(() => ({ reauthAction: vi.fn() }));
vi.mock('@/app/actions', () => auth);

vi.setConfig({ testTimeout: 30_000 });

const integrity = {
  paymentsMinor: 100_000,
  refundsMinor: 0,
  ledgerGrossMinor: 100_000,
  feeNetMismatches: 0,
  reconciled: true,
};

const summary: FinanceSummary = {
  from: '2026-11-01T00:00:00+03:00',
  to: '2026-12-01T00:00:00+03:00',
  byPurpose: [
    {
      purpose: 'MEMBERSHIP',
      payments: 2,
      grossMinor: 200_000,
      refundedMinor: 50_000,
      platformFeeMinor: 15_000,
      netMinor: 135_000,
    },
  ],
  paymentsByStatus: { SUCCEEDED: 2, FAILED: 1 },
  failedQueue: 3,
  pendingRefunds: 1,
  integrity,
};

beforeEach(() => {
  vi.clearAllMocks();
  auth.reauthAction.mockResolvedValue({ ok: true });
});

describe('finance overview', () => {
  it('shows the tiles, the purpose table and a reconciling ledger', () => {
    render(<SummaryView s={summary} search="" />);
    expect(screen.getByText('Ledger reconciles')).toBeInTheDocument();
    expect(
      within(screen.getByRole('group', { name: 'Gross collected' })).getByText('KES 2,000'),
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole('group', { name: 'Refunded' })).getByText('KES 500'),
    ).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Failed payments waiting' })).toHaveTextContent('3');
    expect(screen.getByRole('cell', { name: 'Membership' })).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: 'Paid' })).toBeInTheDocument();
  });

  it('says plainly when the ledger does not reconcile', () => {
    render(
      <IntegrityBanner integrity={{ ...integrity, ledgerGrossMinor: 90_000, reconciled: false }} />,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Ledger does NOT reconcile');
  });
});

describe('failed payments queue', () => {
  const row = {
    id: 'p1',
    kind: 'STUCK' as const,
    status: 'PENDING',
    purpose: 'MENTORSHIP',
    amountMinor: 150_000,
    currency: 'KES',
    failureCode: null,
    failureReason: null,
    payerId: 'u1',
    payerName: 'Wanjiru Kamau',
    queryAttempts: 2,
    createdAt: '2026-11-20T08:00:00Z',
    expiresAt: null,
  };
  it('links each row to the payment page', () => {
    render(<FailedTable rows={[row]} filtered={false} />);
    expect(screen.getByRole('link', { name: 'Open payment' })).toHaveAttribute(
      'href',
      '/payments/p1',
    );
    expect(screen.getByText('KES 1,500')).toBeInTheDocument();
    expect(screen.getByText(/Checked 2 times/)).toBeInTheDocument();
  });
  it('has a clear empty state', () => {
    render(<FailedTable rows={[]} filtered={false} />);
    expect(screen.getByText(/No failed payments/)).toBeInTheDocument();
  });
});

describe('finance tabs', () => {
  it('shows only the tabs it is given and marks the current one', () => {
    render(
      <FinanceTabs
        tabs={[
          { href: '/finance', label: 'Overview', exact: true },
          { href: '/finance/failed', label: 'Failed payments' },
        ]}
      />,
    );
    expect(screen.queryByRole('link', { name: 'Exports' })).toBeNull();
    expect(screen.getByRole('link', { name: 'Failed payments' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(screen.getByRole('link', { name: 'Overview' })).not.toHaveAttribute('aria-current');
  });
});

describe('exports', () => {
  it('downloads after asking for the authenticator code when the API wants it', async () => {
    const user = userEvent.setup();
    const blob = new Blob(['a,b']);
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response('Confirm', { status: 401, headers: { 'X-Reauth-Required': '1' } }),
      )
      .mockResolvedValueOnce(new Response(blob, { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    URL.createObjectURL = vi.fn(() => 'blob:x');
    URL.revokeObjectURL = vi.fn();
    render(<ExportButtons range={{ from: '', to: '' }} />);
    await user.click(screen.getByRole('button', { name: /Ledger transactions/ }));
    await user.type(await screen.findByLabelText('Authenticator code'), '123456');
    await user.click(screen.getByRole('button', { name: /Confirm|Continue|Verify/ }));
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('downloaded'));
    expect(auth.reauthAction).toHaveBeenCalledWith({ code: '123456' });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock.mock.calls[0]![0]).toBe('/finance/export?file=ledger');
    vi.unstubAllGlobals();
  });
});

const report: ReconcileReport = {
  summary: {
    statementRows: 3,
    matched: 1,
    mismatched: 1,
    unmatched: 1,
    duplicates: 0,
    missingFromStatement: 1,
    statementTotalMinor: 300_000,
    matchedTotalMinor: 100_000,
  },
  lines: [
    {
      line: 2,
      reference: 'QWE1',
      statementAmountMinor: 100_000,
      statementDay: '2026-11-02',
      outcome: 'MATCHED',
      paymentId: 'p1',
      paymentAmountMinor: 100_000,
      paymentStatus: 'SUCCEEDED',
      issues: [],
    },
    {
      line: 3,
      reference: 'QWE2',
      statementAmountMinor: 120_000,
      statementDay: '2026-11-03',
      outcome: 'MISMATCHED',
      paymentId: 'p2',
      paymentAmountMinor: 100_000,
      paymentStatus: 'SUCCEEDED',
      issues: ['Amount differs by KES 200'],
    },
    {
      line: 4,
      reference: 'QWE3',
      statementAmountMinor: 80_000,
      statementDay: '2026-11-04',
      outcome: 'UNMATCHED',
      paymentId: null,
      paymentAmountMinor: null,
      paymentStatus: null,
      issues: [],
    },
  ],
  missing: [{ paymentId: 'p9', receiptNumber: 'RC9', amountMinor: 55_000, day: '2026-11-05' }],
  rejected: [{ line: 5, reason: 'Amount is not a number' }],
  changedAnything: false,
};

describe('reconciliation', () => {
  it('shows the summary, the problem tables and says nothing was changed', () => {
    render(<ReconcileReportView report={report} />);
    expect(screen.getByText('This report only compares. Nothing was changed.')).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Do not match' })).toHaveTextContent('1');
    expect(screen.getByText('Amount differs by KES 200')).toBeInTheDocument();
    expect(screen.getByText('QWE3')).toBeInTheDocument();
    expect(screen.queryByText('QWE1')).toBeNull();
    expect(screen.getByText('RC9')).toBeInTheDocument();
    expect(screen.getByText('Amount is not a number')).toBeInTheDocument();
  });

  it('will not send without a file', async () => {
    const user = userEvent.setup();
    render(<ReconcileForm />);
    await user.click(screen.getByRole('button', { name: 'Compare' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/Choose the provider statement/);
    expect(actions.reconcileAction).not.toHaveBeenCalled();
  });

  it('sends the file text and renders the report', async () => {
    const user = userEvent.setup();
    actions.reconcileAction.mockResolvedValue({ ok: true, report });
    render(<ReconcileForm />);
    const file = new File(['reference,amount,date\nQWE1,1000,2026-11-02'], 'statement.csv', {
      type: 'text/csv',
    });
    await user.upload(screen.getByLabelText(/Provider statement/), file);
    await user.click(screen.getByRole('button', { name: 'Compare' }));
    await waitFor(() => expect(actions.reconcileAction).toHaveBeenCalled());
    expect(actions.reconcileAction.mock.calls[0]![0].toleranceDays).toBe('1');
    expect(await screen.findByText('QWE2')).toBeInTheDocument();
  });
});

describe('verification SLA panel', () => {
  const sla = {
    slaWorkingDays: 3,
    byType: [
      {
        subjectType: 'MENTOR',
        open: 4,
        overdue: 1,
        ageUnder24h: 1,
        age1to3d: 2,
        ageOver3d: 1,
        approved30d: 6,
        rejected30d: 2,
        decided7d: 3,
        medianHoursToDecision30d: 30,
      },
      {
        subjectType: 'OPPORTUNITY_PROVIDER',
        open: 0,
        overdue: 0,
        ageUnder24h: 0,
        age1to3d: 0,
        ageOver3d: 0,
        approved30d: 0,
        rejected30d: 0,
        decided7d: 0,
        medianHoursToDecision30d: null,
      },
    ],
    totalOpen: 4,
    totalOverdue: 1,
    totalDecided30d: 8,
  };
  it('shows a row per type with plain labels, the median and a totals line', () => {
    render(<SlaPanel sla={sla} />);
    expect(screen.getByRole('cell', { name: 'Mentor' })).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: 'Opportunity provider' })).toBeInTheDocument();
    expect(screen.getByText('1 d 6 h')).toBeInTheDocument();
    expect(screen.getByText(/4 open, 1 overdue, 8 decided in 30 days/)).toBeInTheDocument();
  });
});
