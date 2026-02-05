const startBtn = document.getElementById('start-btn');
const stopBtn = document.getElementById('stop-btn');
const sidepanelBtn = document.getElementById('sidepanel-btn');
const status = document.getElementById('recording-status');

async function updateUI() {
  const response = await chrome.runtime.sendMessage({ type: 'GET_STATE' });
  if (response.success && response.data.recordingState?.isRecording) {
    startBtn.classList.add('hidden');
    stopBtn.classList.remove('hidden');
    status.classList.remove('hidden');
  } else {
    startBtn.classList.remove('hidden');
    stopBtn.classList.add('hidden');
    status.classList.add('hidden');
  }
}

startBtn.addEventListener('click', async () => {
  await chrome.runtime.sendMessage({ type: 'START_RECORDING' });
  updateUI();
});

stopBtn.addEventListener('click', async () => {
  await chrome.runtime.sendMessage({ type: 'STOP_RECORDING' });
  updateUI();
});

sidepanelBtn.addEventListener('click', async () => {
  chrome.tabs.create({ url: chrome.runtime.getURL('dist/src/sidepanel/index.html') });
  window.close();
});

updateUI();
