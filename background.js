browser.runtime.onMessage.addListener((msg, sender) => {
  if (msg?.type !== 'search' || typeof msg.text !== 'string') return;
  const query = msg.text.trim();
  if (!query) return;
  return openSearchTab(query, sender.tab);
});

async function openSearchTab(query, tab) {
  const settings = await browser.storage.local.get(DEFAULT_SETTINGS);
  const url = buildSearchUrl(settings, query);
  const opts = { url, active: true };
  if (tab) {
    opts.index = tab.index + 1;
    opts.windowId = tab.windowId;
    opts.openerTabId = tab.id;
  }
  await browser.tabs.create(opts);
}
