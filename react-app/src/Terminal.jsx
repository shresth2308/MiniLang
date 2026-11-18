import React, { useState, useEffect, useRef } from 'react';

export default function Terminal({
  isOpen,
  isMinimized,
  isMaximized,
  height,
  onClose,
  onToggleMinimize,
  onToggleMaximize,
  onClear,
  onReRun,
  onResizeStart,
  sessions = [],
  currentMode = 'interpreter',
  onExecuteCommand,
  status
}) {
  const [inputVal, setInputVal] = useState('');
  const [commandHistory, setCommandHistory] = useState([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const terminalBodyRef = useRef(null);
  const inputRef = useRef(null);

  // Auto-scroll to bottom whenever sessions or height changes
  useEffect(() => {
    if (terminalBodyRef.current && isOpen && !isMinimized) {
      terminalBodyRef.current.scrollTop = terminalBodyRef.current.scrollHeight;
    }
  }, [sessions, isOpen, isMinimized, isMaximized]);

  // Focus input when clicking on terminal body
  const handleBodyClick = (e) => {
    // Only focus if not selecting text
    if (window.getSelection().toString().length === 0 && inputRef.current) {
      inputRef.current.focus();
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const trimmed = inputVal.trim();
      if (trimmed) {
        setCommandHistory((prev) => [...prev, trimmed]);
        setHistoryIndex(-1);
        if (onExecuteCommand) {
          onExecuteCommand(trimmed);
        }
        setInputVal('');
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (commandHistory.length === 0) return;
      const nextIndex =
        historyIndex === -1
          ? commandHistory.length - 1
          : Math.max(0, historyIndex - 1);
      setHistoryIndex(nextIndex);
      setInputVal(commandHistory[nextIndex] || '');
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (historyIndex === -1) return;
      const nextIndex = historyIndex + 1;
      if (nextIndex >= commandHistory.length) {
        setHistoryIndex(-1);
        setInputVal('');
      } else {
        setHistoryIndex(nextIndex);
        setInputVal(commandHistory[nextIndex] || '');
      }
    }
  };

  if (!isOpen) return null;

  const lastSession = sessions.length > 0 ? sessions[sessions.length - 1] : null;
  const statusState = lastSession
    ? lastSession.success
      ? 'ok'
      : 'err'
    : status?.state || 'ready';

  return (
    <div
      className={`terminal-drawer ${isMinimized ? 'minimized' : ''} ${
        isMaximized ? 'maximized' : ''
      }`}
      style={{ height: isMinimized ? '36px' : isMaximized ? '60vh' : `${height}px` }}
      id="minilang-terminal"
    >
      {/* Resizer Handle */}
      {!isMinimized && !isMaximized && (
        <div
          className="terminal-resizer"
          onMouseDown={onResizeStart}
          title="Drag to resize terminal"
        />
      )}

      {/* Terminal Title Bar */}
      <div className="terminal-header" onDoubleClick={onToggleMaximize}>
        <div className="terminal-header-left">
          {/* macOS window controls */}
          <div className="terminal-window-dots">
            <button
              className="term-dot term-dot-close"
              title="Close Terminal"
              onClick={onClose}
              aria-label="Close"
            />
            <button
              className="term-dot term-dot-minimize"
              title={isMinimized ? 'Restore Terminal' : 'Minimize Terminal'}
              onClick={onToggleMinimize}
              aria-label="Minimize"
            />
            <button
              className="term-dot term-dot-maximize"
              title={isMaximized ? 'Restore Size' : 'Maximize Terminal'}
              onClick={onToggleMaximize}
              aria-label="Maximize"
            />
          </div>

          <div className="terminal-title">
            <span className="term-icon">&gt;_</span>
            <span className="term-name">minilang-sh</span>
            <span className="term-shell-badge">{currentMode}</span>
          </div>

          <div className="terminal-status-indicator">
            <span className={`term-status-dot ${statusState}`} />
            <span className="term-status-text">
              {lastSession
                ? lastSession.success
                  ? 'Exited 0'
                  : 'Exit error'
                : 'Ready'}
            </span>
            {lastSession?.duration !== undefined && (
              <span className="term-timing-badge">{lastSession.duration}ms</span>
            )}
          </div>
        </div>

        <div className="terminal-header-right">
          <button
            className="term-action-btn"
            onClick={onClear}
            title="Clear Terminal Output"
          >
            <svg width="12" height="12" viewBox="0 0 16 16" fill="currentColor">
              <path d="M5.5 5.5A.5.5 0 0 1 6 6v6a.5.5 0 0 1-1 0V6a.5.5 0 0 1 .5-.5zm2.5 0a.5.5 0 0 1 .5.5v6a.5.5 0 0 1-1 0V6a.5.5 0 0 1 .5-.5zm3 .5a.5.5 0 0 0-1 0v6a.5.5 0 0 0 1 0V6z"/>
              <path fillRule="evenodd" d="M14.5 3a1 1 0 0 1-1 1H13v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V4h-.5a1 1 0 0 1-1-1V2a1 1 0 0 1 1-1H6a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1h3.5a1 1 0 0 1 1 1v1zM4.118 4 4 4.059V13a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1V4.059L11.882 4H4.118zM2.5 3V2h11v1h-11z"/>
            </svg>
            Clear
          </button>
          <button
            className="term-action-btn term-action-run"
            onClick={onReRun}
            title="Re-run Program"
          >
            <svg width="10" height="10" viewBox="0 0 12 12" fill="currentColor">
              <path d="M2 1.5l9 4.5-9 4.5V1.5z" />
            </svg>
            Re-run
          </button>
          <button
            className="term-icon-btn"
            onClick={onToggleMaximize}
            title={isMaximized ? 'Restore height' : 'Maximize terminal'}
          >
            {isMaximized ? '🗗' : '🗖'}
          </button>
          <button
            className="term-icon-btn"
            onClick={onClose}
            title="Close terminal"
          >
            ✕
          </button>
        </div>
      </div>

      {/* Terminal Content Body */}
      {!isMinimized && (
        <div
          className="terminal-body"
          ref={terminalBodyRef}
          onClick={handleBodyClick}
        >
          {/* Welcome banner if no sessions */}
          {sessions.length === 0 && (
            <div className="term-welcome">
              <div className="term-welcome-line">
                <span className="term-c-purple">MiniLang Virtual Machine &amp; Interpreter Shell</span> v1.0.0
              </div>
              <div className="term-welcome-sub">
                Click <span className="term-c-green">▶ Run</span> above or type <span className="term-c-yellow">'run'</span> / <span className="term-c-yellow">'help'</span> to execute your program.
              </div>
            </div>
          )}

          {/* Render Sessions */}
          {sessions.map((session, sIdx) => (
            <div className="term-session" key={session.id || sIdx}>
              {/* Command Prompt Line */}
              <div className="term-line term-prompt-line">
                <span className="term-prompt-user">minilang</span>
                <span className="term-prompt-at">@</span>
                <span className="term-prompt-host">local</span>
                <span className="term-prompt-colon">:</span>
                <span className="term-prompt-path">~</span>
                <span className="term-prompt-sym">$</span>
                <span className="term-cmd-text">{session.command}</span>
                <span className="term-cmd-time">{session.timestamp}</span>
              </div>

              {/* Output Lines */}
              {session.lines && session.lines.length > 0 ? (
                <div className="term-output-block">
                  {session.lines.map((line, lIdx) => {
                    let prefixText = '';
                    let prefixClass = '';
                    let textClass = '';

                    switch (line.type) {
                      case 'print':
                        prefixText = 'OUT ❯';
                        prefixClass = 'term-prefix-print';
                        textClass = 'term-text-print';
                        break;
                      case 'alert':
                        prefixText = '⚠ ALERT ❯';
                        prefixClass = 'term-prefix-alert';
                        textClass = 'term-text-alert';
                        break;
                      case 'error':
                        prefixText = '✖ ERR ❯';
                        prefixClass = 'term-prefix-error';
                        textClass = 'term-text-error';
                        break;
                      case 'system':
                      default:
                        prefixText = '•';
                        prefixClass = 'term-prefix-system';
                        textClass = 'term-text-system';
                        break;
                    }

                    return (
                      <div className={`term-line term-line-${line.type}`} key={lIdx}>
                        <span className={`term-prefix ${prefixClass}`}>{prefixText}</span>
                        <span className={`term-text ${textClass}`}>{line.text}</span>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="term-line term-line-empty">
                  <span className="term-text-system">(no stdout produced)</span>
                </div>
              )}

              {/* Session Status Footer */}
              <div className="term-session-footer">
                {session.success ? (
                  <span className="term-exit-status ok">
                    ✔ Process exited with code 0 in {session.duration}ms
                  </span>
                ) : (
                  <span className="term-exit-status err">
                    ✖ Process failed with error in {session.duration}ms
                  </span>
                )}
              </div>
            </div>
          ))}

          {/* Interactive Input Prompt Line */}
          <div className="term-line term-interactive-prompt">
            <span className="term-prompt-user">minilang</span>
            <span className="term-prompt-sym">$</span>
            <input
              ref={inputRef}
              type="text"
              className="term-input"
              value={inputVal}
              onChange={(e) => setInputVal(e.target.value)}
              onKeyDown={handleKeyDown}
              spellCheck="false"
              autoComplete="off"
              autoCapitalize="off"
              placeholder="type 'run', 'clear', or 'help'..."
            />
            <span className="term-cursor" />
          </div>
        </div>
      )}
    </div>
  );
}
