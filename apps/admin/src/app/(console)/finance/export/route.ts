import { NextResponse, type NextRequest } from 'next/server';
import { can, currentAdmin } from '@/lib/admin';
import { apiRange, EXPORT_INFO, isExportFile, parseFinanceRange } from '@/lib/finance';
import { getFinanceCsv } from '@/lib/finance-api';

/**
 * Downloads a finance CSV. Needs finance.export; the API enforces it too, and also wants a recent authenticator
 * check. When that check is stale the API answers 401 REAUTH_REQUIRED and this route answers 401 with the header
 * `X-Reauth-Required: 1`, so the Exports page can ask for the code and retry.
 */
export async function GET(request: NextRequest) {
  const me = await currentAdmin();
  if (!can(me.permissions, 'finance.export')) {
    return new NextResponse('You do not have permission to download finance exports.', {
      status: 403,
    });
  }
  const sp = request.nextUrl.searchParams;
  const file = sp.get('file');
  if (!isExportFile(file)) return new NextResponse('Unknown export.', { status: 400 });
  const range = parseFinanceRange({
    from: sp.get('from') ?? undefined,
    to: sp.get('to') ?? undefined,
  });
  if (range.problem) return new NextResponse(range.problem, { status: 400 });

  const upstream = await getFinanceCsv(file, apiRange(range));
  if (!upstream.ok) {
    const noStore = { 'Cache-Control': 'no-store' };
    if (upstream.status === 401) {
      const reauth = (await upstream.text()).includes('REAUTH_REQUIRED');
      return new NextResponse(
        reauth
          ? 'Confirm it is you with your authenticator code, then download again.'
          : 'Your session has ended. Sign in again.',
        { status: 401, headers: reauth ? { ...noStore, 'X-Reauth-Required': '1' } : noStore },
      );
    }
    const status = [403, 429].includes(upstream.status) ? upstream.status : 502;
    return new NextResponse('The export could not be downloaded.', { status, headers: noStore });
  }
  return new NextResponse(upstream.body, {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${EXPORT_INFO[file].filename}"`,
      'Cache-Control': 'no-store',
    },
  });
}
