import { useState, useEffect } from 'react';
import { Login } from './components/Login';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { Chat } from './components/Chat';
import { Documents } from './components/Documents';
import { Connectors } from './components/Connectors';
import { Agents } from './components/Agents';
import { Search } from './components/Search';
import { AdminDashboard } from './components/AdminDashboard';
import { api } from './services/api';
import type { UserInfo } from './services/api';
import './App.css';

function App() {
  const [user, setUser] = useState<UserInfo | null>(null);
  const [tab, setTab] = useState('chat');
  const [initialized, setInitialized] = useState(false);

  // Restore user session on mount
  useEffect(() => {
    const restoreSession = async () => {
      try {
        const currentUser = await api.getMe();
        setUser(currentUser);
      } catch (e) {
        console.log('No active session found or credentials expired.');
      } finally {
        setInitialized(true);
      }
    };

    restoreSession();

    // Listen to global auth failures (e.g. 401 response from api)
    const handleAuthFailed = () => {
      setUser(null);
    };

    window.addEventListener('auth-failed', handleAuthFailed);
    return () => window.removeEventListener('auth-failed', handleAuthFailed);
  }, []);

  const handleLoginSuccess = (loggedInUser: UserInfo) => {
    setUser(loggedInUser);
    setTab('chat');
  };

  const handleLogout = () => {
    setUser(null);
  };

  if (!initialized) {
    return (
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        height: '100vh',
        width: '100vw',
        backgroundColor: 'var(--bg-primary)',
        color: 'var(--text-secondary)'
      }}>
        <span>Initialisation de l'espace Orbyte...</span>
      </div>
    );
  }

  // If not authenticated, force Login screen
  if (!user) {
    return <Login onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <div className="app-layout">
      {/* Sidebar navigation */}
      <Sidebar currentTab={tab} setTab={setTab} user={user} />

      {/* Main viewport */}
      <div className="main-content">
        <Header currentTab={tab} onLogout={handleLogout} />
        
        <main className="content-pane">
          {tab === 'chat' && <Chat user={user} />}
          {tab === 'documents' && <Documents />}
          {tab === 'connectors' && <Connectors />}
          {tab === 'agents' && <Agents />}
          {tab === 'search' && <Search />}
          {tab === 'admin' && user.role === 'ADMIN' && <AdminDashboard />}
        </main>
      </div>
    </div>
  );
}

export default App;
