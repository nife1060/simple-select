(() => {
  if (!(document.documentElement instanceof HTMLElement)) return;

  const NON_TEXT_INPUTS = new Set([
    'button', 'checkbox', 'color', 'file', 'hidden',
    'image', 'radio', 'range', 'reset', 'submit',
  ]);

  let showInEditable = false;
  let editablePrefPromise = null;
  let host = null;
  let popup = null;
  let openBtn = null;
  let selectedText = '';
  let selectedUrl = '';
  let showTimer = null;
  let dismissBound = false;

  const POPUP_CSS = `
    .popup {
      position: fixed;
      top: 0;
      left: 0;
      display: grid;
      grid-auto-flow: column;
      grid-auto-columns: 1fr;
      align-items: center;
      overflow: hidden;
      background: #2b2b2b;
      color: #f0f0f0;
      border: 1px solid rgba(255, 255, 255, 0.13);
      border-radius: 6px;
      box-shadow: 0 4px 14px rgba(0, 0, 0, 0.34);
      font: 500 13px/1 system-ui, -apple-system, sans-serif;
      user-select: none;
      pointer-events: auto;
      opacity: 0;
      transform: translateY(3px);
      transition: opacity 90ms ease-out, transform 90ms ease-out;
    }
    .popup[data-open="true"] {
      opacity: 1;
      transform: translateY(0);
    }
    .popup[hidden] {
      display: none;
    }
    button {
      all: unset;
      box-sizing: border-box;
      padding: 8px 13px;
      text-align: center;
      color: #f0f0f0;
      cursor: pointer;
      white-space: nowrap;
      transition: background-color 80ms ease;
    }
    button[hidden] {
      display: none;
    }
    button:not([hidden]) ~ button:not([hidden]) {
      border-left: 1px solid rgba(255, 255, 255, 0.14);
    }
    button:hover {
      background: #3e3e3e;
    }
    button:active {
      background: #4a4a4a;
    }
    button:focus-visible {
      outline: 2px solid #8ab4f8;
      outline-offset: -2px;
    }
    @media (prefers-reduced-motion: reduce) {
      .popup, button { transition: none; }
    }
  `;

  function canShowInEditable() {
    if (editablePrefPromise) return editablePrefPromise;
    editablePrefPromise = (async () => {
      try {
        browser.storage.onChanged.addListener((changes, area) => {
          if (area === 'local' && changes.showInEditable) {
            showInEditable = Boolean(changes.showInEditable.newValue);
            editablePrefPromise = Promise.resolve(showInEditable);
          }
        });
        const data = await browser.storage.local.get({ showInEditable: false });
        showInEditable = Boolean(data.showInEditable);
      } catch {
        // Storage unavailable in restricted contexts; keep false
      }
      return showInEditable;
    })();
    return editablePrefPromise;
  }

  function ensurePopup() {
    if (popup) return popup;

    host = document.createElement('div');
    host.style.cssText =
      'all:initial!important;position:fixed!important;top:0!important;left:0!important;' +
      'width:0!important;height:0!important;z-index:2147483647!important;pointer-events:none!important;';

    const shadow = host.attachShadow({ mode: 'closed' });
    const style = document.createElement('style');
    style.textContent = POPUP_CSS;

    popup = document.createElement('div');
    popup.className = 'popup';
    popup.setAttribute('role', 'toolbar');
    popup.setAttribute('aria-label', 'Text selection actions');
    popup.hidden = true;

    const searchBtn = document.createElement('button');
    searchBtn.type = 'button';
    searchBtn.textContent = 'Search';

    const copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.textContent = 'Copy';

    openBtn = document.createElement('button');
    openBtn.type = 'button';
    openBtn.textContent = 'Open';
    openBtn.hidden = true;

    // Keep the page's text selection intact when clicking a button
    popup.addEventListener('mousedown', (e) => e.preventDefault());

    searchBtn.addEventListener('click', async () => {
      const text = selectedText;
      hide();
      if (!text) return;
      try {
        await browser.runtime.sendMessage({ type: 'search', text });
      } catch {
        // Ignore if extension context was invalidated on reload
      }
    });

    copyBtn.addEventListener('click', async () => {
      const text = selectedText;
      hide();
      if (!text) return;
      await copyText(text);
    });

    openBtn.addEventListener('click', async () => {
      const url = selectedUrl;
      hide();
      if (!url) return;
      try {
        await browser.runtime.sendMessage({ type: 'open', url });
      } catch {
        // Ignore if extension context was invalidated on reload
      }
    });

    popup.append(searchBtn, copyBtn, openBtn);
    shadow.append(style, popup);
    document.documentElement.append(host);
    return popup;
  }

  async function copyText(text) {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        return;
      }
    } catch {
      // Fall through to execCommand on pages that block Clipboard API
    }
    try {
      document.execCommand('copy');
    } catch {
      // Nothing else to do without extra permissions
    }
  }

  function isTextInput(el) {
    if (!(el instanceof Element)) return false;
    if (el.tagName === 'TEXTAREA') return true;
    return el.tagName === 'INPUT' && !NON_TEXT_INPUTS.has((el.type || 'text').toLowerCase());
  }

  function isEditable(node) {
    const el = node instanceof Element ? node : node?.parentElement;
    return Boolean(el && (isTextInput(el) || el.isContentEditable));
  }

  function hasPotentialSelection(e) {
    const sel = window.getSelection();
    if (sel && !sel.isCollapsed) return true;
    const el = isTextInput(e.target)
      ? e.target
      : isTextInput(document.activeElement)
        ? document.activeElement
        : null;
    return Boolean(el && el.selectionStart !== el.selectionEnd);
  }

  async function getSelectionInfo(mouseEvent) {
    const target = mouseEvent.target;
    const active = document.activeElement;
    const sel = window.getSelection();
    const inputEl = isTextInput(target)
      ? target
      : isTextInput(active) && (!sel || sel.isCollapsed)
        ? active
        : null;

    if (inputEl) {
      if ((inputEl.type || '').toLowerCase() === 'password') return null;
      const start = inputEl.selectionStart;
      const end = inputEl.selectionEnd;
      if (start == null || end == null || start === end) return null;
      const text = inputEl.value.slice(start, end).trim();
      if (!text || !(await canShowInEditable())) return null;
      return {
        text,
        rect: {
          left: mouseEvent.clientX,
          right: mouseEvent.clientX,
          top: mouseEvent.clientY - 10,
          bottom: mouseEvent.clientY + 10,
        },
      };
    }

    if (!sel || sel.isCollapsed || sel.rangeCount === 0) return null;
    const text = sel.toString().trim();
    if (!text) return null;

    if (
      (isEditable(sel.anchorNode) || isEditable(sel.focusNode) || isEditable(target)) &&
      !(await canShowInEditable())
    ) {
      return null;
    }

    let rect = sel.getRangeAt(0).getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) {
      rect = {
        left: mouseEvent.clientX,
        right: mouseEvent.clientX,
        top: mouseEvent.clientY - 10,
        bottom: mouseEvent.clientY + 10,
      };
    }
    return { text, rect };
  }

  function onMouseDown(e) {
    if (host && e.composedPath().includes(host)) return;
    hide();
  }

  function onKeyDown(e) {
    if (e.key === 'Escape') hide();
  }

  function setDismissListeners(active) {
    if (active === dismissBound) return;
    dismissBound = active;
    if (active) {
      document.addEventListener('mousedown', onMouseDown, { passive: true });
      document.addEventListener('keydown', onKeyDown, { passive: true });
      window.addEventListener('scroll', hide, { passive: true, capture: true });
      window.addEventListener('resize', hide, { passive: true });
    } else {
      document.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('scroll', hide, true);
      window.removeEventListener('resize', hide);
    }
  }

  function show(info, mouseEvent) {
    const el = ensurePopup();
    selectedText = info.text;
    selectedUrl = parseOpenUrl(info.text) || '';
    openBtn.hidden = !selectedUrl;

    el.dataset.open = 'false';
    el.hidden = false;

    const popupW = el.offsetWidth;
    const popupH = el.offsetHeight;

    const gap = 8;
    const margin = 8;
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    let rect = info.rect;
    // If selection spans past both viewport edges, anchor near cursor release point
    if (rect.top < margin + popupH + gap && rect.bottom + gap + popupH > vh - margin) {
      rect = {
        left: mouseEvent.clientX,
        right: mouseEvent.clientX,
        top: mouseEvent.clientY - 10,
        bottom: mouseEvent.clientY + 10,
      };
    }

    let y = rect.top - popupH - gap;
    if (y < margin) {
      y = Math.min(rect.bottom + gap, vh - popupH - margin);
    }
    y = Math.max(margin, y);

    const anchorX = (rect.left + rect.right) / 2;
    const x = Math.max(margin, Math.min(anchorX - popupW / 2, vw - popupW - margin));

    el.style.left = `${Math.round(x)}px`;
    el.style.top = `${Math.round(y)}px`;

    setDismissListeners(true);
    requestAnimationFrame(() => {
      if (!el.hidden) el.dataset.open = 'true';
    });
  }

  function hide() {
    clearTimeout(showTimer);
    selectedText = '';
    selectedUrl = '';
    setDismissListeners(false);
    if (!popup || popup.hidden) return;
    popup.dataset.open = 'false';
    popup.hidden = true;
  }

  document.addEventListener('mouseup', (e) => {
    if (e.button !== 0) return;
    if (host && e.composedPath().includes(host)) return;
    if (!dismissBound && !hasPotentialSelection(e)) return;

    clearTimeout(showTimer);
    // Defer one tick so the browser finalizes click-to-deselect and double-click ranges
    showTimer = setTimeout(async () => {
      const info = await getSelectionInfo(e);
      if (info) show(info, e);
      else hide();
    }, 0);
  }, { passive: true });
})();
