const engineSelect = document.getElementById('engine');
const customGroup = document.getElementById('custom-group');
const customInput = document.getElementById('custom-url');
const customHint = document.getElementById('custom-hint');
const editableCheckbox = document.getElementById('show-in-editable');
const statusEl = document.getElementById('status');

const DEFAULT_HINT = 'Use %s where the selected text goes.';
let statusTimer = null;
let inputTimer = null;

for (const [id, { name }] of Object.entries(SEARCH_ENGINES)) {
  const opt = document.createElement('option');
  opt.value = id;
  opt.textContent = name;
  engineSelect.append(opt);
}
const customOpt = document.createElement('option');
customOpt.value = 'custom';
customOpt.textContent = 'Custom…';
engineSelect.append(customOpt);

function showStatus(text) {
  statusEl.textContent = text;
  clearTimeout(statusTimer);
  if (text) {
    statusTimer = setTimeout(() => { statusEl.textContent = ''; }, 1500);
  }
}

function updateCustomVisibility() {
  const isCustom = engineSelect.value === 'custom';
  customGroup.hidden = !isCustom;
  if (!isCustom) {
    customHint.classList.remove('error');
    customHint.textContent = DEFAULT_HINT;
  }
}

async function saveEngine() {
  if (engineSelect.value === 'custom') {
    const url = customInput.value.trim();
    if (!isValidCustomUrl(url)) {
      customHint.classList.add('error');
      customHint.textContent = 'Enter an http:// or https:// URL containing %s.';
      showStatus('');
      return;
    }
    customHint.classList.remove('error');
    customHint.textContent = DEFAULT_HINT;
    await browser.storage.local.set({ engine: 'custom', customUrl: url });
    showStatus('Saved');
    return;
  }

  await browser.storage.local.set({ engine: engineSelect.value });
  showStatus('Saved');
}

async function init() {
  const settings = await browser.storage.local.get(DEFAULT_SETTINGS);
  engineSelect.value = settings.engine === 'custom' || SEARCH_ENGINES[settings.engine]
    ? settings.engine
    : DEFAULT_SETTINGS.engine;
  customInput.value = settings.customUrl || '';
  editableCheckbox.checked = Boolean(settings.showInEditable);
  updateCustomVisibility();
}

engineSelect.addEventListener('change', async () => {
  updateCustomVisibility();
  if (engineSelect.value === 'custom' && !customInput.value.trim()) {
    customInput.focus();
  }
  await saveEngine();
});

customInput.addEventListener('input', () => {
  if (engineSelect.value !== 'custom') return;
  clearTimeout(inputTimer);
  inputTimer = setTimeout(saveEngine, 250);
});

customInput.addEventListener('change', () => {
  if (engineSelect.value !== 'custom') return;
  clearTimeout(inputTimer);
  saveEngine();
});

editableCheckbox.addEventListener('change', async () => {
  await browser.storage.local.set({ showInEditable: editableCheckbox.checked });
  showStatus('Saved');
});

init();
