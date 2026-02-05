import type { CapturedStep } from '../utils/types';

let isRecording = false;

function generateUniqueSelector(element: Element): string {
  if (element.id) {
    return `#${element.id}`;
  }

  const path: string[] = [];
  let current: Element | null = element;

  while (current && current !== document.body) {
    let selector = current.tagName.toLowerCase();

    if (current.className && typeof current.className === 'string') {
      const classes = current.className.trim().split(/\s+/).filter(c => c && !c.includes(':'));
      if (classes.length > 0) {
        selector += '.' + classes.slice(0, 2).join('.');
      }
    }

    const siblings = current.parentElement?.children;
    if (siblings && siblings.length > 1) {
      const index = Array.from(siblings).indexOf(current) + 1;
      selector += `:nth-child(${index})`;
    }

    path.unshift(selector);
    current = current.parentElement;
  }

  return path.join(' > ');
}

function generateXPath(element: Element): string {
  if (element.id) {
    return `//*[@id="${element.id}"]`;
  }

  const parts: string[] = [];
  let current: Element | null = element;

  while (current && current.nodeType === Node.ELEMENT_NODE) {
    let index = 1;
    let sibling = current.previousElementSibling;

    while (sibling) {
      if (sibling.tagName === current.tagName) index++;
      sibling = sibling.previousElementSibling;
    }

    const tagName = current.tagName.toLowerCase();
    parts.unshift(`${tagName}[${index}]`);
    current = current.parentElement;
  }

  return '/' + parts.join('/');
}

function getElementInfo(element: Element): CapturedStep['element'] {
  const htmlElement = element as HTMLElement;
  return {
    tagName: element.tagName.toLowerCase(),
    selector: generateUniqueSelector(element),
    xpath: generateXPath(element),
    text: htmlElement.innerText?.slice(0, 100),
    value: (element as HTMLInputElement).value,
    placeholder: (element as HTMLInputElement).placeholder,
    ariaLabel: element.getAttribute('aria-label') || undefined,
  };
}

function createStep(type: CapturedStep['type'], element: Element): CapturedStep {
  return {
    id: `step_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    type,
    timestamp: Date.now(),
    url: window.location.href,
    pageTitle: document.title,
    element: getElementInfo(element),
  };
}

function sendStepToBackground(step: CapturedStep): void {
  chrome.runtime.sendMessage({
    type: 'CAPTURE_STEP',
    payload: step
  });
}

function handleClick(event: MouseEvent): void {
  if (!isRecording) return;

  const target = event.target as Element;
  if (!target) return;

  const step = createStep('click', target);
  sendStepToBackground(step);
  highlightElement(target);
}

function handleInput(event: Event): void {
  if (!isRecording) return;

  const target = event.target as HTMLInputElement;
  if (!target) return;

  const step = createStep('input', target);
  step.element.value = target.value;
  sendStepToBackground(step);
}

function handleSubmit(event: Event): void {
  if (!isRecording) return;

  const target = event.target as Element;
  if (!target) return;

  const step = createStep('submit', target);
  sendStepToBackground(step);
}

function handleSelect(event: Event): void {
  if (!isRecording) return;

  const target = event.target as HTMLSelectElement;
  if (!target) return;

  const step = createStep('select', target);
  step.element.value = target.value;
  sendStepToBackground(step);
}

function highlightElement(element: Element): void {
  const highlight = document.createElement('div');
  highlight.className = 'workflow-wiki-highlight';

  const rect = element.getBoundingClientRect();
  highlight.style.cssText = `
    position: fixed;
    top: ${rect.top}px;
    left: ${rect.left}px;
    width: ${rect.width}px;
    height: ${rect.height}px;
    border: 2px solid #4F46E5;
    background: rgba(79, 70, 229, 0.1);
    pointer-events: none;
    z-index: 999999;
    transition: opacity 0.3s;
  `;

  document.body.appendChild(highlight);

  setTimeout(() => {
    highlight.style.opacity = '0';
    setTimeout(() => highlight.remove(), 300);
  }, 500);
}

function startRecording(): void {
  isRecording = true;
  document.addEventListener('click', handleClick, true);
  document.addEventListener('input', handleInput, true);
  document.addEventListener('submit', handleSubmit, true);
  document.addEventListener('change', handleSelect, true);

  showRecordingIndicator();
}

function stopRecording(): void {
  isRecording = false;
  document.removeEventListener('click', handleClick, true);
  document.removeEventListener('input', handleInput, true);
  document.removeEventListener('submit', handleSubmit, true);
  document.removeEventListener('change', handleSelect, true);

  hideRecordingIndicator();
}

function showRecordingIndicator(): void {
  let indicator = document.getElementById('workflow-wiki-indicator');
  if (!indicator) {
    indicator = document.createElement('div');
    indicator.id = 'workflow-wiki-indicator';
    indicator.innerHTML = `
      <div style="
        position: fixed;
        top: 10px;
        right: 10px;
        background: #EF4444;
        color: white;
        padding: 8px 16px;
        border-radius: 20px;
        font-family: system-ui, sans-serif;
        font-size: 14px;
        font-weight: 500;
        z-index: 999999;
        display: flex;
        align-items: center;
        gap: 8px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
      ">
        <span style="
          width: 8px;
          height: 8px;
          background: white;
          border-radius: 50%;
          animation: pulse 1s infinite;
        "></span>
        Recording
      </div>
      <style>
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.5; }
        }
      </style>
    `;
    document.body.appendChild(indicator);
  }
}

function hideRecordingIndicator(): void {
  const indicator = document.getElementById('workflow-wiki-indicator');
  if (indicator) {
    indicator.remove();
  }
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  switch (message.type) {
    case 'START_RECORDING':
      startRecording();
      sendResponse({ success: true });
      break;
    case 'STOP_RECORDING':
      stopRecording();
      sendResponse({ success: true });
      break;
    case 'GET_STATE':
      sendResponse({ success: true, data: { isRecording } });
      break;
  }
  return true;
});

chrome.storage.local.get(['recordingState'], (result) => {
  if (result.recordingState?.isRecording) {
    startRecording();
  }
});
