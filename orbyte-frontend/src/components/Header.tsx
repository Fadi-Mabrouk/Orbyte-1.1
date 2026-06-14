import React from 'react';
import { LogOut } from 'lucide-react';
import { api } from '../services/api';

interface HeaderProps {
  currentTab: string;
  onLogout: () => void;
}

export const Header: React.FC<HeaderProps> = ({ currentTab, onLogout }) => {
  const getTabTitle = () => {
    switch (currentTab) {
      case 'chat':
        return 'Assistant RAG & Chatbots';
      case 'documents':
        return 'Explorateur de Documents & Indexation';
      case 'connectors':
        return 'Sources de Données & Connecteurs';
      case 'agents':
        return 'Gestion des Agents Personnalisés';
      case 'search':
        return 'Moteur de Recherche Cognitive';
      case 'admin':
        return 'Console Administration & Audits';
      default:
        return 'Tableau de bord';
    }
  };

  const handleLogout = async () => {
    try {
      await api.logout();
    } catch (e) {
      console.error(e);
    }
    onLogout();
  };

  return (
    <header className="header-container">
      <div className="header-title-area">
        <h1 className="header-title">{getTabTitle()}</h1>
      </div>

      <div className="header-actions">
        <button className="logout-btn" onClick={handleLogout}>
          <LogOut size={16} />
          <span>Déconnexion</span>
        </button>
      </div>
    </header>
  );
};
