import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
/*

import { 
  Database, 
  Github, 
  Slack, 
  Files, 
  Trello, 
  RefreshCw, 
  X, 
  CheckCircle, 
  Plus,
  Compass,
  AlertCircle
} from 'lucide-react';
*/

import {
  Database,
  GitBranch,
  MessagesSquare,
  Files,
  KanbanSquare,
  RefreshCw,
  X,
  //CheckCircle,
  Plus,
  Compass,
  AlertCircle
} from 'lucide-react';
interface ConnectorInfo {
  id: string;
  name: string;
  type: string;
  status: 'CONNECTED' | 'DISCONNECTED' | 'SYNCING';
  docsIndexed: number;
  lastSync?: string;
  config?: string;
}

const CONNECTOR_TYPES = [
  { type: 'GOOGLE_DRIVE', label: 'Google Drive', desc: 'Indexez les documents, PDF et feuilles de calcul Google Drive.' },
  { type: 'SLACK', label: 'Slack', desc: 'Indexez les conversations publiques et messages archivés des canaux.' },
  { type: 'CONFLUENCE', label: 'Confluence', desc: 'Indexez les pages de wiki Confluence et la documentation produit.' },
  { type: 'GITHUB', label: 'GitHub', desc: 'Indexez le code source, READMEs, wikis et issues de projets.' },
  { type: 'NOTION', label: 'Notion', desc: 'Indexez les bases de données et documents Notion de votre espace.' },
  { type: 'JIRA', label: 'Jira', desc: 'Indexez les tickets, descriptions de tâches et documentations Jira.' },
  { type: 'SHAREPOINT', label: 'SharePoint', desc: 'Indexez les fichiers d\'équipe et documents stockés sur Microsoft SharePoint.' },
];

