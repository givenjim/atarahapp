import type { Schemas } from '@atarah/api-contracts';
import { unsaveAction } from '@/app/actions';
import { Img } from '@/components/img';
import { formatDate, humanise } from '@/lib/format';
import { memberApi, must } from '@/lib/member/data';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Saved items' };

export default async function SavedPage() {
  const { data: items } = await must<Schemas['SavedItemDto'][]>(
    memberApi().GET('/api/v1/me/saved'),
    '/account/saved',
  );
  return (
    <>
      <h1 style={{ marginTop: 24 }}>Saved items</h1>
      <p className="meta">Everything you saved in the app or on the web. Open an item in the app to act on it.</p>
      {items.length ? (
        <ul className="grid">
          {items.map((s) => (
            <li className="card" key={`${s.type}-${s.targetId}`}>
              {s.imageUrl ? <Img className="hero-img" src={s.imageUrl} alt="" width={480} height={270} /> : null}
              <span className="chip" style={{ alignSelf: 'flex-start' }}>
                {humanise(s.type)}
              </span>
              <h3>{s.title}</h3>
              {s.subtitle ? <p className="meta">{s.subtitle}</p> : null}
              <p className="meta">Saved {formatDate(s.savedAt)}</p>
              <form action={unsaveAction}>
                <input type="hidden" name="type" value={s.type} />
                <input type="hidden" name="id" value={s.targetId} />
                <button className="btn btn-secondary btn-small" type="submit" style={{ position: 'relative' }}>
                  Remove<span className="sr-only"> {s.title} from saved</span>
                </button>
              </form>
            </li>
          ))}
        </ul>
      ) : (
        <p className="empty">You have not saved anything yet.</p>
      )}
    </>
  );
}
