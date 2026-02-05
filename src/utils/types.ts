export interface CapturedStep {
  id: string;
  type: 'click' | 'input' | 'navigation' | 'scroll' | 'select' | 'submit';
  timestamp: number;
  url: string;
  pageTitle: string;
  element: {
    tagName: string;
    selector: string;
    xpath: string;
    text?: string;
    value?: string;
    placeholder?: string;
    ariaLabel?: string;
  };
  screenshot?: string;
  description?: string;
}

export interface WorkflowSession {
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
  steps: CapturedStep[];
  status: 'recording' | 'paused' | 'completed';
}

export interface RecordingState {
  isRecording: boolean;
  isPaused: boolean;
  currentSessionId: string | null;
}

export type MessageType =
  | 'START_RECORDING'
  | 'STOP_RECORDING'
  | 'PAUSE_RECORDING'
  | 'RESUME_RECORDING'
  | 'CAPTURE_STEP'
  | 'GET_STATE'
  | 'TAKE_SCREENSHOT';

export interface ExtensionMessage {
  type: MessageType;
  payload?: unknown;
}

export interface ExtensionResponse {
  success: boolean;
  data?: unknown;
  error?: string;
}
