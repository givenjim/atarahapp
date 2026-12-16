import { appleTeamId, IOS_BUNDLE_ID } from '@/lib/site';

export const dynamic = 'force-dynamic';

/** Paths that stay on the web even when the app is installed. */
const WEB_ONLY = ['/legal/*', '/account/*', '/sign-in', '/join', '/cookies', '/.well-known/*', '/api/*'];

/**
 * iOS Universal Links. Until the owner sets ATARAH_APPLE_TEAM_ID the app id carries a clearly marked
 * placeholder team (it matches no installed app) and `X-Atarah-Status` says so.
 */
export function GET(): Response {
  const team = appleTeamId();
  const appID = `${team ?? 'PENDINGTEAM'}.${IOS_BUNDLE_ID}`;
  const body = {
    applinks: {
      details: [
        {
          appIDs: [appID],
          components: [...WEB_ONLY.map((p) => ({ '/': p, exclude: true })), { '/': '/*' }],
        },
      ],
    },
  };
  return new Response(JSON.stringify(body, null, 2), {
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'public, max-age=3600',
      'X-Atarah-Status': team ? 'configured' : 'placeholder-no-team-id',
    },
  });
}
