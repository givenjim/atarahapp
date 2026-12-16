'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import {
  analyticsAllowed,
  consentCookie,
  parseConsent,
  type Consent,
} from '@/lib/consent';

/**
 * Cookie notice. Nothing but the choice itself is stored until the visitor accepts analytics; the analytics
 * script (if the deployment configures one) is added to the page only then, and only after that choice.
 */
export function ConsentBanner({ analyticsSrc }: { analyticsSrc?: string }) {
  // `undefined` until the browser has been read, so the server markup and first paint never flash the banner.
  const [consent, setConsent] = useState<Consent | null | undefined>(undefined);

  useEffect(() => {
    const read = () => setConsent(parseConsent(document.cookie));
    read();
    const reopen = () => setConsent(null);
    window.addEventListener('atarah:consent-reopen', reopen);
    return () => window.removeEventListener('atarah:consent-reopen', reopen);
  }, []);

  useEffect(() => {
    if (!analyticsSrc || !analyticsAllowed(consent ?? null)) return;
    const el = document.createElement('script');
    el.src = analyticsSrc;
    el.async = true;
    el.dataset.atarahAnalytics = 'true';
    document.head.appendChild(el);
    return () => el.remove();
  }, [consent, analyticsSrc]);

  function choose(c: Consent) {
    document.cookie = consentCookie(c);
    setConsent(c);
  }

  if (consent !== null) return null;
  return (
    <section className="consent" aria-label="Cookie notice">
      <p>
        We use essential cookies to run Atarah. With your consent we also use analytics to see which
        pages help people. Read the <Link href="/legal/cookies">cookie notice</Link>.
      </p>
      <div className="consent-actions">
        <button type="button" className="btn btn-primary" onClick={() => choose('analytics')}>
          Accept analytics
        </button>
        <button type="button" className="btn btn-secondary" onClick={() => choose('essential')}>
          Essential only
        </button>
      </div>
    </section>
  );
}

/** A footer button that lets visitors change their mind. */
export function ConsentReopen() {
  return (
    <button
      type="button"
      className="link-button"
      onClick={() => window.dispatchEvent(new Event('atarah:consent-reopen'))}
    >
      Cookie settings
    </button>
  );
}
