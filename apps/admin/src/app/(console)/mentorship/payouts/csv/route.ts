import { NextResponse, type NextRequest } from 'next/server';
import { can, currentAdmin } from '@/lib/admin';
import { dateParam } from '@/lib/mentorship';
import { getPayoutCsv } from '@/lib/mentorship-api';

/** Downloads the payout report as CSV. Needs mentor.manage and payment.view; the API enforces both too. */
export async function GET(request: NextRequest) {
  const me = await currentAdmin();
  if (!can(me.permissions, 'mentor.manage') || !can(me.permissions, 'payment.view')) {
    return new NextResponse('You do not have permission to download the payout report.', {
      status: 403,
    });
  }
  const sp = request.nextUrl.searchParams;
  const upstream = await getPayoutCsv({
    from: dateParam(sp.get('from') ?? undefined),
    to: dateParam(sp.get('to') ?? undefined),
  });
  if (!upstream.ok) {
    return new NextResponse('The payout report could not be downloaded.', {
      status: upstream.status === 401 || upstream.status === 403 ? upstream.status : 502,
    });
  }
  return new NextResponse(upstream.body, {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="mentor-payouts.csv"',
      'Cache-Control': 'no-store',
    },
  });
}
