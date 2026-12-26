browser.runtime.onMessage.addListener((msg, sender) => {
  if (msg?.type === 'search' && typeof msg.text === 'string') {
    const query = msg.text.trim();
    if (query) return openSearchTab(query, sender.tab);
  } else if (msg?.type === 'open' && typeof msg.url === 'string') {
    const url = parseOpenUrl(msg.url);
    if (url) return openTab(url, sender.tab);
  }
});

async function openSearchTab(query, tab) {
  const settings = await browser.storage.local.get(DEFAULT_SETTINGS);
  return openTab(buildSearchUrl(settings, query), tab);
}

async function openTab(url, tab) {
  const opts = { url, active: true };
  if (tab) {
    opts.index = tab.index + 1;
    opts.windowId = tab.windowId;
    opts.openerTabId = tab.id;
  }
  await browser.tabs.create(opts);
}
