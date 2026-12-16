import { isIP } from 'node:net';

/** `::ffff:1.2.3.4` is the IPv4 address 1.2.3.4 as seen on a dual-stack socket. */
export function normaliseIp(ip: string): string {
  const v = ip.trim().toLowerCase();
  return v.startsWith('::ffff:') && isIP(v.slice(7)) === 4 ? v.slice(7) : v;
}

function ipv4ToInt(ip: string): number {
  return ip.split('.').reduce((acc, part) => acc * 256 + Number(part), 0);
}

/** Splits the platform setting (comma, space or newline separated) into entries, dropping blanks. */
export function parseAllowlist(raw: string): string[] {
  return raw
    .split(/[\s,;]+/)
    .map((e) => e.trim())
    .filter(Boolean);
}

/** A well-formed entry is an IPv4 or IPv6 address, or an IPv4 CIDR range such as 197.232.0.0/16. */
export function isValidAllowlistEntry(entry: string): boolean {
  const [addr, bits, extra] = entry.split('/');
  if (extra !== undefined || !addr) return false;
  if (bits === undefined) return isIP(normaliseIp(addr)) !== 0;
  if (isIP(addr) !== 4) return false;
  return /^\d{1,2}$/.test(bits) && Number(bits) <= 32;
}

/**
 * Whether `ip` may use the admin console. An empty list means "no restriction" (the default); a non-empty list is
 * strict: an unknown or missing address is refused. IPv4 supports exact match and CIDR; IPv6 is exact match only.
 */
export function ipAllowed(ip: string | undefined, rawList: string): boolean {
  const entries = parseAllowlist(rawList).filter(isValidAllowlistEntry);
  if (parseAllowlist(rawList).length === 0) return true;
  if (entries.length === 0) return false; // a list of only malformed entries must not open the door
  if (!ip) return false;
  const addr = normaliseIp(ip);
  return entries.some((entry) => {
    const [base, bits] = entry.split('/');
    if (bits === undefined) return normaliseIp(base!) === addr;
    if (isIP(addr) !== 4) return false;
    const mask = bits === '0' ? 0 : (~0 << (32 - Number(bits))) >>> 0;
    return ((ipv4ToInt(addr) & mask) >>> 0) === ((ipv4ToInt(base!) & mask) >>> 0);
  });
}
