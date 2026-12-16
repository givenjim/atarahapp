import { ANDROID_PACKAGE, androidFingerprints } from '@/lib/site';

export const dynamic = 'force-dynamic';

/**
 * Android App Links (Digital Asset Links). Until the owner sets ATARAH_ANDROID_SHA256_FINGERPRINTS the list is
 * empty, which is valid JSON but verifies nothing, and the response says so in `X-Atarah-Status`.
 */
export function GET(): Response {
  const fingerprints = androidFingerprints();
  const body = [
    {
      relation: ['delegate_permission/common.handle_all_urls'],
      target: {
        namespace: 'android_app',
        package_name: ANDROID_PACKAGE,
        sha256_cert_fingerprints: fingerprints,
      },
    },
  ];
  return new Response(JSON.stringify(body, null, 2), {
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'public, max-age=3600',
      'X-Atarah-Status': fingerprints.length ? 'configured' : 'placeholder-no-fingerprint',
    },
  });
}
