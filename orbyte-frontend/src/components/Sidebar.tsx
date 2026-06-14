import React from 'react';
import { 
  MessageSquare, 
  FileText, 
  Link2, 
  Bot, 
  Search, 
  ShieldCheck, 
  Terminal, 
  User as UserIcon,
  Crown
} from 'lucide-react';
import type { UserInfo } from '../services/api';

interface SidebarProps {
  currentTab: string;
  setTab: (tab: string) => void;
  user: UserInfo;
}

export const Sidebar: React.FC<SidebarProps> = ({ currentTab, setTab, user }) => {
  const isAdmin = user.role === 'ADMIN';

  return (
    <aside className="sidebar-container">
      <div className="sidebar-brand">
        <div className="brand-icon-wrapper">
          <Terminal size={26} />
        </div>
        <span>Orbyte</span>
      </div>

      <nav className="sidebar-menu">
        <button 
          className={`sidebar-link ${currentTab === 'chat' ? 'active' : ''}`}
          onClick={() => setTab('chat')}
        >
          <MessageSquare size={18} />
          <span>Conversations</span>
        </button>

        <button 
          className={`sidebar-link ${currentTab === 'documents' ? 'active' : ''}`}
          onClick={() => setTab('documents')}
        >
          <FileText size={18} />
          <span>Documents</span>
        </button>

        <button 
          className={`sidebar-link ${currentTab === 'connectors' ? 'active' : ''}`}
          onClick={() => setTab('connectors')}
        >
          <Link2 size={18} />
          <span>Connecteurs</span>
        </button>

        <button 
          className={`sidebar-link ${currentTab === 'agents' ? 'active' : ''}`}
          onClick={() => setTab('agents')}
        >
          <Bot size={18} />
          <span>Agents IA</span>
        </button>

        <button 
          className={`sidebar-link ${currentTab === 'search' ? 'active' : ''}`}
          onClick={() => setTab('search')}
        >
          <Search size={18} />
          <span>Recherche Globale</span>
        </button>

        {isAdmin && (
          <button 
            className={`sidebar-link ${currentTab === 'admin' ? 'active' : ''}`}
            onClick={() => setTab('admin')}
            style={{ marginTop: 'auto', paddingTop: '12px', borderTop: '1px solid var(--border-light)' }}
          >
            <ShieldCheck size={18} color="var(--accent-light)" />
            <span style={{ color: 'var(--accent-light)' }}>Console Admin</span>
          </button>
        )}
      </nav>

      <div className="sidebar-footer">
        <div className="user-profile-widget">
          <div className="user-avatar">
            {user.fullName.substring(0, 2).toUpperCase()}
          </div>
          <div className="user-info">
            <div className="user-name">{user.fullName}</div>
            <div className="user-role-badge">
              {isAdmin ? (
                <>
                  <Crown size={10} color="var(--warning)" />
                  <span>Admin ({user.department})</span>
                </>
              ) : (
                <>
                  <UserIcon size={10} />
                  <span>Utilisateur ({user.department})</span>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
};
