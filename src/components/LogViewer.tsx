import { useState, useEffect, useRef } from 'react';
import { Terminal, X, Trash2, Minimize2, Maximize2 } from 'lucide-react';

interface LogEntry {
  timestamp: string;
  message: string;
  level: 'info' | 'success' | 'warning' | 'error';
}

export default function LogViewer() {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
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
        } catch (e) {
          console.error('Failed to parse log entry:', e);
        }
      };

      eventSource.onerror = () => {
        setIsConnected(false);
        eventSource.close();
        // Reconnect after 3 seconds
        setTimeout(connectSSE, 3000);
      };
    };

    connectSSE();

    return () => {
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
      }
    };
  }, []);

  // Auto-scroll to bottom
  useEffect(() => {
    if (isOpen && !isMinimized) {
      logsEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [logs, isOpen, isMinimized]);

  const clearLogs = async () => {
    try {
      await fetch('/api/logs/clear', { method: 'POST' });
      setLogs([]);
    } catch (e) {
      console.error('Failed to clear logs:', e);
    }
  };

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

  // Floating toggle button when closed
  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        style={{
          position: 'fixed',
          bottom: '20px',
          right: '20px',
          width: '50px',
          height: '50px',
          borderRadius: '50%',
          backgroundColor: isConnected ? '#4b5320' : '#6b7280',
          color: 'white',
          border: 'none',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: '0 4px 12px rgba(0, 0, 0, 0.3)',
          zIndex: 9999,
          transition: 'all 0.2s ease'
        }}
        title="Open Route Generation Logs"
      >
        <Terminal size={24} />
        {logs.length > 0 && (
          <span style={{
            position: 'absolute',
            top: '-5px',
            right: '-5px',
            backgroundColor: '#ef4444',
            color: 'white',
            borderRadius: '50%',
            width: '20px',
            height: '20px',
            fontSize: '11px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontWeight: 'bold'
          }}>
            {logs.length > 99 ? '99+' : logs.length}
          </span>
        )}
      </button>
    );
  }

  // Minimized state
  if (isMinimized) {
    return (
      <div style={{
        position: 'fixed',
        bottom: '20px',
        right: '20px',
        backgroundColor: '#1e293b',
        borderRadius: '8px',
        boxShadow: '0 4px 12px rgba(0, 0, 0, 0.3)',
        zIndex: 9999,
        overflow: 'hidden',
        width: '250px'
      }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '8px 12px',
          backgroundColor: '#0f172a',
          borderBottom: '1px solid #334155'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Terminal size={16} color="#22c55e" />
            <span style={{ color: 'white', fontSize: '13px', fontWeight: 'bold' }}>
              Logs ({logs.length})
            </span>
            <span style={{
              width: '8px',
              height: '8px',
              borderRadius: '50%',
              backgroundColor: isConnected ? '#22c55e' : '#ef4444'
            }} />
          </div>
          <div style={{ display: 'flex', gap: '4px' }}>
            <button onClick={() => setIsMinimized(false)} style={iconButtonStyle}>
              <Maximize2 size={14} />
            </button>
            <button onClick={() => setIsOpen(false)} style={iconButtonStyle}>
              <X size={14} />
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Full log viewer
  return (
    <div style={{
      position: 'fixed',
      bottom: '20px',
      right: '20px',
      width: '450px',
      maxHeight: '400px',
      backgroundColor: '#1e293b',
      borderRadius: '8px',
      boxShadow: '0 4px 20px rgba(0, 0, 0, 0.4)',
      zIndex: 9999,
      overflow: 'hidden',
      display: 'flex',
      flexDirection: 'column'
    }}>
      {/* Header */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '10px 12px',
        backgroundColor: '#0f172a',
        borderBottom: '1px solid #334155'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Terminal size={18} color="#22c55e" />
          <span style={{ color: 'white', fontSize: '14px', fontWeight: 'bold' }}>
            Route Generation Logs
          </span>
          <span 
            style={{
              width: '8px',
              height: '8px',
              borderRadius: '50%',
              backgroundColor: isConnected ? '#22c55e' : '#ef4444'
            }} 
            title={isConnected ? 'Connected' : 'Disconnected'}
          />
        </div>
        <div style={{ display: 'flex', gap: '4px' }}>
          <button onClick={clearLogs} style={iconButtonStyle} title="Clear logs">
            <Trash2 size={14} />
          </button>
          <button onClick={() => setIsMinimized(true)} style={iconButtonStyle} title="Minimize">
            <Minimize2 size={14} />
          </button>
          <button onClick={() => setIsOpen(false)} style={iconButtonStyle} title="Close">
            <X size={14} />
          </button>
        </div>
      </div>

      {/* Log content */}
      <div style={{
        flex: 1,
        overflowY: 'auto',
        padding: '8px',
        fontFamily: 'Consolas, Monaco, "Courier New", monospace',
        fontSize: '12px',
        maxHeight: '340px'
      }}>
        {logs.length === 0 ? (
          <div style={{ 
            color: '#64748b', 
            textAlign: 'center', 
            padding: '20px',
            fontStyle: 'italic'
          }}>
            No logs yet. Generate a route to see logs here.
          </div>
        ) : (
          logs.map((log, index) => (
            <div
              key={index}
              style={{
                padding: '4px 8px',
                marginBottom: '2px',
                borderRadius: '4px',
                backgroundColor: getLevelBg(log.level),
                borderLeft: `3px solid ${getLevelColor(log.level)}`,
                display: 'flex',
                gap: '8px'
              }}
            >
              <span style={{ color: '#64748b', flexShrink: 0 }}>
                {formatTime(log.timestamp)}
              </span>
              <span style={{ color: getLevelColor(log.level) }}>
                {log.message}
              </span>
            </div>
          ))
        )}
        <div ref={logsEndRef} />
      </div>
    </div>
  );
}

const iconButtonStyle: React.CSSProperties = {
  background: 'transparent',
  border: 'none',
  color: '#94a3b8',
  cursor: 'pointer',
  padding: '4px',
  borderRadius: '4px',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center'
};
