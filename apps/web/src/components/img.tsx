/* eslint-disable @next/next/no-img-element -- signed Supabase Storage renditions (already sized by the API), so next/image adds nothing */
export function Img({ alt, ...props }: React.ImgHTMLAttributes<HTMLImageElement> & { alt: string }) {
  return <img loading="lazy" decoding="async" alt={alt} {...props} />;
}

/** Round avatar, or initials when the member has no photo. Decorative: the name is always next to it. */
export function Avatar({ url, name, large }: { url: string | null; name: string; large?: boolean }) {
  const cls = `avatar${large ? ' avatar-lg' : ''}`;
  if (url) return <Img className={cls} src={url} alt="" width={large ? 112 : 72} height={large ? 112 : 72} />;
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('');
  return (
    <span className={`${cls} avatar-fallback`} aria-hidden="true">
      {initials}
    </span>
  );
}
