import { isIP } from 'node:net';

const INVALID = 'INKSPIRE_PUBLIC_ORIGIN tidak valid.';
const ORIGIN = /^https:\/\/([a-z0-9.-]+):([1-9]\d{3,4})\/?$/u;
const DNS_LABEL = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/u;

function isPrivateIPv4(address: string): boolean {
  const octets = address.split('.').map(Number);
  return octets[0] === 10
    || (octets[0] === 172 && octets[1]! >= 16 && octets[1]! <= 31)
    || (octets[0] === 192 && octets[1] === 168);
}

function isLocalHostname(host: string): boolean {
  if (host.length > 253 || !host.endsWith('.local')) return false;
  const labels = host.split('.');
  if (labels.length < 2 || labels[labels.length - 1] !== 'local') return false;
  return labels.every(label => label.length > 0 && label.length <= 63 && DNS_LABEL.test(label));
}

/**
 * Parse the optional LAN public origin into one canonical origin string.
 * Only HTTPS with a canonical private RFC 1918 IPv4 literal or lowercase
 * DNS-label `.local` hostname, and an explicit port, is accepted. Every other
 * shape is rejected with a fixed message so no operator input is echoed back.
 */
export function readPublicOrigin(raw: string | undefined): string | null {
  if (raw === undefined || raw === '') return null;
  if (raw.trim() !== raw) throw new Error(INVALID);
  const match = ORIGIN.exec(raw);
  if (!match) throw new Error(INVALID);
  const host = match[1]!;
  const port = Number(match[2]);
  if (port < 1024 || port > 65535) throw new Error(INVALID);
  if (isIP(host) === 4) {
    if (!isPrivateIPv4(host)) throw new Error(INVALID);
  } else if (!isLocalHostname(host)) {
    throw new Error(INVALID);
  }
  return new URL(raw).origin;
}
