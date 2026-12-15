const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { SEARCH_ENGINES, DEFAULT_SETTINGS, isValidCustomUrl, buildSearchUrl } = require('./engines.js');

test('builds URLs for presets in expected order and encodes special characters safely', () => {
  assert.deepEqual(Object.keys(SEARCH_ENGINES), [
    'duckduckgo', 'kagi', 'startpage', 'google', 'bing', 'wikipedia',
  ]);
  assert.equal(
    buildSearchUrl(DEFAULT_SETTINGS, 'hello world'),
    'https://duckduckgo.com/?q=hello%20world'
  );
  assert.equal(
    buildSearchUrl({ engine: 'google' }, 'a & b? = $& $$'),
    'https://www.google.com/search?q=a%20%26%20b%3F%20%3D%20%24%26%20%24%24'
  );
  for (const id of Object.keys(SEARCH_ENGINES)) {
    const url = buildSearchUrl({ engine: id }, 'firefox');
    assert.ok(url.startsWith('https://') && url.includes('firefox'), id);
  }
});

test('validates custom URLs and blocks unsafe schemes', () => {
  assert.equal(isValidCustomUrl('https://example.com/search?q=%s'), true);
  assert.equal(isValidCustomUrl('http://localhost:8080/?q=%s'), true);
  assert.equal(isValidCustomUrl('https://example.com/search'), false);
  assert.equal(isValidCustomUrl('javascript:alert(%s)'), false);
  assert.equal(isValidCustomUrl('file:///%s'), false);
  assert.equal(isValidCustomUrl('not a url %s'), false);
  assert.equal(isValidCustomUrl(''), false);
});

test('uses valid custom URL and falls back to DuckDuckGo when invalid', () => {
  assert.equal(
    buildSearchUrl({ engine: 'custom', customUrl: 'https://search.example/?q=%s' }, 'rust lang'),
    'https://search.example/?q=rust%20lang'
  );
  assert.equal(
    buildSearchUrl({ engine: 'custom', customUrl: 'javascript:alert(%s)' }, 'test'),
    'https://duckduckgo.com/?q=test'
  );
  assert.equal(
    buildSearchUrl({ engine: 'nonexistent' }, 'test'),
    'https://duckduckgo.com/?q=test'
  );
});

test('manifest.json is valid MV3 and all referenced files exist', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, 'manifest.json'), 'utf8'));
  assert.equal(manifest.manifest_version, 3);
  const refs = [
    ...Object.values(manifest.icons),
    manifest.action.default_icon,
    manifest.action.default_popup,
    manifest.options_ui.page,
    ...manifest.background.scripts,
    ...manifest.content_scripts.flatMap((cs) => cs.js),
  ];
  for (const file of refs) {
    assert.ok(fs.existsSync(path.join(__dirname, file)), `Missing referenced file: ${file}`);
  }
});
