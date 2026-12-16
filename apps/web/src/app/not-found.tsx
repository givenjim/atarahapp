import Link from 'next/link';

export const metadata = { title: 'Page not found', robots: { index: false } };

export default function NotFound() {
  return (
    <div className="wrap narrow" style={{ paddingTop: 64 }}>
      <h1>We could not find that page</h1>
      <p className="lede">
        The link may be wrong, or the profile, opportunity or article is no longer available.
      </p>
      <div className="cta-row">
        <Link className="btn btn-primary" href="/">
          Go to the home page
        </Link>
        <Link className="btn btn-secondary" href="/opportunities">
          Browse opportunities
        </Link>
      </div>
    </div>
  );
}
