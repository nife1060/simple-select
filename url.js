// shortcut: common TLD allowlist for schemeless URLs, expand if obscure bare TLDs are needed
const COMMON_TLDS = new Set(
  'com org net edu gov mil int io co ai app dev me tv gg fm ly to cc xyz info biz site online tech store blog news page link live cloud pro wiki so uk de fr jp cn ca au nl es it br in ru kr se no fi dk ch at be pl cz pt ie nz sg hk tw mx ar za il tr ua eu us'
    .split(' ')
);

const DOMAIN_RE = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/i;

function parseOpenUrl(text) {
  if (typeof text !== 'string') return null;
  const s = text.trim();
  if (!s || s.length > 2048 || /\s/.test(s)) return null;

  let candidate = s;
  if (!/^https?:\/\//i.test(s)) {
    if (s.includes('://')) return null;
    const authority = s.split(/[/?#]/, 1)[0];
    if (!authority || authority.includes('@')) return null;
    const [host, port, extra] = authority.split(':');
    if (extra !== undefined || (port !== undefined && !/^\d{1,5}$/.test(port))) return null;

    if (host.toLowerCase() === 'localhost') {
      if (port === undefined) return null;
      candidate = `http://${s}`;
    } else {
      if (!DOMAIN_RE.test(host)) return null;
      const tld = host.slice(host.lastIndexOf('.') + 1);
      // Reject mixed-case TLDs (e.g. "home.It") from missing spaces after periods
      if (tld !== tld.toLowerCase() && tld !== tld.toUpperCase()) return null;
      if (!COMMON_TLDS.has(tld.toLowerCase())) return null;
      candidate = `https://${s}`;
    }
  }

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    return parsed.hostname ? parsed.href : null;
  } catch {
    return null;
  }
}

if (typeof module !== 'undefined') {
  module.exports = { parseOpenUrl };
}
