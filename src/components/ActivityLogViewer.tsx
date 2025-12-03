import { useState, useEffect, useCallback } from 'react';
import { History, Filter, RefreshCw, Clock, User, Package, Truck, Calendar, Map, FileText, Users, ChevronDown, ChevronUp } from 'lucide-react';

interface ActivityLog {
  id: string;
  module: string;
  action: string;
  entityType: string;
  entityId: string;
  entityName: string;
  description: string;
  details: Record<string, unknown> | null;
  timestamp: string;
}

interface ActivityLogViewerProps {
  moduleFilter?: string;
  showFilters?: boolean;
  limit?: number;
  title?: string;
  compact?: boolean;
}

const MODULE_ICONS: Record<string, typeof History> = {
  MAP: Map,
  ROUTES: Map,
  CONVOY: Truck,
  PERSONNEL: Users,
  ORGANIGRAM: Users,
  TRANSPORT: Truck,
  ORDERS: Package,
  SUPPLIES: Package,
  JOURNAL: FileText,
  CALENDAR: Calendar,
};

const MODULE_COLORS: Record<string, string> = {
  MAP: '#3b82f6',
  ROUTES: '#8b5cf6',
  CONVOY: '#f97316',
  PERSONNEL: '#22c55e',
  ORGANIGRAM: '#14b8a6',
  TRANSPORT: '#f59e0b',
  ORDERS: '#ec4899',
  SUPPLIES: '#6366f1',
  JOURNAL: '#84cc16',
  CALENDAR: '#06b6d4',
};

const ACTION_COLORS: Record<string, { bg: string; text: string }> = {
  CREATE: { bg: '#dcfce7', text: '#166534' },
  UPDATE: { bg: '#dbeafe', text: '#1e40af' },
  DELETE: { bg: '#fee2e2', text: '#991b1b' },
  ASSIGN: { bg: '#fef3c7', text: '#92400e' },
  RELEASE: { bg: '#e0e7ff', text: '#3730a3' },
  GENERATE: { bg: '#f3e8ff', text: '#6b21a8' },
  REPAIR_START: { bg: '#ffedd5', text: '#9a3412' },
  REPAIR_END: { bg: '#d1fae5', text: '#065f46' },
};

