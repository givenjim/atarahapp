import Link from 'next/link';
import { ConsentReopen } from './consent-banner';

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="wrap">
        <div>
          <strong>Atarah</strong>
          <p>Create · Connect · Grow</p>
        </div>
        <nav aria-label="Explore">
          <ul>
            <li>
              <Link href="/opportunities">Opportunities</Link>
            </li>
            <li>
              <Link href="/articles">Articles</Link>
            </li>
            <li>
              <Link href="/join">Join Atarah</Link>
            </li>
            <li>
              <Link href="/sign-in">Member sign in</Link>
            </li>
          </ul>
        </nav>
        <nav aria-label="Legal">
          <ul>
            <li>
              <Link href="/legal/terms">Terms of service</Link>
            </li>
            <li>
              <Link href="/legal/privacy">Privacy notice</Link>
            </li>
            <li>
              <Link href="/legal/cookies">Cookie notice</Link>
            </li>
            <li>
              <ConsentReopen />
            </li>
          </ul>
        </nav>
        <p className="footer-note">© {new Date().getFullYear()} Luxaion Creatives · Atarah</p>
      </div>
    </footer>
  );
}
