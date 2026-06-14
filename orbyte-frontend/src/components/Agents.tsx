import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { 
  Bot, 
  Plus, 
  Trash2, 
  Save, 
  FileText, 
  Info,
  CheckCircle,
  XCircle
} from 'lucide-react';

interface AgentInfo {
  id: string;
  name: string;
  description: string;
  icon?: string;
  category?: string;
  systemPrompt: string;
  model: string;
  active: boolean;
  isDefault?: boolean;
}

export const Agents: React.FC = () => {
  const [agents, setAgents] = useState<AgentInfo[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedAgent, setSelectedAgent] = useState<AgentInfo | null>(null);

  // Form states
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [model, setModel] = useState('llama-3.1-70b');
  const [systemPrompt, setSystemPrompt] = useState('');
  const [active, setActive] = useState(true);

  useEffect(() => {
    loadAgents();
  }, []);

  const loadAgents = async () => {
    setLoading(true);
    try {
      const data = await api.getAgents();
      setAgents(data);
      if (data.length > 0) {
        selectAgent(data[0]);
      }
    } catch (e) {
      console.error('Failed to load agents:', e);
    } finally {
      setLoading(false);
    }
  };

  const selectAgent = (agent: AgentInfo) => {
    setSelectedAgent(agent);
    setName(agent.name);
    setDescription(agent.description);
    setModel(agent.model);
    setSystemPrompt(agent.systemPrompt);
    setActive(agent.active);
  };

  const handleStartNew = () => {
    setSelectedAgent(null);
    setName('Nouvel Agent IA');
    setDescription('Description de la mission de l\'agent.');
    setModel('llama-3.1-70b');
    setSystemPrompt('Vous êtes un assistant IA spécialisé dans... Votre but est de répondre de façon claire et concise en vous basant uniquement sur le contexte fourni.');
    setActive(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const payload = { name, description, model, systemPrompt, active };
      
      if (selectedAgent) {
        // Update
        await api.updateAgent(selectedAgent.id, payload);
        await loadAgents();
        // Keep selection
        const refreshed = agents.find(a => a.id === selectedAgent.id);
        if (refreshed) selectAgent({ ...refreshed, ...payload });
      } else {
        // Create
        const created = await api.createAgent(payload);
        await loadAgents();
        selectAgent(created);
      }
      alert('Agent sauvegardé avec succès !');
    } catch (err) {
      console.error('Failed to save agent:', err);
      alert('Erreur lors de la sauvegarde de l\'agent.');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation(); // Avoid triggering selection
    if (confirm('Voulez-vous supprimer cet agent définitivement ?')) {
      try {
        await api.deleteAgent(id);
        setSelectedAgent(null);
        loadAgents();
      } catch (ex) {
        console.error('Failed to delete agent:', ex);
      }
    }
  };

  return (
    <div className="agent-form-container">
      {/* Sidebar List */}
      <div className="agents-list-side">
        <button 
          className="new-chat-btn" 
          onClick={handleStartNew}
          style={{ marginBottom: '12px' }}
        >
          <Plus size={16} />
          <span>Nouvel Agent</span>
        </button>

        {agents.map(a => (
          <div 
            key={a.id} 
            className={`agent-item-card ${selectedAgent?.id === a.id ? 'active' : ''}`}
            onClick={() => selectAgent(a)}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div className="agent-avatar-icon" style={{ background: selectedAgent?.id === a.id ? 'var(--accent)' : 'var(--bg-tertiary)', color: '#fff' }}>
                <Bot size={16} />
              </div>
              <div>
                <div className="agent-item-card-title">{a.name}</div>
                <div className="agent-item-card-desc">{a.model}</div>
              </div>
            </div>
            {!a.isDefault && (
              <button 
                className="session-delete-btn" 
                onClick={(e) => handleDelete(a.id, e)}
                style={{ opacity: 1, padding: '4px' }}
              >
                <Trash2 size={13} />
              </button>
            )}
          </div>
        ))}
      </div>

      {/* Editor Form */}
      <div className="section-card" style={{ margin: 0 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', borderBottom: '1px solid var(--border-light)', paddingBottom: '16px' }}>
          <div>
            <h2 className="section-title">{selectedAgent ? 'Modifier l\'Agent IA' : 'Créer un Agent IA'}</h2>
            <span style={{ fontSize: '12.5px', color: 'var(--text-muted)' }}>
              {selectedAgent ? `ID: ${selectedAgent.id}` : 'Nouvel enregistrement'}
            </span>
          </div>
          <div>
            {active ? (
              <span className="badge success" style={{ padding: '6px 12px' }}><CheckCircle size={12} style={{ marginRight: '4px' }} /> Actif</span>
            ) : (
              <span className="badge failed" style={{ padding: '6px 12px' }}><XCircle size={12} style={{ marginRight: '4px' }} /> Inactif</span>
            )}
          </div>
        </div>

        <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div className="form-group">
            <label className="form-label">Nom de l'Agent</label>
            <input 
              type="text" 
              className="form-input" 
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex: Assistant Juridique RH"
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Mission / Courte description</label>
            <input 
              type="text" 
              className="form-input" 
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ex: Répond aux questions sur les contrats et conventions collectives."
              required
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div className="form-group">
              <label className="form-label">Modèle LLM affecté</label>
              <select 
                className="form-input" 
                value={model}
                onChange={(e) => setModel(e.target.value)}
                style={{ background: 'var(--bg-primary)', cursor: 'pointer' }}
              >
                <option value="llama-3.1-8b">Llama 3.1 8B (Local)</option>
                <option value="llama-3.1-70b">Llama 3.1 70B (Serveur Dédié)</option>
                <option value="gpt-4o">GPT-4o (OpenAI Cloud)</option>
                <option value="claude-3-5-sonnet">Claude 3.5 Sonnet (Anthropic)</option>
                <option value="mistral-nemo">Mistral Nemo 12B</option>
              </select>
            </div>

            <div className="form-group" style={{ justifyContent: 'center', margin: 0 }}>
              <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', height: '100%', marginTop: '20px' }}>
                <input 
                  type="checkbox" 
                  checked={active}
                  onChange={(e) => setActive(e.target.checked)}
                  style={{ width: '18px', height: '18px', accentColor: 'var(--accent)' }}
                />
                <span style={{ fontSize: '14px', color: 'var(--text-primary)' }}>Activer cet Agent</span>
              </label>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">
              <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <FileText size={14} color="var(--accent-cyan)" /> Prompt Système de l'Agent (Instruction de base)
              </span>
            </label>
            <textarea 
              className="form-input"
              value={systemPrompt}
              onChange={(e) => setSystemPrompt(e.target.value)}
              rows={8}
              placeholder="Saisissez les instructions de persona, le ton et les contraintes à respecter par l'agent..."
              required
              style={{ resize: 'vertical', lineHeight: '1.5', fontFamily: 'monospace', fontSize: '13px' }}
            />
          </div>

          <div style={{
            display: 'flex',
            gap: '10px',
            background: 'rgba(6, 182, 212, 0.05)',
            border: '1px solid rgba(6, 182, 212, 0.15)',
            color: 'var(--accent-cyan)',
            padding: '12px',
            borderRadius: '8px',
            fontSize: '12px',
            lineHeight: '1.5'
          }}>
            <Info size={18} style={{ flexShrink: 0 }} />
            <span>
              <strong>Astuce de Prompting :</strong> Plus vous spécifiez les rôles et le comportement à adopter ("soyez poli", "ne citez pas de documents confidentiels"), plus les réponses sémantiques de l'agent seront alignées et fiables.
            </span>
          </div>

          <button 
            type="submit" 
            className="login-btn"
            disabled={loading}
            style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', width: 'auto', alignSelf: 'flex-end', padding: '12px 24px' }}
          >
            <Save size={16} />
            <span>{loading ? 'Sauvegarde...' : 'Sauvegarder l\'Agent'}</span>
          </button>
        </form>
      </div>
    </div>
  );
};
