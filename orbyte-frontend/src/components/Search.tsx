import React, { useState } from 'react';
import { api, BASE_URL } from '../services/api';
import { Search as SearchIcon, Filter, Calendar, Database, Eye } from 'lucide-react';

interface SearchResult {
  id: string;
  title: string;
  snippet: string;
  source: string;
  relevance: number;
  updatedAt?: string;
}

export const Search: React.FC = () => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  
  // Filter sources
  const [filterSources, setFilterSources] = useState<string[]>([]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    setLoading(true);
    try {
      const data = await api.search(query, filterSources.length > 0 ? filterSources : undefined);
      setResults(data);
    } catch (err) {
      console.error('Search query failed:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleSource = (src: string) => {
    setFilterSources(prev => 
      prev.includes(src) 
        ? prev.filter(s => s !== src) 
        : [...prev, src]
    );
  };

  const getRelevanceBadge = (score: number) => {
    let color = 'var(--success)';
    if (score < 80) color = 'var(--warning)';
    if (score < 60) color = 'var(--error)';

    return (
      <span 
        style={{
          background: `rgba(${score > 80 ? '16, 185, 129' : '245, 158, 11'}, 0.1)`,
          border: `1px solid ${color}`,
          color: color,
          fontSize: '11px',
          padding: '2px 8px',
          borderRadius: '4px',
          fontWeight: 'bold'
        }}
      >
        {score}% Pertinence
      </span>
    );
  };

  return (
    <div>
      {/* Central big search input */}
      <div className="section-card" style={{ maxWidth: '700px', margin: '0 auto 32px auto', textAlign: 'center' }}>
        <h2 className="login-logo" style={{ justifyContent: 'center', margin: '0 0 12px 0', fontSize: '32px' }}>
          <SearchIcon size={36} color="var(--accent-cyan)" />
          <span>Cognitive Search</span>
        </h2>
        <p style={{ fontSize: '13.5px', color: 'var(--text-secondary)', marginBottom: '24px' }}>
          Interrogez l'ensemble des documents connectés à l'aide d'une recherche hybride (mots-clés + sémantique).
        </p>

        <form onSubmit={handleSearch} className="search-box">
          <input 
            type="text"
            className="search-input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Recherchez des rapports financiers, wifi, onboarding..."
            disabled={loading}
          />
          <button type="submit" disabled={loading} style={{ cursor: 'pointer', color: 'var(--accent-cyan)' }}>
            <SearchIcon size={20} />
          </button>
        </form>

        {/* Source Filters checkboxes */}
        <div style={{ marginTop: '24px', borderTop: '1px solid var(--border-light)', paddingTop: '16px', display: 'flex', gap: '12px', alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap' }}>
          <span style={{ fontSize: '12.5px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Filter size={12} />
            Filtrer par canal :
          </span>
          {['Google Drive', 'Confluence', 'Notion', 'Slack', 'GitHub', 'SharePoint', 'Upload Manuel'].map(src => (
            <label key={src} style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', fontSize: '12px', color: 'var(--text-secondary)' }}>
              <input 
                type="checkbox"
                checked={filterSources.includes(src)}
                onChange={() => handleToggleSource(src)}
                style={{ accentColor: 'var(--accent-cyan)' }}
              />
              <span>{src}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Results grid */}
      {results.length > 0 && (
        <div className="search-results-list animate-fade">
          <div style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '8px', fontWeight: 500 }}>
            {results.length} document(s) correspondent à votre recherche
          </div>

          {results.map(res => (
            <div key={res.id} className="search-result-item">
              <div className="search-result-title">
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Database size={16} color="var(--accent-cyan)" />
                  <span>{res.title}</span>
                </div>
                {getRelevanceBadge(res.relevance)}
              </div>

              <p className="search-result-snippet">{res.snippet}</p>

              <div className="search-result-footer">
                <div style={{ display: 'flex', gap: '16px' }}>
                  <span>Source: <strong className="search-result-source">{res.source}</strong></span>
                  {res.updatedAt && (
                    <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <Calendar size={12} /> {res.updatedAt}
                    </span>
                  )}
                </div>
                
                {res.id && !res.id.includes('-') === false && (
                  <a 
                    href={`${BASE_URL}/documents/${res.id}`} 
                    target="_blank" 
                    rel="noopener noreferrer" 
                    style={{ display: 'flex', alignItems: 'center', gap: '4px', color: 'var(--accent-cyan)', textDecoration: 'none' }}
                  >
                    <Eye size={12} />
                    <span>Visualiser</span>
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Empty State */}
      {query && results.length === 0 && !loading && (
        <div style={{ textAlign: 'center', padding: '48px', color: 'var(--text-muted)' }}>
          <span>Aucun document trouvé. Essayez d'autres mots clés comme 'WiFi' ou 'Revenus'.</span>
        </div>
      )}
    </div>
  );
};
