import Link from 'next/link';
import { type StoreLinks } from '@/lib/site';

/** Store buttons when the apps are published (flag + URL); otherwise the web sign-up, never a dead button. */
export function JoinCta({ links }: { links: StoreLinks }) {
  return (
    <div className="cta-row">
      {links.enabled && links.playStore ? (
        <a className="btn btn-primary" href={links.playStore} rel="noopener">
          Join on Google Play
        </a>
      ) : null}
      {links.enabled && links.appStore ? (
        <a className="btn btn-primary" href={links.appStore} rel="noopener">
          Join on the App Store
        </a>
      ) : null}
      {links.enabled ? (
        <Link className="btn btn-secondary" href="/join">
          Or join on the web
        </Link>
      ) : (
        <>
          <Link className="btn btn-primary" href="/join">
            Join Atarah
          </Link>
          <span className="notice" role="status">
            The Atarah app is launching soon
          </span>
        </>
      )}
    </div>
  );
}
