import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { 
  Users, 
  MessageSquare, 
  FileText, 
  Activity, 
  Search, 
  Eye, 
  X,
  ShieldAlert,
  Gauge
} from 'lucide-react';

interface UsagePoint {
  name: string;
  messages: number;
  users: number;
}

interface StatsData {
  totalUsers: number;
  activeToday: number;
  totalMessages: number;
  messagesToday: number;
  avgResponseTime: string;
  documentsIndexed: number;
  uptime: string;
  satisfaction: number;
  usageChart: UsagePoint[];
}

interface AuditLog {
  id: string;
  action: string;
  entityName: string;
  entityId?: string;
  performedBy: string;
  details: string;
  createdAt: string;
}

export const AdminDashboard: React.FC = () => {
  const [stats, setStats] = useState<StatsData | null>(null);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [_loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const statsData = await api.getStats();
      const logs = await api.getAuditLogs();
      setStats(statsData);
      setAuditLogs(logs);
    } catch (e) {
      console.error('Failed to load admin dashboard data:', e);
    } finally {
      setLoading(false);
    }
  };

  // Filter audit logs by search query
  const filteredLogs = auditLogs.filter(log => {
    const term = searchQuery.toLowerCase();
    return (
      log.action.toLowerCase().includes(term) ||
      log.entityName.toLowerCase().includes(term) ||
      log.details.toLowerCase().includes(term) ||
      log.performedBy.toLowerCase().includes(term)
    );
  });

  const getActionColor = (action: string) => {
    const act = action.toUpperCase();
    if (act.includes('DELETE') || act.includes('REMOVE') || act.includes('FAIL')) {
      return 'var(--error)';
    } else if (act.includes('CREATE') || act.includes('ADD') || act.includes('INDEXED') || act.includes('SYNC')) {
      return 'var(--success)';
    } else if (act.includes('UPDATE') || act.includes('EDIT')) {
      return 'var(--warning)';
    }
    return 'var(--accent-cyan)';
  };

  return (
    <div>
      {/* Metric Tiles */}
      {stats && (
        <div className="dashboard-grid animate-fade">
          <div className="metric-card">
            <div className="metric-icon-box violet">
              <Users size={22} />
            </div>
            <div className="metric-details">
              <span className="metric-value">{stats.totalUsers}</span>
              <span className="metric-label">Membres ({stats.activeToday} actifs aujourd'hui)</span>
            </div>
          </div>

          <div className="metric-card">
            <div className="metric-icon-box cyan">
              <MessageSquare size={22} />
            </div>
            <div className="metric-details">
              <span className="metric-value">{stats.totalMessages}</span>
              <span className="metric-label">Requêtes RAG ({stats.messagesToday} aujourd'hui)</span>
            </div>
          </div>

          <div className="metric-card">
            <div className="metric-icon-box success">
              <FileText size={22} />
            </div>
            <div className="metric-details">
              <span className="metric-value">{stats.documentsIndexed}</span>
              <span className="metric-label">Documents dans la base RAG</span>
            </div>
          </div>

          <div className="metric-card">
            <div className="metric-icon-box violet" style={{ color: 'var(--accent-cyan)', background: 'var(--accent-cyan-glow)' }}>
              <Activity size={22} />
            </div>
            <div className="metric-details">
              <span className="metric-value">{stats.avgResponseTime}</span>
              <span className="metric-label">Temps de réponse moyen</span>
            </div>
          </div>
        </div>
      )}

      {/* Grid of Usage Charts & Platform Health */}
      {stats && stats.usageChart && (
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '24px', marginBottom: '24px' }}>
          {/* Custom HTML Bar Chart */}
          <div className="section-card" style={{ margin: 0 }}>
            <h2 className="section-title" style={{ marginBottom: '16px' }}>Volume d'activité hebdomadaire</h2>
            <div style={{
              display: 'flex',
              height: '200px',
              alignItems: 'flex-end',
              justifyContent: 'space-between',
              padding: '0 20px',
              marginTop: '20px',
              borderBottom: '1px solid var(--border-light)'
            }}>
              {stats.usageChart.map((point, i) => {
                const maxMsg = Math.max(...stats.usageChart.map(p => p.messages));
                const heightPercent = maxMsg > 0 ? (point.messages / maxMsg) * 85 : 0;
                return (
                  <div key={i} style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    flex: 1,
                    gap: '8px'
                  }}>
                    <div style={{
                      width: '32px',
                      height: `${heightPercent}%`,
                      background: 'linear-gradient(to top, var(--accent) 0%, var(--accent-cyan) 100%)',
                      borderRadius: '4px 4px 0 0',
                      position: 'relative',
                      display: 'flex',
                      justifyContent: 'center',
                      transition: 'height 0.5s ease-out'
                    }}>
                      <span style={{
                        position: 'absolute',
                        top: '-20px',
                        fontSize: '10px',
                        fontWeight: 'bold',
                        color: 'var(--text-secondary)'
                      }}>
                        {point.messages}
                      </span>
                    </div>
                    <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{point.name}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Health Box */}
          <div className="section-card" style={{ margin: 0, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
            <h2 className="section-title" style={{ marginBottom: '12px' }}>Santé du Système</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>Uptime plateforme:</span>
                <strong style={{ color: 'var(--success)' }}>{stats.uptime}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>Note de satisfaction RAG:</span>
                <strong style={{ color: 'var(--warning)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <Gauge size={14} /> {stats.satisfaction} / 5.0
                </strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>Base vectorielle:</span>
                <strong style={{ color: 'var(--success)' }}>Opérationnelle</strong>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Audit logs registry */}
      <div className="section-card">
        <div className="section-header" style={{ marginBottom: '16px' }}>
          <h2 className="section-title">Journal d'audit & Sécurité</h2>
          
          <div className="search-box" style={{ margin: 0, padding: '8px 12px', width: '320px', borderRadius: '6px' }}>
            <input 
              type="text" 
              className="search-input"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Rechercher une action d'audit..."
              style={{ fontSize: '12.5px' }}
            />
            <Search size={14} color="var(--text-muted)" />
          </div>
        </div>

        <div className="table-container">
          {filteredLogs.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
              <ShieldAlert size={36} style={{ strokeWidth: 1, marginBottom: '8px', display: 'block', margin: '0 auto' }} />
              <span>Aucun enregistrement d'audit ne correspond à la recherche.</span>
            </div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Date / Heure</th>
                  <th>Action</th>
                  <th>Élément impacté</th>
                  <th>Par (ID Utilisateur)</th>
                  <th style={{ width: '80px', textAlign: 'center' }}>Inspecter</th>
                </tr>
              </thead>
              <tbody>
                {filteredLogs.map(log => (
                  <tr key={log.id}>
                    <td>
                      <span style={{ color: 'var(--text-secondary)', fontSize: '12.5px' }}>
                        {new Date(log.createdAt).toLocaleString()}
                      </span>
                    </td>
                    <td>
                      <span 
                        style={{
                          fontWeight: 'bold',
                          fontSize: '11px',
                          color: getActionColor(log.action),
                          textTransform: 'uppercase',
                          background: 'rgba(255,255,255,0.02)',
                          padding: '3px 8px',
                          borderRadius: '4px',
                          border: `1px solid rgba(255,255,255,0.03)`
                        }}
                      >
                        {log.action}
                      </span>
                    </td>
                    <td>
                      <span style={{ fontSize: '13px', color: 'var(--text-primary)' }}>
                        {log.entityName} {log.entityId ? `(${log.entityId.substring(0, 8)}...)` : ''}
                      </span>
                    </td>
                    <td>
                      <span style={{ fontFamily: 'monospace', fontSize: '12px', color: 'var(--text-muted)' }}>
                        {log.performedBy.substring(0, 8)}...
                      </span>
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <button 
                        className="session-delete-btn" 
                        onClick={() => setSelectedLog(log)}
                        style={{ opacity: 1, padding: '4px', color: 'var(--accent-cyan)' }}
                      >
                        <Eye size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Inspect Log details Modal */}
      {selectedLog && (
        <div className="modal-overlay">
          <div className="modal-card" style={{ maxWidth: '600px' }}>
            <div className="modal-header">
              <h2 className="section-title">Inspection de l'action d'audit</h2>
              <button className="modal-close-btn" onClick={() => setSelectedLog(null)}>
                <X size={18} />
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', fontSize: '13px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', borderBottom: '1px solid var(--border-light)', paddingBottom: '8px' }}>
                <span style={{ color: 'var(--text-muted)' }}>Identifiant Log:</span>
                <strong style={{ fontFamily: 'monospace' }}>{selectedLog.id}</strong>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', borderBottom: '1px solid var(--border-light)', paddingBottom: '8px' }}>
                <span style={{ color: 'var(--text-muted)' }}>Date / Heure:</span>
                <strong>{new Date(selectedLog.createdAt).toString()}</strong>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', borderBottom: '1px solid var(--border-light)', paddingBottom: '8px' }}>
                <span style={{ color: 'var(--text-muted)' }}>Action:</span>
                <span style={{ color: getActionColor(selectedLog.action), fontWeight: 'bold' }}>{selectedLog.action}</span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', borderBottom: '1px solid var(--border-light)', paddingBottom: '8px' }}>
                <span style={{ color: 'var(--text-muted)' }}>Acteur (ID User):</span>
                <span style={{ fontFamily: 'monospace' }}>{selectedLog.performedBy}</span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', borderBottom: '1px solid var(--border-light)', paddingBottom: '8px' }}>
                <span style={{ color: 'var(--text-muted)' }}>Entité affectée:</span>
                <span>{selectedLog.entityName} {selectedLog.entityId ? `[ID: ${selectedLog.entityId}]` : ''}</span>
              </div>

              <div>
                <span style={{ color: 'var(--text-muted)', display: 'block', marginBottom: '8px' }}>Détails de l'événement :</span>
                <div style={{
                  background: 'rgba(0,0,0,0.3)',
                  border: '1px solid var(--border-light)',
                  padding: '16px',
                  borderRadius: '6px',
                  fontFamily: 'monospace',
                  fontSize: '12px',
                  color: 'var(--text-secondary)',
                  whiteSpace: 'pre-wrap',
                  lineHeight: '1.4'
                }}>
                  {selectedLog.details}
                </div>
              </div>
            </div>

            <div className="modal-footer">
              <button className="action-btn primary" onClick={() => setSelectedLog(null)}>
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