export default function ActivityLogViewer({ 
  moduleFilter, 
  showFilters = true, 
  limit = 50,
  title = 'Activity Log',
  compact = false 
}: ActivityLogViewerProps) {
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedModule, setSelectedModule] = useState<string>(moduleFilter || '');
  const [selectedAction, setSelectedAction] = useState<string>('');
  const [expandedLog, setExpandedLog] = useState<string | null>(null);

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (selectedModule || moduleFilter) {
        params.set('module', selectedModule || moduleFilter || '');
      }
      if (selectedAction) {
        params.set('action', selectedAction);
      }
      params.set('limit', String(limit));

      const response = await fetch(`/api/activity-log?${params}`);
      if (response.ok) {
        const data = await response.json();
        setLogs(data);
      }
    } catch (error) {
      console.error('Failed to fetch activity logs:', error);
    } finally {
      setLoading(false);
    }
  }, [selectedModule, selectedAction, limit, moduleFilter]);

  useEffect(() => {
    fetchLogs();
    
    // Auto-refresh every 30 seconds
    const interval = setInterval(fetchLogs, 30000);
    return () => clearInterval(interval);
  }, [fetchLogs]);

  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    
    if (diff < 60000) {
      return 'Just now';
    } else if (diff < 3600000) {
      const mins = Math.floor(diff / 60000);
      return `${mins}m ago`;
    } else if (diff < 86400000) {
      const hours = Math.floor(diff / 3600000);
      return `${hours}h ago`;
    } else {
      return date.toLocaleDateString('de-CH', { 
        day: '2-digit', 
        month: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
      });
    }
  };

  const getModuleIcon = (module: string) => {
    const IconComponent = MODULE_ICONS[module] || History;
    return <IconComponent size={16} />;
  };

  const modules = ['MAP', 'ROUTES', 'CONVOY', 'PERSONNEL', 'ORGANIGRAM', 'TRANSPORT', 'ORDERS', 'SUPPLIES', 'JOURNAL', 'CALENDAR'];
  const actions = ['CREATE', 'UPDATE', 'DELETE', 'ASSIGN', 'RELEASE', 'GENERATE', 'REPAIR_START', 'REPAIR_END'];

  return (
    <div className={`activity-log-viewer ${compact ? 'compact' : ''}`}>
      <div className="activity-log-header">
        <div className="activity-log-title">
          <History size={20} />
          <h3>{title}</h3>
        </div>
        <button className="refresh-btn" onClick={fetchLogs} disabled={loading}>
          <RefreshCw size={16} className={loading ? 'spinning' : ''} />
        </button>
      </div>

      {showFilters && !moduleFilter && (
        <div className="activity-log-filters">
          <div className="filter-group">
            <Filter size={14} />
            <select 
              value={selectedModule} 
              onChange={(e) => setSelectedModule(e.target.value)}
            >
              <option value="">All Modules</option>
              {modules.map(m => (
                <option key={m} value={m}>{m.replace('_', ' ')}</option>
              ))}
            </select>
          </div>
          <div className="filter-group">
            <select 
              value={selectedAction} 
              onChange={(e) => setSelectedAction(e.target.value)}
            >
              <option value="">All Actions</option>
              {actions.map(a => (
                <option key={a} value={a}>{a.replace('_', ' ')}</option>
              ))}
            </select>
          </div>
        </div>
      )}

      <div className="activity-log-list">
        {loading && logs.length === 0 ? (
          <div className="activity-log-loading">
            <RefreshCw size={24} className="spinning" />
            <span>Loading activity...</span>
          </div>
        ) : logs.length === 0 ? (
          <div className="activity-log-empty">
            <History size={32} />
            <span>No activity recorded yet</span>
          </div>
        ) : (
          logs.map((log) => {
            const actionStyle = ACTION_COLORS[log.action] || { bg: '#f1f5f9', text: '#475569' };
            const moduleColor = MODULE_COLORS[log.module] || '#6b7280';
            const isExpanded = expandedLog === log.id;
            
            return (
              <div 
                key={log.id} 
                className={`activity-log-item ${isExpanded ? 'expanded' : ''}`}
                onClick={() => setExpandedLog(isExpanded ? null : log.id)}
              >
                <div className="log-item-main">
                  <div className="log-item-icon" style={{ color: moduleColor }}>
                    {getModuleIcon(log.module)}
                  </div>
                  <div className="log-item-content">
                    <div className="log-item-header">
                      <span 
                        className="log-action-badge"
                        style={{ backgroundColor: actionStyle.bg, color: actionStyle.text }}
                      >
                        {log.action.replace('_', ' ')}
                      </span>
                      <span className="log-module-badge" style={{ borderColor: moduleColor, color: moduleColor }}>
                        {log.module}
                      </span>
                    </div>
                    <div className="log-item-description">
                      {log.description}
                    </div>
                    <div className="log-item-meta">
                      <span className="log-timestamp">
                        <Clock size={12} />
                        {formatTimestamp(log.timestamp)}
                      </span>
                      {log.entityName && (
                        <span className="log-entity">
                          <User size={12} />
                          {log.entityName}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="log-item-expand">
                    {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                  </div>
                </div>
                
                {isExpanded && log.details && (
                  <div className="log-item-details">
                    <h4>Details</h4>
                    <pre>{JSON.stringify(log.details, null, 2)}</pre>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      <style>{`
        .activity-log-viewer {
          background: #1a1f2e;
          border-radius: 8px;
          overflow: hidden;
          display: flex;
          flex-direction: column;
          height: 100%;
        }
        
        .activity-log-viewer.compact {
          max-height: 400px;
        }
        
        .activity-log-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 1rem;
          background: rgba(255,255,255,0.05);
          border-bottom: 1px solid rgba(255,255,255,0.1);
        }
        
        .activity-log-title {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          color: #fff;
        }
        
        .activity-log-title h3 {
          margin: 0;
          font-size: 1rem;
        }
        
        .refresh-btn {
          background: rgba(255,255,255,0.1);
          border: none;
          color: #94a3b8;
          padding: 0.5rem;
          border-radius: 4px;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        
        .refresh-btn:hover {
          background: rgba(255,255,255,0.15);
          color: #fff;
        }
        
        .spinning {
          animation: spin 1s linear infinite;
        }
        
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        
        .activity-log-filters {
          display: flex;
          gap: 0.5rem;
          padding: 0.75rem 1rem;
          background: rgba(0,0,0,0.2);
          border-bottom: 1px solid rgba(255,255,255,0.05);
        }
        
        .filter-group {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          color: #94a3b8;
        }
        
        .filter-group select {
          background: rgba(255,255,255,0.1);
          border: 1px solid rgba(255,255,255,0.1);
          color: #e2e8f0;
          padding: 0.375rem 0.5rem;
          border-radius: 4px;
          font-size: 0.8rem;
        }
        
        .activity-log-list {
          flex: 1;
          overflow-y: auto;
          padding: 0.5rem;
        }
        
        .activity-log-loading,
        .activity-log-empty {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 0.75rem;
          padding: 3rem;
          color: #64748b;
        }
        
        .activity-log-item {
          background: rgba(255,255,255,0.03);
          border-radius: 6px;
          margin-bottom: 0.5rem;
          cursor: pointer;
          transition: all 0.2s;
        }
        
        .activity-log-item:hover {
          background: rgba(255,255,255,0.06);
        }
        
        .activity-log-item.expanded {
          background: rgba(255,255,255,0.08);
        }
        
        .log-item-main {
          display: flex;
          gap: 0.75rem;
          padding: 0.75rem;
          align-items: flex-start;
        }
        
        .log-item-icon {
          flex-shrink: 0;
          padding: 0.5rem;
          background: rgba(255,255,255,0.05);
          border-radius: 6px;
        }
        
        .log-item-content {
          flex: 1;
          min-width: 0;
        }
        
        .log-item-header {
          display: flex;
          gap: 0.5rem;
          margin-bottom: 0.375rem;
          flex-wrap: wrap;
        }
        
        .log-action-badge {
          font-size: 0.65rem;
          font-weight: 600;
          padding: 0.2rem 0.5rem;
          border-radius: 4px;
          text-transform: uppercase;
        }
        
        .log-module-badge {
          font-size: 0.65rem;
          font-weight: 500;
          padding: 0.15rem 0.4rem;
          border-radius: 4px;
          border: 1px solid;
          background: transparent;
        }
        
        .log-item-description {
          color: #e2e8f0;
          font-size: 0.875rem;
          margin-bottom: 0.375rem;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        
        .log-item-meta {
          display: flex;
          gap: 1rem;
          font-size: 0.75rem;
          color: #64748b;
        }
        
        .log-timestamp,
        .log-entity {
          display: flex;
          align-items: center;
          gap: 0.25rem;
        }
        
        .log-item-expand {
          flex-shrink: 0;
          color: #64748b;
          padding: 0.25rem;
        }
        
        .log-item-details {
          padding: 0 0.75rem 0.75rem 2.75rem;
          border-top: 1px solid rgba(255,255,255,0.05);
          margin-top: 0.5rem;
          padding-top: 0.75rem;
        }
        
        .log-item-details h4 {
          color: #94a3b8;
          font-size: 0.75rem;
          margin: 0 0 0.5rem 0;
          text-transform: uppercase;
        }
        
        .log-item-details pre {
          background: rgba(0,0,0,0.3);
          padding: 0.5rem;
          border-radius: 4px;
          font-size: 0.75rem;
          color: #94a3b8;
          overflow-x: auto;
          margin: 0;
        }
      `}</style>
    </div>
  );
}
