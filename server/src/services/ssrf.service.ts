/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { URL } from 'url';
import dns from 'dns';
import { promisify } from 'util';

const resolveAsync = promisify(dns.resolve4);

// Blocked IP ranges (private, loopback, link-local, cloud metadata)
function isIpBlocked(ip: string): boolean {
  if (!ip) return true;

  // IPv4 checks
  if (
    ip.startsWith('127.') || // Loopback
    ip.startsWith('10.') || // Private Class A
    ip.startsWith('192.168.') || // Private Class C
    ip.startsWith('169.254.') || // Link-local / Cloud metadata (AWS/GCP/Azure)
    ip === '0.0.0.0' ||
    ip === '255.255.255.255'
  ) {
    return true;
  }

  // Private Class B (172.16.0.0 - 172.31.255.255)
  if (ip.startsWith('172.')) {
    const parts = ip.split('.');
    const secondOctet = parseInt(parts[1], 10);
    if (secondOctet >= 16 && secondOctet <= 31) {
      return true;
    }
  }

  // IPv6 loopback / local
  if (ip === '::1' || ip === '::' || ip.startsWith('fe80:') || ip.startsWith('fc00:')) {
    return true;
  }

  return false;
}

export async function validateProviderUrl(urlString: string): Promise<{ valid: boolean; error?: string }> {
  try {
    if (!urlString || typeof urlString !== 'string') {
      return { valid: false, error: 'URL is required.' };
    }

    let parsed: URL;
    try {
      parsed = new URL(urlString);
    } catch {
      return { valid: false, error: 'Invalid URL format.' };
    }

    const protocol = parsed.protocol.toLowerCase();
    const isDev = process.env.NODE_ENV !== 'production';

    if (protocol !== 'https:' && !(isDev && protocol === 'http:')) {
      return { valid: false, error: 'Provider URL must use HTTPS (HTTP is only permitted in development).' };
    }

    const hostname = parsed.hostname.toLowerCase();

    // Block obvious local/metadata hostnames directly
    if (
      hostname === 'localhost' ||
      hostname === '127.0.0.1' ||
      hostname === '::1' ||
      hostname === 'metadata.google.internal' ||
      hostname === '169.254.169.254' ||
      hostname.endsWith('.internal') ||
      hostname.endsWith('.local')
    ) {
      if (!isDev || (hostname !== 'localhost' && hostname !== '127.0.0.1')) {
        return { valid: false, error: 'Access to internal or local network addresses is prohibited.' };
      }
    }

    // Resolve DNS to check IP address against SSRF ranges
    try {
      const addresses = await resolveAsync(hostname);
      for (const addr of addresses) {
        if (isIpBlocked(addr)) {
          return { valid: false, error: 'Resolved IP address points to a private or restricted network.' };
        }
      }
    } catch {
      // If DNS resolution fails or hostname is an IP literal
      if (isIpBlocked(hostname)) {
        return { valid: false, error: 'IP address points to a private or restricted network.' };
      }
    }

    return { valid: true };
  } catch (err: any) {
    return { valid: false, error: err?.message || 'URL validation failed.' };
  }
}
