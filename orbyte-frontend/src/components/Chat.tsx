import React, { useState, useEffect, useRef } from 'react';
import type { UserInfo } from '../services/api';
import { api, BASE_URL } from '../services/api';
import { 
  Plus, 
  Trash2, 
  Send, 
  Bot, 
  ChevronDown, 
  ChevronUp, 
  MessageSquare,
  Sparkles,
  Link
} from 'lucide-react';

interface ChatProps {
  user: UserInfo;
}

interface ChatSession {
  id: string;
  title: string;
  agentId?: string;
  lastMessage?: string;
}

interface SourceInfo {
  label: string;
  url: string;
}

interface ChatMessage {
  id: string;
  role: string;
  content: string;
  timestamp: string;
  thinking?: string;
  thinkingUrl?: string;
  sources?: SourceInfo[];
}

export const Chat: React.FC<ChatProps> = ({ user }) => {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeSession, setActiveSession] = useState<ChatSession | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [agents, setAgents] = useState<any[]>([]);
  const [selectedAgentId, setSelectedAgentId] = useState<string>('');
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  
  // Keep track of which messages have their thinking accordion expanded
  const [expandedThinking, setExpandedThinking] = useState<{ [key: string]: boolean }>({});

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Load chat sessions and agents on mount
  useEffect(() => {
    loadSessions();
    loadAgents();
  }, []);

  // Fetch messages when active session changes
  useEffect(() => {
    if (activeSession) {
      loadMessages(activeSession.id);
    } else {
      setMessages([]);
    }
  }, [activeSession]);

  // Scroll to bottom when messages update
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const loadSessions = async () => {
    try {
      const data = await api.getChatSessions();
      setSessions(data);
      if (data.length > 0 && !activeSession) {
        setActiveSession(data[0]);
      }
    } catch (e) {
      console.error('Failed to load chat sessions:', e);
    }
  };

  const loadAgents = async () => {
    try {
      const data = await api.getAgents();
      setAgents(data);
      if (data.length > 0) {
        // Find default agent
        const defAgent = data.find((a: any) => a.default || a.isDefault);
        if (defAgent) {
          setSelectedAgentId(defAgent.id);
        } else {
          setSelectedAgentId(data[0].id);
        }
      }
    } catch (e) {
      console.error('Failed to load agents:', e);
    }
  };

  const loadMessages = async (sessionId: string) => {
    try {
      const data = await api.getChatMessages(sessionId);
      // Map sources JSON string lists back to SourceInfo arrays if needed
      const mapped = data.map((msg: any) => {
        let parsedSources: SourceInfo[] = [];
        if (msg.sources) {
          // If sources is an array, check if it contains a serialized string
          if (Array.isArray(msg.sources) && msg.sources.length > 0) {
            try {
              // Sometimes it is [ " [ { 'label': 'x', 'url': 'y' } ] " ]
              const raw = msg.sources[0];
              if (typeof raw === 'string') {
                parsedSources = JSON.parse(raw);
              } else {
                parsedSources = msg.sources;
              }
            } catch (e) {
              console.error('Failed to parse sources JSON:', e);
            }
          }
        }
        return {
          id: msg.id,
          role: msg.role,
          content: msg.content,
          timestamp: msg.timestamp,
          thinking: msg.thinking,
          thinkingUrl: msg.thinkingUrl,
          sources: parsedSources,
        };
      });
      setMessages(mapped);
    } catch (e) {
      console.error('Failed to load chat messages:', e);
    }
  };

  const handleCreateSession = async () => {
    try {
      const newSession = await api.createChatSession(user.id, selectedAgentId || undefined);
      await loadSessions();
      setActiveSession(newSession);
    } catch (e) {
      console.error('Failed to create session:', e);
    }
  };

  const handleDeleteSession = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation(); // Avoid selecting the deleted item
    if (confirm('Voulez-vous supprimer cette conversation ?')) {
      try {
        await api.deleteChatSession(id);
        if (activeSession?.id === id) {
          setActiveSession(null);
        }
        await loadSessions();
      } catch (e) {
        console.error('Failed to delete session:', e);
      }
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loading || !activeSession) return;

    const queryText = input;
    setInput('');
    setLoading(true);

    // Optimistically add user message to interface
    const userMsgId = Math.random().toString();
    setMessages(prev => [...prev, {
      id: userMsgId,
      role: 'USER',
      content: queryText,
      timestamp: new Date().toISOString()
    }]);

    try {
      await api.queryChat(activeSession.id, user.id, queryText, selectedAgentId || undefined);
      // Reload session list and load messages
      await loadSessions();
      await loadMessages(activeSession.id);
    } catch (err) {
      console.error('Failed to query agent:', err);
      // Append an error message from assistant
      setMessages(prev => [...prev, {
        id: Math.random().toString(),
        role: 'ASSISTANT',
        content: 'Désolé, une erreur est survenue lors du traitement de votre demande.',
        timestamp: new Date().toISOString(),
        thinking: 'Erreur réseau ou service backend inaccessible.'
      }]);
    } finally {
      setLoading(false);
    }
  };

  const toggleThinking = (msgId: string) => {
    setExpandedThinking(prev => ({
      ...prev,
      [msgId]: !prev[msgId]
    }));
  };

  // Custom regex markdown parser
  const renderMarkdown = (text: string) => {
    if (!text) return null;
    
    // Split into paragraphs or line blocks
    const lines = text.split('\n');
    let listItems: string[] = [];
    const elements: React.ReactNode[] = [];

    const flushList = (key: number) => {
      if (listItems.length > 0) {
        elements.push(
          <ul key={`list-${key}`} style={{ marginLeft: '24px', marginBottom: '14px', listStyleType: 'disc' }}>
            {listItems.map((item, idx) => (
              <li key={idx} dangerouslySetInnerHTML={{ __html: formatInlineMarkdown(item) }} style={{ marginBottom: '6px' }} />
            ))}
          </ul>
        );
        listItems = [];
      }
    };

    lines.forEach((line, index) => {
      const trimmed = line.trim();
      
      // Match lists
      if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
        listItems.push(trimmed.substring(2));
        return;
      } else {
        flushList(index);
      }

      // Match Headers
      if (trimmed.startsWith('### ')) {
        elements.push(<h3 key={index} style={{ color: 'var(--accent-cyan)', fontSize: '15px', marginTop: '16px', marginBottom: '8px', fontWeight: 'bold' }}>{trimmed.substring(4)}</h3>);
      } else if (trimmed.startsWith('## ')) {
        elements.push(<h2 key={index} style={{ color: 'var(--accent-cyan)', fontSize: '18px', marginTop: '20px', marginBottom: '10px', fontWeight: 'bold' }}>{trimmed.substring(3)}</h2>);
      } else if (trimmed.startsWith('# ')) {
        elements.push(<h1 key={index} style={{ color: '#fff', fontSize: '22px', marginTop: '24px', marginBottom: '12px', fontWeight: 'bold' }}>{trimmed.substring(2)}</h1>);
      } else if (trimmed === '') {
        // Empty space
      } else {
        // Standard paragraph
        elements.push(
          <p key={index} dangerouslySetInnerHTML={{ __html: formatInlineMarkdown(line) }} style={{ marginBottom: '12px', wordBreak: 'break-word' }} />
        );
      }
    });

    // Final flush
    flushList(lines.length);

    return <div>{elements}</div>;
  };

  // Convert **bold** and [link](url)
  const formatInlineMarkdown = (text: string): string => {
    let html = text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

    // Bold **text**
    html = html.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    
    // Inline code `code`
    html = html.replace(/`(.*?)`/g, '<code style="background: rgba(0,0,0,0.3); padding: 2px 5px; border-radius: 4px; font-family: monospace; color: var(--accent-light);">$1</code>');

    // Link [label](url)
    html = html.replace(/\[(.*?)\]\((.*?)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer" style="color: var(--accent-cyan); text-decoration: underline; font-weight: 500;">$1</a>');

    // Handle customized inline images/previews [LOGO_PREVIEW]
    if (html.includes('[LOGO_PREVIEW]')) {
      html = html.replace('[LOGO_PREVIEW]', `<div style="display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 20px; margin: 12px 0; background: rgba(0, 0, 0, 0.4); border-radius: 12px; border: 1px solid var(--border-light); gap: 12px;">
        <span style="font-family: 'Outfit'; font-size: 24px; font-weight: 800; color: #fff; letter-spacing: 0.05em; background: linear-gradient(135deg, #a78bfa 0%, #06b6d4 100%); -webkit-background-clip: text; -webkit-text-fill-color: transparent;">ORBYTE AI</span>
        <span style="font-size: 11px; color: var(--text-muted);">Aperçu du Logo de la Marque</span>
      </div>`);
    }

    return html;
  };

  const getAgentName = (agentId?: string) => {
    const agent = agents.find(a => a.id === agentId);
    return agent ? agent.name : 'Agent Système';
  };

  return (
    <div className="chat-layout">
      {/* Sessions History side panel */}
      <div className="chat-history-sidebar">
        <div className="new-chat-btn-wrapper">
          <button className="new-chat-btn" onClick={handleCreateSession}>
            <Plus size={16} />
            <span>Nouvelle conversation</span>
          </button>
        </div>

        <div className="sessions-list">
          {sessions.length === 0 ? (
            <div style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: '13px', marginTop: '24px' }}>
              Aucun historique
            </div>
          ) : (
            sessions.map(s => (
              <div 
                key={s.id} 
                className={`session-item ${activeSession?.id === s.id ? 'active' : ''}`}
                onClick={() => setActiveSession(s)}
              >
                <div className="session-details">
                  <MessageSquare size={14} style={{ flexShrink: 0 }} />
                  <span className="session-title">{s.title}</span>
                </div>
                <button className="session-delete-btn" onClick={(e) => handleDeleteSession(s.id, e)}>
                  <Trash2 size={13} />
                </button>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Main chat window */}
      <div className="chat-window">
        {/* Top agent selector bar */}
        <div className="chat-agent-bar">
          <div className="agent-selector-wrapper">
            <div className="agent-avatar-icon">
              <Bot size={18} />
            </div>
            <select 
              className="agent-select"
              value={selectedAgentId}
              onChange={(e) => setSelectedAgentId(e.target.value)}
            >
              {agents.map(a => (
                <option key={a.id} value={a.id}>
                  {a.name} ({a.model})
                </option>
              ))}
            </select>
          </div>

          <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
            Canal sécurisé • {user.department}
          </div>
        </div>

        {/* Message logs */}
        <div className="chat-messages-container">
          {!activeSession ? (
            <div className="chat-placeholder">
              <Sparkles size={48} className="placeholder-icon" style={{ strokeWidth: 1 }} />
              <h2 style={{ fontSize: '18px', color: 'var(--text-primary)' }}>Bienvenue dans Orbyte Chat</h2>
              <p style={{ maxWidth: '360px', fontSize: '13.5px', color: 'var(--text-secondary)' }}>
                Pour démarrer, cliquez sur le bouton "Nouvelle conversation" dans le panneau latéral gauche ou sélectionnez un Agent de réponse.
              </p>
            </div>
          ) : messages.length === 0 ? (
            <div className="chat-placeholder">
              <Sparkles size={48} className="placeholder-icon" style={{ strokeWidth: 1 }} />
              <h2 style={{ fontSize: '18px', color: 'var(--text-primary)' }}>Début de la conversation</h2>
              <p style={{ maxWidth: '360px', fontSize: '13.5px', color: 'var(--text-secondary)' }}>
                Posez une question sur les politiques de l'entreprise (télétravail, wifi, quitus, logo, etc.) pour interroger le contexte RAG.
              </p>
            </div>
          ) : (
            messages.map(msg => (
              <div key={msg.id} className={`message-bubble-wrapper ${msg.role === 'USER' ? 'user' : 'assistant'}`}>
                <div className={`message-avatar ${msg.role === 'USER' ? 'user' : 'assistant'}`}>
                  {msg.role === 'USER' ? 'U' : <Bot size={18} />}
                </div>
                <div>
                  <div className="message-bubble">
                    {renderMarkdown(msg.content)}

                    {/* Thinking Process details */}
                    {msg.role === 'ASSISTANT' && msg.thinking && (
                      <div className="thinking-accordion">
                        <div className="thinking-header" onClick={() => toggleThinking(msg.id)}>
                          <span className="thinking-title">
                            <Sparkles size={13} color="var(--accent-light)" />
                            Trace de raisonnement de l'agent
                          </span>
                          <span className="thinking-latency">
                            {expandedThinking[msg.id] ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                          </span>
                        </div>
                        {expandedThinking[msg.id] && (
                          <div className="thinking-content">
                            <div>{msg.thinking}</div>
                            {msg.thinkingUrl && (
                              <a href={msg.thinkingUrl} target="_blank" rel="noopener noreferrer" className="thinking-source-link">
                                <Link size={11} />
                                Document de référence sémantique
                              </a>
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Document sources */}
                    {msg.role === 'ASSISTANT' && msg.sources && msg.sources.length > 0 && (
                      <div className="message-sources">
                        <div className="sources-label">Sources & références :</div>
                        <div className="sources-list">
                          {msg.sources.map((src, i) => (
                            <a 
                              key={i} 
                              href={src.url.startsWith('http') ? src.url : `${BASE_URL.replace(/\/api\/v1\/?$/, '')}${src.url}`} 
                              target="_blank" 
                              rel="noopener noreferrer" 
                              className="source-badge"
                            >
                              <Link size={11} />
                              <span>{src.label}</span>
                            </a>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input form */}
        {activeSession && (
          <div className="chat-input-container">
            <form onSubmit={handleSend} className="chat-input-form">
              <input
                type="text"
                className="chat-textarea"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={`Demandez à ${getAgentName(activeSession?.agentId)}...`}
                disabled={loading}
              />
              <button 
                type="submit" 
                className="chat-send-btn" 
                disabled={loading || !input.trim()}
              >
                <Send size={16} />
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};
