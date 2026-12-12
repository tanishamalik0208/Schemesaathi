import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, RotateCcw, Search } from 'lucide-react';
import { LoadingState } from './LoadingState';
import { SchemeCard } from './SchemeCard';
import { api } from '../services/api';
import type { Scheme } from '../types';

function matchesSearch(scheme: Scheme, query: string) {
  const searchText = [
    scheme.name,
    scheme.department,
    scheme.description,
    scheme.category,
    ...(scheme.benefits ?? []),
    ...(scheme.eligibilitySummary ?? []),
  ].join(' ').toLocaleLowerCase();
  return searchText.includes(query.trim().toLocaleLowerCase());
}

export function SchemeDiscovery() {
  const [schemes, setSchemes] = useState<Scheme[]>([]);
  const [allSchemes, setAllSchemes] = useState<Scheme[]>([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [location, setLocation] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareMessage, setCompareMessage] = useState('');

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const timeout = window.setTimeout(() => {
      setLoading(true);
      setError('');
      const request = location.trim()
        ? api.filterSchemes({ state: location }, controller.signal)
        : api.listSchemes({}, controller.signal);
      request.then((items) => {
        if (!active) return;
        setSchemes(items);
        if (!location.trim()) setAllSchemes(items);
      }).catch((cause: unknown) => {
        if (!active || (cause instanceof DOMException && cause.name === 'AbortError')) return;
        setError(cause instanceof Error ? cause.message : 'Could not load schemes.');
        setSchemes([]);
      }).finally(() => {
        if (active) setLoading(false);
      });
    }, location.trim() ? 250 : 0);

    return () => {
      active = false;
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [location, retry]);

  const categories = useMemo(() => [...new Set(allSchemes.map((scheme) => scheme.category).filter(Boolean))].sort(), [allSchemes]);
  const visibleSchemes = useMemo(() => schemes.filter((scheme) =>
    (category === 'All' || scheme.category === category) && matchesSearch(scheme, search),
  ), [schemes, category, search]);
  const hasFilters = Boolean(search.trim() || category !== 'All' || location.trim());

  function clearFilters() {
    setSearch('');
    setCategory('All');
    setLocation('');
    setCompareMessage('');
  }

  function toggleCompare(id: string) {
    setCompareMessage('');
    if (compareIds.includes(id)) {
      setCompareIds(compareIds.filter((item) => item !== id));
    } else if (compareIds.length >= 3) {
      setCompareMessage('Compare up to three schemes at a time.');
    } else {
      setCompareIds([...compareIds, id]);
    }
  }

  return (
    <main className="page scheme-discovery-page">
      <header className="scheme-discovery-heading">
        <div>
          <span className="eyebrow">Explore with clarity</span>
          <h1>Find support that fits your needs.</h1>
          <p>Search scheme information and review its source status before taking the next step.</p>
        </div>
        <Link className="secondary-button" to="/discover">Update your profile</Link>
      </header>

      <section aria-label="Scheme filters">
        <div className="filters discovery-filters">
          <label className="search-box">
            <Search size={18} aria-hidden="true" />
            <span className="sr-only">Search schemes</span>
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Name, department, benefit or keyword"
            />
          </label>
          <label className="filter-field">
            <span>Category</span>
            <select value={category} onChange={(event) => setCategory(event.target.value)} aria-label="Filter by category">
              <option value="All">All categories</option>
              {categories.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </label>
          <label className="filter-field">
            <span>State or UT</span>
            <input
              value={location}
              onChange={(event) => { setLocation(event.target.value); setLoading(true); }}
              placeholder="Type a state or territory"
              aria-label="Filter by state or territory"
            />
          </label>
          {hasFilters && (
            <button type="button" className="text-button clear-filters" onClick={clearFilters}>
              <RotateCcw size={15} aria-hidden="true" /> Clear filters
            </button>
          )}
        </div>
        <div className="results-toolbar">
          <p aria-live="polite" aria-atomic="true">
            {loading ? 'Updating results…' : `${visibleSchemes.length} ${visibleSchemes.length === 1 ? 'scheme' : 'schemes'} found`}
          </p>
          <Link className="text-button" to="/discover">Assess your profile <ChevronRight size={16} aria-hidden="true" /></Link>
        </div>
      </section>

      {compareMessage && <p className="compare-message" role="status">{compareMessage}</p>}
      {error && (
        <div className="error-banner" role="alert">
          <p>{error}</p>
          <button type="button" className="secondary-button" onClick={() => setRetry((value) => value + 1)}>Try again</button>
        </div>
      )}
      {loading && <LoadingState label="Loading schemes" />}
      {!loading && !error && visibleSchemes.length === 0 && (
        <div className="empty-state" role="status">
          <h2>{schemes.length === 0 ? 'No schemes found for this location' : 'No schemes match these filters'}</h2>
          <p>Try a different search or clear the filters to see the complete listing.</p>
          {hasFilters && <button type="button" className="secondary-button" onClick={clearFilters}>Clear filters</button>}
        </div>
      )}
      {!loading && !error && visibleSchemes.length > 0 && (
        <div className="scheme-grid" aria-label="Scheme results">
          {visibleSchemes.map((scheme) => (
            <SchemeCard
              key={scheme.id}
              scheme={scheme}
              onCompare={toggleCompare}
              compared={compareIds.includes(scheme.id)}
            />
          ))}
        </div>
      )}
      {compareIds.length > 0 && (
        <Link className="compare-bar" to="/compare" state={{ ids: compareIds }}>
          Compare {compareIds.length} selected {compareIds.length >= 2 ? 'schemes' : 'scheme'} <ChevronRight size={16} aria-hidden="true" />
        </Link>
      )}
    </main>
  );
}
