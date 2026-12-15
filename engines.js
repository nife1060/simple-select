const SEARCH_ENGINES = {
  google: { name: 'Google', url: 'https://www.google.com/search?q=%s' },
  duckduckgo: { name: 'DuckDuckGo', url: 'https://duckduckgo.com/?q=%s' },
  bing: { name: 'Bing', url: 'https://www.bing.com/search?q=%s' },
  startpage: { name: 'Startpage', url: 'https://www.startpage.com/do/search?q=%s' },
  kagi: { name: 'Kagi', url: 'https://kagi.com/search?q=%s' },
  wikipedia: { name: 'Wikipedia', url: 'https://en.wikipedia.org/w/index.php?search=%s' },
};

const DEFAULT_SETTINGS = {
  engine: 'google',
  customUrl: '',
  showInEditable: false,
};

function isValidCustomUrl(url) {
  if (typeof url !== 'string' || !url.includes('%s')) return false;
  try {
    const parsed = new URL(url.split('%s').join('test'));
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function buildSearchUrl(settings, query) {
  const { engine, customUrl } = { ...DEFAULT_SETTINGS, ...settings };
  const template =
    engine === 'custom' && isValidCustomUrl(customUrl)
      ? customUrl
      : (SEARCH_ENGINES[engine] || SEARCH_ENGINES.google).url;
  // split/join avoids special $-pattern interpretation in String.prototype.replace
  return template.split('%s').join(encodeURIComponent(query));
}

if (typeof module !== 'undefined') {
  module.exports = { SEARCH_ENGINES, DEFAULT_SETTINGS, isValidCustomUrl, buildSearchUrl };
}
