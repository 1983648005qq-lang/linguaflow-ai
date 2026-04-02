const modeEl = document.getElementById('mode');
const targetLanguageEl = document.getElementById('targetLanguage');
const toneEl = document.getElementById('tone');
const presetEl = document.getElementById('preset');
const autoDetectEl = document.getElementById('autoDetect');
const inputTextEl = document.getElementById('inputText');
const outputTextEl = document.getElementById('outputText');
const submitButtonEl = document.getElementById('submitButton');
const clearInputButtonEl = document.getElementById('clearInputButton');
const copyOutputButtonEl = document.getElementById('copyOutputButton');
const saveHistoryButtonEl = document.getElementById('saveHistoryButton');
const clearHistoryButtonEl = document.getElementById('clearHistoryButton');
const swapDemoButtonEl = document.getElementById('swapDemoButton');
const statusEl = document.getElementById('status');
const charCountEl = document.getElementById('charCount');
const historyListEl = document.getElementById('historyList');

const HISTORY_KEY = 'linguaflow_history_v1';

function setBusy(isBusy, message) {
  submitButtonEl.disabled = isBusy;
  submitButtonEl.textContent = isBusy ? 'Working...' : 'Generate';
  statusEl.textContent = message;
}

function updateCharCount() {
  charCountEl.textContent = `${inputTextEl.value.length} characters`;
}

function getPayload() {
  return {
    text: inputTextEl.value.trim(),
    mode: modeEl.value,
    targetLanguage: targetLanguageEl.value,
    tone: toneEl.value,
    preset: presetEl.value,
    autoDetect: autoDetectEl.checked,
  };
}

async function processText() {
  const payload = getPayload();

  if (!payload.text) {
    statusEl.textContent = 'Please enter some text first.';
    inputTextEl.focus();
    return;
  }

  try {
    setBusy(true, 'Sending request to your backend...');
    outputTextEl.value = '';

    const response = await fetch('/api/process', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Request failed.');

    outputTextEl.value = data.result;
    statusEl.textContent = `Done with ${data.model}.`;
  } catch (error) {
    statusEl.textContent = `Error: ${error.message}`;
  } finally {
    setBusy(false, statusEl.textContent);
  }
}

async function copyOutput() {
  if (!outputTextEl.value.trim()) {
    statusEl.textContent = 'There is no output to copy yet.';
    return;
  }

  try {
    await navigator.clipboard.writeText(outputTextEl.value);
    statusEl.textContent = 'Copied to clipboard.';
  } catch {
    statusEl.textContent = 'Copy failed. Please copy manually.';
  }
}

function clearInput() {
  inputTextEl.value = '';
  outputTextEl.value = '';
  updateCharCount();
  statusEl.textContent = 'Cleared.';
}

function loadHistory() {
  try {
    return JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
  } catch {
    return [];
  }
}

function saveHistory(items) {
  localStorage.setItem(HISTORY_KEY, JSON.stringify(items.slice(0, 8)));
}

function renderHistory() {
  const items = loadHistory();
  historyListEl.innerHTML = '';

  if (!items.length) {
    historyListEl.innerHTML = '<p class="empty-history">No saved history yet.</p>';
    return;
  }

  items.forEach((item, index) => {
    const wrapper = document.createElement('button');
    wrapper.className = 'history-item';
    wrapper.type = 'button';
    wrapper.innerHTML = `
      <div class="history-top">
        <strong>${item.mode} · ${item.targetLanguage}</strong>
        <span>${new Date(item.savedAt).toLocaleString()}</span>
      </div>
      <p>${item.inputPreview}</p>
    `;
    wrapper.addEventListener('click', () => {
      inputTextEl.value = item.input;
      outputTextEl.value = item.output;
      modeEl.value = item.mode;
      targetLanguageEl.value = item.targetLanguage;
      toneEl.value = item.tone;
      presetEl.value = item.preset;
      autoDetectEl.checked = item.autoDetect;
      updateCharCount();
      statusEl.textContent = `Loaded history item ${index + 1}.`;
    });
    historyListEl.appendChild(wrapper);
  });
}

function saveCurrentToHistory() {
  const input = inputTextEl.value.trim();
  const output = outputTextEl.value.trim();

  if (!input || !output) {
    statusEl.textContent = 'Generate something first, then save it to history.';
    return;
  }

  const items = loadHistory();
  items.unshift({
    input,
    output,
    mode: modeEl.value,
    targetLanguage: targetLanguageEl.value,
    tone: toneEl.value,
    preset: presetEl.value,
    autoDetect: autoDetectEl.checked,
    inputPreview: input.slice(0, 120),
    savedAt: new Date().toISOString(),
  });

  saveHistory(items);
  renderHistory();
  statusEl.textContent = 'Saved to local history.';
}

function clearHistory() {
  localStorage.removeItem(HISTORY_KEY);
  renderHistory();
  statusEl.textContent = 'History cleared.';
}

function insertDemoText() {
  inputTextEl.value = 'Hello, I want this sentence to sound more natural and professional for a business email.';
  updateCharCount();
  statusEl.textContent = 'Demo text inserted.';
}

submitButtonEl.addEventListener('click', processText);
copyOutputButtonEl.addEventListener('click', copyOutput);
clearInputButtonEl.addEventListener('click', clearInput);
saveHistoryButtonEl.addEventListener('click', saveCurrentToHistory);
clearHistoryButtonEl.addEventListener('click', clearHistory);
swapDemoButtonEl.addEventListener('click', insertDemoText);
inputTextEl.addEventListener('input', updateCharCount);
inputTextEl.addEventListener('keydown', (event) => {
  if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') processText();
});

updateCharCount();
renderHistory();
