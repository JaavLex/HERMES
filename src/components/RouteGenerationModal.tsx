import { useState, useEffect, useRef } from 'react';
import { Terminal, X, CheckCircle2, Loader2, AlertCircle } from 'lucide-react';

interface LogEntry {
  timestamp: string;
  message: string;
  level: 'info' | 'success' | 'warning' | 'error';
}

interface RouteGenerationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

// Inner component that resets when unmounted
function RouteGenerationModalContent({ onClose, onConfirm }: Omit<RouteGenerationModalProps, 'isOpen'>) {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [isComplete, setIsComplete] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const logsEndRef = useRef<HTMLDivElement>(null);
  const eventSourceRef = useRef<EventSource | null>(null);

  useEffect(() => {
    // Connect to SSE stream
    const connectSSE = () => {
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
      }

      const eventSource = new EventSource('/api/logs/stream');
      eventSourceRef.current = eventSource;

      eventSource.onopen = () => {
        setIsConnected(true);
      };

      eventSource.onmessage = (event) => {
        try {
          const logEntry: LogEntry = JSON.parse(event.data);
          setLogs(prev => {
            const newLogs = [...prev, logEntry];
            // Keep only last 200 logs
            if (newLogs.length > 200) {
              return newLogs.slice(-200);
            }
            return newLogs;
          });

          // Check if route generation completed successfully
          if (logEntry.message.includes('Route generation complete') || 
              logEntry.message.includes('routes created')) {
            setIsComplete(true);
            // Don't set hasError - this is success
          }

          // Only mark as fatal error if route generation completely failed
          // (not just pathfinding conflicts which are normal during route planning)
          if (logEntry.message.includes('Route generation failed') ||
              logEntry.message.includes('Invalid point IDs')) {
            setHasError(true);
            setIsComplete(true);
          }
        } catch (e) {
          console.error('Failed to parse log entry:', e);
        }
      };

      eventSource.onerror = () => {
        setIsConnected(false);
        eventSource.close();
        // Reconnect after delay
        setTimeout(connectSSE, 3000);
      };
    };

    connectSSE();

    return () => {
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
        eventSourceRef.current = null;
      }
    };
  }, []);

  // Auto-scroll to bottom
  useEffect(() => {
    logsEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  const getLevelColor = (level: string) => {
    switch (level) {
      case 'success': return '#22c55e';
      case 'warning': return '#f59e0b';
      case 'error': return '#ef4444';
      default: return '#94a3b8';
    }
  };

  const getLevelBg = (level: string) => {
    switch (level) {
      case 'success': return 'rgba(34, 197, 94, 0.1)';
      case 'warning': return 'rgba(245, 158, 11, 0.1)';
      case 'error': return 'rgba(239, 68, 68, 0.1)';
      default: return 'transparent';
    }
  };

  const formatTime = (timestamp: string) => {
    try {
      return new Date(timestamp).toLocaleTimeString('de-CH', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      });
    } catch {
      return '';
    }
  };

  const handleConfirm = () => {
    // Clear logs on server
    fetch('/api/logs/clear', { method: 'POST' }).catch(() => {});
    onConfirm();
  };

  const handleClose = () => {
    // Clear logs on server
    fetch('/api/logs/clear', { method: 'POST' }).catch(() => {});
    onClose();
  };

  return (
    <div className="modal-overlay" onClick={handleClose}>
      <div 
        className="route-gen-modal"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="route-gen-modal-header">
          <div className="route-gen-modal-title">
            <Terminal size={20} />
            <span>Route Generation</span>
            <span 
              className={`route-gen-status-dot ${isConnected ? 'connected' : 'disconnected'}`}
              title={isConnected ? 'Connected to log stream' : 'Disconnected'}
            />
          </div>
          <button className="route-gen-close-btn" onClick={handleClose}>
            <X size={20} />
          </button>
        </div>

        {/* Status banner */}
        <div className={`route-gen-status-banner ${isComplete ? (hasError ? 'error' : 'success') : 'loading'}`}>
          {isComplete ? (
            hasError ? (
              <>
                <AlertCircle size={20} />
                <span>Route generation encountered errors</span>
              </>
            ) : (
              <>
                <CheckCircle2 size={20} />
                <span>Route generation complete!</span>
              </>
            )
          ) : (
            <>
              <Loader2 size={20} className="spinning" />
              <span>Generating routes...</span>
            </>
          )}
        </div>

        {/* Log content */}
        <div className="route-gen-logs">
          {logs.length === 0 ? (
            <div className="route-gen-logs-empty">
              Waiting for route generation to start...
            </div>
          ) : (
            logs.map((log, index) => (
              <div
                key={index}
                className="route-gen-log-entry"
                style={{
                  backgroundColor: getLevelBg(log.level),
                  borderLeftColor: getLevelColor(log.level)
                }}
              >
                <span className="route-gen-log-time">
                  {formatTime(log.timestamp)}
                </span>
                <span 
                  className="route-gen-log-message"
                  style={{ color: getLevelColor(log.level) }}
                >
                  {log.message}
                </span>
              </div>
            ))
          )}
          <div ref={logsEndRef} />
        </div>

        {/* Footer */}
        <div className="route-gen-modal-footer">
          {isComplete ? (
            <button 
              className={`route-gen-confirm-btn ${hasError ? 'error' : 'success'}`}
              onClick={handleConfirm}
            >
              <CheckCircle2 size={18} />
              {hasError ? 'Close' : 'Done'}
            </button>
          ) : (
            <button 
              className="route-gen-cancel-btn"
              onClick={handleClose}
            >
              Cancel
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// Wrapper component that conditionally renders content to reset state
export default function RouteGenerationModal({ isOpen, onClose, onConfirm }: RouteGenerationModalProps) {
  if (!isOpen) return null;
  
  return <RouteGenerationModalContent onClose={onClose} onConfirm={onConfirm} />;
}