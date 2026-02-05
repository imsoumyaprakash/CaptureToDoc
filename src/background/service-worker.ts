import type { CapturedStep, WorkflowSession, RecordingState } from '../utils/types';

let currentSession: WorkflowSession | null = null;
let recordingState: RecordingState = {
  isRecording: false,
  isPaused: false,
  currentSessionId: null
};

function generateSessionId(): string {
  return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

async function startRecording(): Promise<WorkflowSession> {
  const sessionId = generateSessionId();
  currentSession = {
    id: sessionId,
    name: `Workflow ${new Date().toLocaleString()}`,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    steps: [],
    status: 'recording'
  };

  recordingState = {
    isRecording: true,
    isPaused: false,
    currentSessionId: sessionId
  };

  await chrome.storage.local.set({ recordingState, currentSession });

  // Send message to all tabs - content script is auto-injected via manifest
  const tabs = await chrome.tabs.query({});
  for (const tab of tabs) {
    if (tab.id && tab.url && !tab.url.startsWith('chrome://') && !tab.url.startsWith('chrome-extension://')) {
      chrome.tabs.sendMessage(tab.id, { type: 'START_RECORDING' }).catch(() => {
        // Content script not loaded yet on this tab, ignore
      });
    }
  }

  return currentSession;
}

async function stopRecording(): Promise<WorkflowSession | null> {
  if (!currentSession) return null;

  currentSession.status = 'completed';
  currentSession.updatedAt = Date.now();

  const completedSession = { ...currentSession };

  await saveSessionToStorage(completedSession);

  recordingState = {
    isRecording: false,
    isPaused: false,
    currentSessionId: null
  };

  await chrome.storage.local.set({ recordingState });
  await chrome.storage.local.remove('currentSession');

  const tabs = await chrome.tabs.query({});
  for (const tab of tabs) {
    if (tab.id) {
      chrome.tabs.sendMessage(tab.id, { type: 'STOP_RECORDING' }).catch(() => {});
    }
  }

  currentSession = null;
  return completedSession;
}

async function saveSessionToStorage(session: WorkflowSession): Promise<void> {
  const { sessions = [] } = await chrome.storage.local.get('sessions');
  sessions.push(session);
  await chrome.storage.local.set({ sessions });
}

async function captureStep(step: CapturedStep): Promise<void> {
  if (!currentSession || !recordingState.isRecording || recordingState.isPaused) return;

  currentSession.steps.push(step);
  currentSession.updatedAt = Date.now();

  await chrome.storage.local.set({ currentSession });

  try {
    const screenshot = await chrome.tabs.captureVisibleTab({ format: 'png', quality: 80 });
    step.screenshot = screenshot;
    await chrome.storage.local.set({ currentSession });
  } catch (error) {
    console.log('Screenshot capture failed:', error);
  }
}

async function takeScreenshot(): Promise<string | null> {
  try {
    const screenshot = await chrome.tabs.captureVisibleTab({ format: 'png', quality: 80 });
    return screenshot;
  } catch {
    return null;
  }
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  (async () => {
    try {
      switch (message.type) {
        case 'START_RECORDING': {
          const session = await startRecording();
          sendResponse({ success: true, data: session });
          break;
        }
        case 'STOP_RECORDING': {
          const session = await stopRecording();
          sendResponse({ success: true, data: session });
          break;
        }
        case 'CAPTURE_STEP': {
          await captureStep(message.payload as CapturedStep);
          sendResponse({ success: true });
          break;
        }
        case 'GET_STATE': {
          const stored = await chrome.storage.local.get(['recordingState', 'currentSession', 'sessions']);
          sendResponse({
            success: true,
            data: {
              recordingState: stored.recordingState || recordingState,
              currentSession: stored.currentSession || currentSession,
              sessions: stored.sessions || []
            }
          });
          break;
        }
        case 'TAKE_SCREENSHOT': {
          const screenshot = await takeScreenshot();
          sendResponse({ success: true, data: screenshot });
          break;
        }
        default:
          sendResponse({ success: false, error: 'Unknown message type' });
      }
    } catch (error) {
      sendResponse({ success: false, error: String(error) });
    }
  })();
  return true;
});

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete' && recordingState.isRecording) {
    if (tab.url && !tab.url.startsWith('chrome://') && !tab.url.startsWith('chrome-extension://')) {
      // Give content script time to load
      setTimeout(() => {
        chrome.tabs.sendMessage(tabId, { type: 'START_RECORDING' }).catch(() => {
          // Content script not ready, ignore
        });
      }, 500);
    }
  }
});

chrome.action.onClicked.addListener(async () => {
  try {
    const currentWindow = await chrome.windows.getCurrent();
    if (currentWindow && currentWindow.id) {
      await chrome.sidePanel.open({ windowId: currentWindow.id });
    }
  } catch (error) {
    console.log('Could not open side panel:', error);
  }
});
