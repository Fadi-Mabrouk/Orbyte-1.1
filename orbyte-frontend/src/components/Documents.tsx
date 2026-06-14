import React, { useState, useEffect, useRef } from 'react';
import { api } from '../services/api';
import { 
  Upload, 
  FileText, 
  Trash2, 
  RefreshCw, 
  Lock, 
  CheckCircle, 
  Clock, 
  XCircle,
  Database
} from 'lucide-react';

interface DocumentInfo {
  id: string;
  title: string;
  source: string;
  status: string;
  connectorId?: string;
  createdAt?: string;
}

export const Documents: React.FC = () => {
  const [documents, setDocuments] = useState<DocumentInfo[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<{ [key: string]: string }>({});
  const [selectedRoles, setSelectedRoles] = useState<string[]>(['ROLE_USER']);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    loadDocuments();
  }, []);

  // Poll status of running upload jobs
  useEffect(() => {
    const activeJobs = Object.keys(uploadProgress).filter(
      jobId => uploadProgress[jobId] === 'PROCESSING'
    );

    if (activeJobs.length === 0) return;

    const interval = setInterval(async () => {
      for (const jobId of activeJobs) {
        try {
          const res = await api.getUploadStatus(jobId);
          if (res.status === 'COMPLETED' || res.status === 'FAILED') {
            setUploadProgress(prev => ({
              ...prev,
              [jobId]: res.status
            }));
            loadDocuments(); // Refresh document list
          }
        } catch (e) {
          console.error('Failed to poll status for job:', jobId, e);
        }
      }
    }, 2000);

    return () => clearInterval(interval);
  }, [uploadProgress]);

  const loadDocuments = async () => {
    setLoading(true);
    try {
      const data = await api.getDocuments();
      setDocuments(data);
    } catch (e) {
      console.error('Failed to load documents:', e);
    } finally {
      setLoading(false);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      uploadFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      uploadFile(e.target.files[0]);
    }
  };

  const uploadFile = async (file: File) => {
    // Validate file extensions
    const ext = file.name.split('.').pop()?.toLowerCase();
    if (!['pdf', 'docx', 'txt'].includes(ext || '')) {
      alert('Seuls les formats PDF, DOCX et TXT sont supportés.');
      return;
    }

    try {
      // Execute document upload
      const res = await api.uploadDocument(file, selectedRoles);
      
      // Add job ID to tracking state
      setUploadProgress(prev => ({
        ...prev,
        [res.jobId]: 'PROCESSING'
      }));

      // Instant refresh list (document will show as PROCESSING status)
      loadDocuments();
    } catch (e: any) {
      console.error(e);
      alert(`Erreur d'envoi du document: ${e.message}`);
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm('Voulez-vous supprimer ce document de la base de connaissances RAG ?')) {
      try {
        await api.deleteDocument(id);
        loadDocuments();
      } catch (e) {
        console.error('Failed to delete document:', e);
      }
    }
  };

  const handleRoleToggle = (role: string) => {
    setSelectedRoles(prev => 
      prev.includes(role) 
        ? prev.filter(r => r !== role) 
        : [...prev, role]
    );
  };

  const getStatusBadge = (status: string) => {
    switch (status.toUpperCase()) {
      case 'INDEXED':
      case 'COMPLETED':
        return <span className="badge success"><CheckCircle size={10} style={{ marginRight: '4px' }} /> Indexé</span>;
      case 'PROCESSING':
        return <span className="badge processing"><Clock size={10} style={{ marginRight: '4px' }} /> En cours...</span>;
      case 'FAILED':
        return <span className="badge failed"><XCircle size={10} style={{ marginRight: '4px' }} /> Échoué</span>;
      default:
        return <span className="badge" style={{ background: 'var(--bg-tertiary)' }}>{status}</span>;
    }
  };

  const getSourceIcon = (source: string) => {
    if (source.toLowerCase().endsWith('.pdf')) {
      return <FileText size={16} color="#ef4444" />;
    } else if (source.toLowerCase().endsWith('.docx')) {
      return <FileText size={16} color="#3b82f6" />;
    } else {
      return <FileText size={16} color="var(--accent-cyan)" />;
    }
  };

  return (
    <div>
      {/* Upload settings & Dropzone */}
      <div className="section-card">
        <h2 className="section-title" style={{ marginBottom: '16px' }}>Ajouter un nouveau document</h2>
        
        {/* RBAC settings for target file */}
        <div style={{ marginBottom: '20px', padding: '16px', background: 'rgba(0,0,0,0.15)', borderRadius: '8px', border: '1px solid var(--border-light)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', fontWeight: 'bold', color: 'var(--text-primary)', marginBottom: '12px' }}>
            <Lock size={14} color="var(--accent)" />
            <span>Sécurité & Rôles d'accès autorisés (RBAC)</span>
          </div>
          <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap' }}>
            {['ROLE_ADMIN', 'ROLE_USER', 'ROLE_CURATOR'].map(role => (
              <label key={role} style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '13px', color: 'var(--text-secondary)' }}>
                <input 
                  type="checkbox" 
                  checked={selectedRoles.includes(role)} 
                  onChange={() => handleRoleToggle(role)}
                  style={{ accentColor: 'var(--accent)' }}
                />
                <span>{role.replace('ROLE_', '')}</span>
              </label>
            ))}
          </div>
          <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '8px' }}>
            Seuls les utilisateurs possédant les rôles cochés pourront interroger ou retrouver ce document dans les requêtes RAG.
          </div>
        </div>

        {/* Drag-and-drop dropzone */}
        <div 
          className="upload-dropzone"
          onDragOver={handleDragOver}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
        >
          <input 
            type="file" 
            ref={fileInputRef} 
            style={{ display: 'none' }} 
            onChange={handleFileChange}
            accept=".pdf,.docx,.txt"
          />
          <Upload size={32} className="upload-icon" />
          <p className="upload-text">Glissez-déposez votre fichier ici, ou <strong>parcourez vos dossiers</strong></p>
          <p className="upload-hint">Supporte les formats PDF, DOCX, TXT. (Max 15 Mo)</p>
        </div>

        {/* Displaying actively running jobs */}
        {Object.keys(uploadProgress).length > 0 && (
          <div style={{ marginTop: '20px' }}>
            <h3 style={{ fontSize: '13px', fontWeight: 'bold', color: 'var(--text-secondary)', marginBottom: '8px' }}>Suivi des chargements :</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {Object.keys(uploadProgress).map(jobId => (
                <div 
                  key={jobId}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '10px 14px',
                    background: 'var(--bg-secondary)',
                    borderRadius: '6px',
                    border: '1px solid var(--border-light)',
                    fontSize: '12.5px'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    <Database size={14} color="var(--accent-cyan)" />
                    <span style={{ fontFamily: 'monospace', color: 'var(--text-muted)' }}>Job ID: {jobId.substring(0, 8)}...</span>
                  </div>
                  <div>{getStatusBadge(uploadProgress[jobId])}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Documents registry */}
      <div className="section-card">
        <div className="section-header">
          <h2 className="section-title">Documents indexés</h2>
          <button className="logout-btn" onClick={loadDocuments} disabled={loading} style={{ padding: '6px 12px', borderColor: 'var(--border-light)', color: 'var(--text-secondary)' }}>
            <RefreshCw size={14} className={loading ? 'spin-anim' : ''} style={{ animation: loading ? 'spin 1.5s linear infinite' : 'none' }} />
            <span style={{ fontSize: '12px' }}>Rafraîchir</span>
          </button>
        </div>

        <div className="table-container">
          {documents.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
              <FileText size={40} style={{ strokeWidth: 1, marginBottom: '12px', display: 'block', margin: '0 auto' }} />
              <span>Aucun document indexé pour le moment.</span>
            </div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Titre du Document</th>
                  <th>Source / Canal</th>
                  <th>Date d'Indexation</th>
                  <th>Statut RAG</th>
                  <th style={{ width: '80px', textAlign: 'center' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {documents.map(doc => (
                  <tr key={doc.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontWeight: 500 }}>
                        {getSourceIcon(doc.title)}
                        <span>{doc.title}</span>
                      </div>
                    </td>
                    <td>
                      <span style={{ color: 'var(--text-secondary)', fontSize: '13px' }}>
                        {doc.connectorId ? 'Intégration Connecteur' : 'Import Manuel'}
                      </span>
                    </td>
                    <td>
                      <span style={{ color: 'var(--text-muted)', fontSize: '13px' }}>
                        {doc.createdAt ? new Date(doc.createdAt).toLocaleDateString() : 'N/A'}
                      </span>
                    </td>
                    <td>{getStatusBadge(doc.status)}</td>
                    <td style={{ textAlign: 'center' }}>
                      <button 
                        className="session-delete-btn" 
                        onClick={() => handleDelete(doc.id)}
                        style={{ opacity: 1, padding: '4px' }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};
