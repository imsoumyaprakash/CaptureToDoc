import { useState, useEffect } from 'react';
import type { WorkflowSession, RecordingState } from '../utils/types';
import { exportAsMarkdown, exportAsHTML } from '../wiki-generator/template-engine';
import './styles.css';

interface AppState {
  recordingState: RecordingState;
  currentSession: WorkflowSession | null;
  sessions: WorkflowSession[];
  activeView: 'home' | 'recording' | 'sessions' | 'preview';
  selectedSession: WorkflowSession | null;
}

export default function App() {
  const [state, setState] = useState<AppState>({
    recordingState: { isRecording: false, isPaused: false, currentSessionId: null },
    currentSession: null,
    sessions: [],
    activeView: 'home',
    selectedSession: null
  });

  useEffect(() => {
    loadState();
  }, []);

  async function loadState() {
    const response = await chrome.runtime.sendMessage({ type: 'GET_STATE' });
    if (response.success) {
      setState(prev => ({
        ...prev,
        recordingState: response.data.recordingState,
        currentSession: response.data.currentSession,
        sessions: response.data.sessions || []
      }));
      if (response.data.recordingState?.isRecording) {
        setState(prev => ({ ...prev, activeView: 'recording' }));
      }
    }
  }

  async function startRecording() {
    const response = await chrome.runtime.sendMessage({ type: 'START_RECORDING' });
    if (response.success) {
      setState(prev => ({
        ...prev,
        recordingState: { isRecording: true, isPaused: false, currentSessionId: response.data.id },
        currentSession: response.data,
        activeView: 'recording'
      }));
    }
  }

  async function stopRecording() {
    const response = await chrome.runtime.sendMessage({ type: 'STOP_RECORDING' });
    if (response.success) {
      setState(prev => ({
        ...prev,
        recordingState: { isRecording: false, isPaused: false, currentSessionId: null },
        currentSession: null,
        sessions: [...prev.sessions, response.data],
        selectedSession: response.data,
        activeView: 'preview'
      }));
    }
  }

  function viewSession(session: WorkflowSession) {
    setState(prev => ({ ...prev, selectedSession: session, activeView: 'preview' }));
  }

  function renderHome() {
    return (
      <div className="view home-view">
        <div className="hero">
          <div className="logo">📝</div>
          <h1>CaptureToDoc</h1>
          <p>Capture browser workflows and generate documentation automatically</p>
        </div>
        <button className="btn btn-primary btn-large" onClick={startRecording}>
          <span className="btn-icon">⏺</span>
          Start Recording
        </button>
        {state.sessions.length > 0 && (
          <button className="btn btn-secondary" onClick={() => setState(prev => ({ ...prev, activeView: 'sessions' }))}>
            View Saved Workflows ({state.sessions.length})
          </button>
        )}
      </div>
    );
  }

  function renderRecording() {
    const stepCount = state.currentSession?.steps.length || 0;
    return (
      <div className="view recording-view">
        <div className="recording-indicator">
          <span className="pulse"></span>
          Recording...
        </div>
        <div className="stats">
          <div className="stat">
            <span className="stat-value">{stepCount}</span>
            <span className="stat-label">Steps Captured</span>
          </div>
        </div>
        <div className="steps-preview">
          {state.currentSession?.steps.slice(-5).map((step) => (
            <div key={step.id} className="step-item">
              <span className="step-type">{step.type}</span>
              <span className="step-desc">{step.pageTitle || 'Page interaction'}</span>
            </div>
          ))}
        </div>
        <button className="btn btn-danger" onClick={stopRecording}>
          <span className="btn-icon">⏹</span>
          Stop Recording
        </button>
      </div>
    );
  }

  function renderSessions() {
    return (
      <div className="view sessions-view">
        <div className="view-header">
          <button className="btn-back" onClick={() => setState(prev => ({ ...prev, activeView: 'home' }))}>←</button>
          <h2>Saved Workflows</h2>
        </div>
        <div className="sessions-list">
          {state.sessions.map(session => (
            <div key={session.id} className="session-card" onClick={() => viewSession(session)}>
              <h3>{session.name}</h3>
              <div className="session-meta">
                <span>{session.steps.length} steps</span>
                <span>{new Date(session.createdAt).toLocaleDateString()}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  function renderPreview() {
    const session = state.selectedSession;
    if (!session) return null;

    return (
      <div className="view preview-view">
        <div className="view-header">
          <button className="btn-back" onClick={() => setState(prev => ({ ...prev, activeView: 'sessions' }))}>←</button>
          <h2>{session.name}</h2>
        </div>
        <div className="preview-content">
          <div className="preview-meta">
            <span>{session.steps.length} steps</span>
            <span>Created {new Date(session.createdAt).toLocaleString()}</span>
          </div>
          <div className="steps-list">
            {session.steps.map((step, index) => (
              <div key={step.id} className="step-card">
                <div className="step-header">
                  <span className="step-number">{index + 1}</span>
                  <span className="step-type-badge">{step.type}</span>
                </div>
                <div className="step-body">
                  <p className="step-page">{step.pageTitle || step.url}</p>
                </div>
                {step.screenshot && (
                  <img src={step.screenshot} alt={`Step ${index + 1}`} className="step-screenshot" />
                )}
              </div>
            ))}
          </div>
        </div>
        <div className="export-actions">
          <button className="btn btn-primary" onClick={() => exportAsHTML(session)}>
            Export HTML
          </button>
          <button className="btn btn-secondary" onClick={() => exportAsMarkdown(session)}>
            Export Markdown
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="app">
      {state.activeView === 'home' && renderHome()}
      {state.activeView === 'recording' && renderRecording()}
      {state.activeView === 'sessions' && renderSessions()}
      {state.activeView === 'preview' && renderPreview()}
    </div>
  );
}
