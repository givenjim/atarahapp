import { ImageResponse } from 'next/og';
import { api } from '@/lib/api';
import { isProfileHandle } from '@/lib/reserved';

export const dynamic = 'force-dynamic';
export const alt = 'Atarah creative profile';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

/** Per-profile Open Graph card. Only fields the PUBLIC API returns (name, headline, discipline) are drawn. */
export default async function OpenGraphImage({ params }: { params: Promise<{ handle: string }> }) {
  const handle = (await params).handle.toLowerCase();
  const found = isProfileHandle(handle) ? await api.profile(handle).catch(() => null) : null;
  const p = found?.data;
  const name = p?.displayName ?? 'Atarah';
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('');

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: 72,
          background: 'linear-gradient(135deg, #1E1B4B 0%, #4338CA 100%)',
          color: '#FFFFFF',
        }}
      >
        <div style={{ display: 'flex', fontSize: 34, fontWeight: 800, letterSpacing: -0.5 }}>
          Atarah · Create · Connect · Grow
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 40 }}>
          <div
            style={{
              width: 180,
              height: 180,
              borderRadius: 90,
              background: '#FFFFFF',
              color: '#4338CA',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 72,
              fontWeight: 800,
            }}
          >
            {initials}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ fontSize: 68, fontWeight: 800, lineHeight: 1.05 }}>{name}</div>
            {p?.discipline ? (
              <div style={{ fontSize: 34, opacity: 0.9 }}>{p.discipline.name}</div>
            ) : null}
            {p?.headline ? (
              <div style={{ fontSize: 30, opacity: 0.85, maxWidth: 800 }}>{p.headline.slice(0, 110)}</div>
            ) : null}
          </div>
        </div>
        <div style={{ display: 'flex', fontSize: 30, opacity: 0.9 }}>atarah.app/{handle}</div>
      </div>
    ),
    size,
  );
}