export const Connectors: React.FC = () => {
  const [connectors, setConnectors] = useState<ConnectorInfo[]>([]);
  const [, setLoading] = useState(false);
  const [selectedType, setSelectedType] = useState<string | null>(null);

  // Modal states
  const [connName, setConnName] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [url, setUrl] = useState('');

  useEffect(() => {
    loadConnectors();
  }, []);

  const loadConnectors = async () => {
    setLoading(true);
    try {
      const data = await api.getConnectors();
      setConnectors(data);
    } catch (e) {
      console.error('Failed to load connectors:', e);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenConfig = (type: string) => {
    const t = CONNECTOR_TYPES.find(item => item.type === type);
    setSelectedType(type);
    setConnName(`Intégration ${t?.label}`);
    setApiKey('');
    setUrl('');
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedType) return;

    try {
      const configObj = { apiKey, url };
      await api.createConnector({
        name: connName,
        type: selectedType,
        config: JSON.stringify(configObj)
      });
      setSelectedType(null);
      loadConnectors();
    } catch (err) {
      console.error('Failed to create connector:', err);
      alert('Erreur lors de la configuration du connecteur.');
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm('Voulez-vous supprimer ce connecteur et ses index associés ?')) {
      try {
        await api.deleteConnector(id);
        loadConnectors();
      } catch (e) {
        console.error('Failed to delete connector:', e);
      }
    }
  };

  const handleSync = async (conn: ConnectorInfo) => {
    try {
      // 1. Set state to SYNCING
      await api.updateConnector(conn.id, {
        name: conn.name,
        type: conn.type,
        status: 'SYNCING'
      });
      loadConnectors();

      // 2. Simulate sync job execution (increases docsIndexed)
      setTimeout(async () => {
        try {
          await api.updateConnector(conn.id, {
            name: conn.name,
            type: conn.type,
            status: 'CONNECTED',
            docsIndexed: conn.docsIndexed + Math.floor(Math.random() * 5) + 2,
            active: true
          });
          loadConnectors();
        } catch (ex) {
          console.error(ex);
        }
      }, 3000);

    } catch (err) {
      console.error('Sync failed:', err);
    }
  };

  const getConnectorIcon = (type: string) => {
    switch (type) {
      case 'GITHUB':
        return <GitBranch size={20} />;
      case 'SLACK':
        return <MessagesSquare size={20} color="#e01e5a" />;
      case 'GOOGLE_DRIVE':
        return <Database size={20} color="#34a853" />;
      case 'NOTION':
        return <Files size={20} color="#000" />;
      case 'CONFLUENCE':
        return <Database size={20} color="#0052cc" />;
      case 'JIRA':
        return <KanbanSquare size={20} color="#0052cc" />;
      default:
        return <Compass size={20} />;
    }
  };

  return (
    <div>
      <div className="section-card">
        <h2 className="section-title" style={{ marginBottom: '12px' }}>Intégrations disponibles</h2>
        <p style={{ fontSize: '13.5px', color: 'var(--text-secondary)', marginBottom: '24px' }}>
          Connectez vos applications d'entreprise pour synchroniser automatiquement les documents dans la base de connaissances vectorielle de l'agent.
        </p>

        <div className="connectors-grid">
          {CONNECTOR_TYPES.map(connDef => {
            const activeConn = connectors.find(c => c.type === connDef.type);
            const isConnected = !!activeConn;

            return (
              <div key={connDef.type} className="connector-card">
                <div className="connector-card-header">
                  <div className="connector-info">
                    <div className="connector-logo">
                      {getConnectorIcon(connDef.type)}
                    </div>
                    <div>
                      <div className="connector-name">{connDef.label}</div>
                      <span className="connector-meta">
                        {isConnected ? `ID: ${activeConn.id.substring(0, 8)}...` : 'Non connecté'}
                      </span>
                    </div>
                  </div>
                  {isConnected && (
                    <div>
                      {activeConn.status === 'CONNECTED' && (
                        <span className="badge success">Actif</span>
                      )}
                      {activeConn.status === 'SYNCING' && (
                        <span className="badge processing">Sync...</span>
                      )}
                      {activeConn.status === 'DISCONNECTED' && (
                        <span className="badge failed">Hors ligne</span>
                      )}
                    </div>
                  )}
                </div>

                <p style={{ fontSize: '12.5px', color: 'var(--text-secondary)', lineHeight: '1.4', flex: 1 }}>
                  {connDef.desc}
                </p>

                {isConnected && (
                  <div style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '6px',
                    padding: '10px',
                    background: 'rgba(0,0,0,0.15)',
                    borderRadius: '6px',
                    fontSize: '12px'
                  }}>
                    <div style={{ display: 'flex', justifySelf: 'stretch', justifyContent: 'space-between' }}>
                      <span style={{ color: 'var(--text-muted)' }}>Doc. Indexés:</span>
                      <strong>{activeConn.docsIndexed} documents</strong>
                    </div>
                    <div style={{ display: 'flex', justifySelf: 'stretch', justifyContent: 'space-between' }}>
                      <span style={{ color: 'var(--text-muted)' }}>Dernière Synchro:</span>
                      <strong>{activeConn.lastSync ? new Date(activeConn.lastSync).toLocaleDateString() : 'Aujourd\'hui'}</strong>
                    </div>
                  </div>
                )}

                <div className="connector-card-actions">
                  {isConnected ? (
                    <>
                      <button
                        className="action-btn"
                        onClick={() => handleSync(activeConn)}
                        disabled={activeConn.status === 'SYNCING'}
                        style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
                      >
                        <RefreshCw size={12} className={activeConn.status === 'SYNCING' ? 'spin-anim' : ''} style={{ animation: activeConn.status === 'SYNCING' ? 'spin 1.5s linear infinite' : 'none' }} />
                        Synchro
                      </button>
                      <button
                        className="action-btn"
                        onClick={() => handleDelete(activeConn.id)}
                        style={{ borderColor: 'rgba(239,68,68,0.2)', color: 'var(--error)' }}
                      >
                        Retirer
                      </button>
                    </>
                  ) : (
                    <button
                      className="action-btn primary"
                      onClick={() => handleOpenConfig(connDef.type)}
                      style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
                    >
                      <Plus size={14} />
                      Configurer
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Config Form Modal */}
      {selectedType && (
        <div className="modal-overlay">
          <div className="modal-card">
            <div className="modal-header">
              <h2 className="section-title">
                Connecter {CONNECTOR_TYPES.find(c => c.type === selectedType)?.label}
              </h2>
              <button className="modal-close-btn" onClick={() => setSelectedType(null)}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreate}>
              <div className="form-group">
                <label className="form-label">Nom de l'intégration</label>
                <input
                  type="text"
                  className="form-input"
                  value={connName}
                  onChange={(e) => setConnName(e.target.value)}
                  placeholder="Ex: Drive Général Orbyte"
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Adresse URL du service (Workspace/URL)</label>
                <input
                  type="text"
                  className="form-input"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="Ex: https://orbyte-corp.slack.com"
                />
              </div>

              <div className="form-group">
                <label className="form-label">Clé API / Jeton d'accès sécurisé</label>
                <input
                  type="password"
                  className="form-input"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder="••••••••••••••••"
                  required
                />
              </div>

              <div style={{
                display: 'flex',
                gap: '8px',
                alignItems: 'center',
                background: 'rgba(245,158,11,0.06)',
                border: '1px solid rgba(245,158,11,0.15)',
                color: 'var(--warning)',
                padding: '10px',
                borderRadius: '6px',
                fontSize: '11.5px',
                lineHeight: '1.4',
                marginTop: '12px'
              }}>
                <AlertCircle size={16} style={{ flexShrink: 0 }} />
                <span>Les jetons d'accès et clés d'intégration sont chiffrés au repos dans la base de données.</span>
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="action-btn"
                  onClick={() => setSelectedType(null)}
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="action-btn primary"
                >
                  Activer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
