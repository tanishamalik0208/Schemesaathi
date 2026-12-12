import { useEffect, useState } from 'react';
import { Link, Route, Routes, useLocation, useParams } from 'react-router-dom';
import {
  Bookmark, Check, ChevronRight, CircleAlert, HeartHandshake,
  Search, ShieldCheck, Sparkles, Trash2, X,
} from 'lucide-react';
import { AppProvider, useApp } from './context/AppContext';
import { Navbar } from './components/Navbar';
import { Brand } from './components/Brand';
import { Mohar } from './components/MoharMascot';
import { LoadingState } from './components/LoadingState';
import { ProfileForm } from './components/ProfileForm';
import { SaathiNotes } from './components/SaathiNotes';
import { useReveal } from './hooks/useReveal';
import { api } from './services/api';
import type { EligibilityResult, Scheme } from './types';


function Home() {
  const [featured, setFeatured] = useState<Scheme[]>([]);
  const featuredRef = useReveal<HTMLElement>();
  const howRef = useReveal<HTMLElement>();
  const trustRef = useReveal<HTMLElement>();
  useEffect(() => { api.schemes().then((items) => setFeatured(items.slice(0, 3))).catch(() => setFeatured([])); }, []);
  return (
    <main>
      <section className="hero">
        <div className="hero-copy">
          <div className="eyebrow"><Sparkles size={16} /> Personalised scheme discovery</div>
          <h1>Government schemes <em>made simpler.</em></h1>
          <p>Tell us about yourself. We'll help you discover government schemes that may match your situation.</p>
          <div className="hero-actions">
            <Link className="primary-button" to="/discover">Find My Schemes <ChevronRight size={18} /></Link>
            <a className="secondary-button" href="#how-it-works">See how it works</a>
          </div>
        </div>
        <div className="hero-art">
          <div className="chat-preview"><span className="bot-avatar">स</span><div><small>Mohar, your Saathi</small><strong>Let's find the right support.</strong></div></div>
          <Mohar />
          <div className="mohar-stamp" aria-hidden="true"><span>SCHEME</span><strong>SAATHI</strong></div>
        </div>
      </section>

      <section className="how-section reveal" id="how-it-works" ref={howRef} aria-labelledby="how-heading">
        <div className="section-heading">
          <div><span className="eyebrow">How it works</span><h2 id="how-heading">Three steps to clearer possibilities</h2></div>
        </div>
        <div className="how-grid">
          <article><span className="step-number">01</span><div className="step-icon"><Sparkles size={20} /></div><h3>Tell us about yourself</h3><p>Share basic profile details such as age, state, occupation and income range.</p></article>
          <article><span className="step-number">02</span><div className="step-icon"><Search size={20} /></div><h3>Discover possible schemes</h3><p>SchemeSaathi compares your information with the scheme criteria available in the platform.</p></article>
          <article><span className="step-number">03</span><div className="step-icon"><ShieldCheck size={20} /></div><h3>Understand next steps</h3><p>Review eligibility signals, required documents and official application information.</p></article>
        </div>
      </section>

      <section className="content-section reveal" ref={featuredRef}>
        <div className="section-heading"><div><span className="eyebrow">Explore</span><h2>Discover schemes</h2></div><Link to="/discover">View all <ChevronRight size={16} /></Link></div>
        <div className="scheme-grid">{featured.map((scheme) => <SchemeCard key={scheme.id} scheme={scheme} />)}</div>
      </section>

      <section className="trust-section reveal" ref={trustRef} aria-labelledby="trust-heading">
        <div className="trust-copy">
          <span className="eyebrow">Trust and transparency</span>
          <h2 id="trust-heading">Useful guidance, with clear limits.</h2>
          <p>SchemeSaathi is an independent information tool. It helps you explore information and does not replace the relevant government authority.</p>
        </div>
        <div className="trust-grid">
          <article><ShieldCheck size={20} /><div><h3>Official information sources</h3><p>Scheme details point to recorded department or government sources.</p></div></article>
          <article><Search size={20} /><div><h3>Transparent assessment</h3><p>We show possible matches and missing or uncertain information.</p></div></article>
          <article><CircleAlert size={20} /><div><h3>Privacy-conscious handling</h3><p>Profile and saved-list data are designed to remain under your browser control.</p></div></article>
          <article><Check size={20} /><div><h3>No approval guarantee</h3><p>Final eligibility and approval decisions belong to the relevant government authority.</p></div></article>
        </div>
      </section>
    </main>
  );
}

function VerificationBadge({ status }: { status: Scheme['verification']['status'] }) {
  const label = status === 'verified' ? 'Officially sourced' : status === 'demo' ? 'Illustrative demo' : 'Needs review';
  return <span className={`badge ${status}`}>{status === 'verified' ? <Check size={13} /> : <CircleAlert size={13} />}{label}</span>;
}

function SchemeCard({ scheme, onCompare }: { scheme: Scheme; onCompare?: (id: string) => void }) {
  const { savedIds, toggleSaved } = useApp();
  const saved = savedIds.includes(scheme.id);
  return (
    <article className="scheme-card">
      <div className="scheme-card-top"><span className="category-tag">{scheme.category}</span><VerificationBadge status={scheme.verification.status} /></div>
      <h3>{scheme.name}</h3>
      <p className="department">{scheme.department}</p>
      <p>{scheme.description}</p>
      <ul className="benefit-list">{scheme.benefits.slice(0, 2).map((benefit) => <li key={benefit}>{benefit}</li>)}</ul>
      <div className="card-actions">
        <Link className="secondary-button" to={`/scheme/${scheme.id}`}>View details</Link>
        <button className={saved ? 'icon-button saved' : 'icon-button'} onClick={() => toggleSaved(scheme.id)} aria-label={saved ? 'Remove saved scheme' : 'Save scheme'}><Bookmark fill={saved ? 'currentColor' : 'none'} /></button>
        {onCompare && <button className="text-button" onClick={() => onCompare(scheme.id)}>Compare</button>}
      </div>
    </article>
  );
}

function Discover() {
  const { profile, clearProfile, mergeExtractedProfile } = useApp();
  const [schemes, setSchemes] = useState<Scheme[]>([]);
  const [categories, setCategories] = useState<string[]>(['All']);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [status, setStatus] = useState('All');
  const [chatText, setChatText] = useState('');
  const [messages, setMessages] = useState<{ from: 'bot' | 'user'; text: string }[]>([
    { from: 'bot', text: 'Namaste! Tell me about yourself, your age, location and what kind of support you need.' },
  ]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [results, setResults] = useState<Array<{ schemeId: string; name: string; verification: string; result: EligibilityResult }> | null>(null);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [mobilePanel, setMobilePanel] = useState<'form' | 'notes'>('notes');

  useEffect(() => {
    api.categories().then(setCategories).catch(() => setCategories(['All']));
  }, []);
  useEffect(() => {
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    if (category !== 'All') params.set('category', category);
    if (status !== 'All') params.set('status', status);
    api.schemes(params.size ? `?${params}` : '').then(setSchemes).catch((e) => setError(e.message));
  }, [search, category, status]);

  async function sendChat(event: React.FormEvent) {
    event.preventDefault();
    if (!chatText.trim()) return;
    const text = chatText.trim();
    setMessages((items) => [...items, { from: 'user', text }]);
    setChatText('');
    setLoading(true);
    try {
      const extracted = await api.extract(text);
      mergeExtractedProfile(extracted.profile, extracted.unconfirmed);
      setMessages((items) => [...items, { from: 'bot', text: extracted.missing.length ? `Demo mode — simulated profile extraction. I noted explicit details only. Missing: ${extracted.missing.join(', ')}. Please review the values in Saathi's Notes.` : 'Demo mode — simulated profile extraction. Review the details in Saathi\'s Notes before assessing schemes.' }]);
    } catch (e) {
      setMessages((items) => [...items, { from: 'bot', text: 'The chat extractor is unavailable. You can still use the manual profile form.' }]);
      setError((e as Error).message);
    } finally { setLoading(false); }
  }

  async function evaluate() {
    setLoading(true); setError('');
    try {
      const data = await api.evaluate(profile);
      setResults(Array.isArray(data) ? data : null);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  }

  return (
    <main className="page discover-page">
      <section className="discovery-layout">
        <div>
          <span className="eyebrow">Saathi chat</span>
          <h1>Tell us what you need</h1>
          <div className="chat-panel">
            <div className="demo-banner"><span>Demo mode</span> — simulated profile extraction.</div>
            <div className="chat-messages" aria-live="polite">
              {messages.length === 1 && (
                <div className="chat-suggestions" aria-label="Conversation starters">
                  <button type="button" onClick={() => setChatText("I'm a student from Delhi looking for financial support for education.")}>Education support</button>
                  <button type="button" onClick={() => setChatText("I'm a 30 year old farmer from Maharashtra.")}>Farmer support</button>
                  <button type="button" onClick={() => setChatText("I am a 25 year old self-employed person from Karnataka.")}>Self-employment support</button>
                </div>
              )}
              {messages.map((message, index) => <div className={`chat-message ${message.from}`} key={index}>{message.from === 'bot' && <Mohar small />}<p>{message.text}</p></div>)}
              {loading && <div className="chat-loading"><Mohar small /><LoadingState label="Reading your message" /></div>}
            </div>
            <form className="chat-input" onSubmit={sendChat}>
              <textarea
                value={chatText}
                onChange={(event) => setChatText(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.shiftKey) {
                    event.preventDefault();
                    if (!loading && chatText.trim()) event.currentTarget.form?.requestSubmit();
                  }
                }}
                placeholder="Example: I am a 20 year old student from Delhi"
                aria-label="Describe your situation"
                rows={2}
              />
              <button className="primary-button" type="submit" disabled={loading || !chatText.trim()}>{loading ? 'Reading...' : 'Send'}</button>
            </form>
            <button type="button" className="text-button chat-clear" onClick={() => { setMessages([{ from: 'bot', text: 'Namaste! Tell me about yourself, your age, location and what kind of support you need.' }]); clearProfile(); setResults(null); setError(''); }}><Trash2 size={14} /> Clear conversation</button>
          </div>
        </div>
        <aside className="profile-panel">
          <div className="panel-heading"><div><span className="eyebrow">Saathi's Notes</span><h2>Your profile</h2></div><button className="text-button" onClick={clearProfile}><Trash2 size={15} /> Clear</button></div>
          <div className="notes-mobile-tabs" role="tablist" aria-label="Profile panel">
            <button type="button" role="tab" aria-selected={mobilePanel === 'form'} onClick={() => setMobilePanel('form')}>Edit profile</button>
            <button type="button" role="tab" aria-selected={mobilePanel === 'notes'} onClick={() => setMobilePanel('notes')}>Saathi's Notes</button>
          </div>
          <div className={mobilePanel === 'form' ? 'profile-mobile active' : 'profile-mobile'}>
            <ProfileForm onAssess={evaluate} />
          </div>
          <div className={mobilePanel === 'notes' ? 'notes-mobile active' : 'notes-mobile'}>
            <SaathiNotes onEdit={() => setMobilePanel('form')} />
          </div>
          <details className="privacy-details">
            <summary>Privacy information</summary>
            <p>Only profile details you provide are used for matching. In demo mode, extraction is simulated locally and no real AI service is used. If external extraction is enabled later, conversational text may be sent to the configured provider.</p>
          </details>
        </aside>
      </section>

      {error && <div className="error-banner" role="alert">{error}</div>}
      {results && (
        <section className="content-section">
          <div className="section-heading"><div><span className="eyebrow">Stamp Slam</span><h2>Your indicative results</h2></div></div>
          <div className="result-grid">
            {results.map((item) => <div className="result-card" key={item.schemeId}><div className={`stamp ${item.result.stamp}`}>{item.result.overall === 'MATCH' ? 'Potential match' : item.result.overall === 'UNKNOWN' ? 'More information' : 'No match'}</div><h3>{item.name}</h3><p><strong>{item.result.statusLabel}</strong></p>{item.result.missingFields.length > 0 && <small>Missing: {item.result.missingFields.join(', ')}</small>}<Link className="text-button" to={`/scheme/${item.schemeId}`}>See explanation</Link></div>)}
          </div>
        </section>
      )}

      <section className="content-section">
        <div className="section-heading"><div><span className="eyebrow">Scheme discovery</span><h2>Browse support</h2></div></div>
        <div className="filters">
          <label className="search-box"><Search size={18} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search schemes" /></label>
          <select value={category} onChange={(event) => setCategory(event.target.value)} aria-label="Category">{categories.map((item) => <option key={item}>{item}</option>)}</select>
          <select value={status} onChange={(event) => setStatus(event.target.value)} aria-label="Verification status"><option>All</option><option value="verified">Verified</option><option value="needs_review">Needs review</option><option value="demo">Demo</option></select>
        </div>
        {compareIds.length > 0 && <Link className="compare-bar" to="/compare" state={{ ids: compareIds }}>Compare {compareIds.length} selected <ChevronRight size={16} /></Link>}
        <div className="scheme-grid">{schemes.map((scheme) => <SchemeCard key={scheme.id} scheme={scheme} onCompare={(id) => setCompareIds((ids) => ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id].slice(-3))} />)}</div>
      </section>
    </main>
  );
}

function SchemeDetails() {
  const { id } = useParams();
  const { profile, savedIds, toggleSaved } = useApp();
  const [scheme, setScheme] = useState<Scheme | null>(null);
  const [result, setResult] = useState<EligibilityResult | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    if (id) api.scheme(id).then(setScheme).catch((e) => setError(e.message));
  }, [id]);
  async function evaluate() {
    if (!id) return;
    try {
      const data = await api.evaluate(profile, id);
      if (!Array.isArray(data)) setResult(data.result);
    } catch (e) { setError((e as Error).message); }
  }
  if (error) return <main className="page"><div className="error-banner">{error}</div></main>;
  if (!scheme) return <main className="page"><LoadingState label="Loading scheme" /></main>;
  const saved = savedIds.includes(scheme.id);
  return (
    <main className="page details-page">
      <Link className="back-link" to="/discover">← Back to discovery</Link>
      <article className="details-header">
        <div><div className="scheme-card-top"><span className="category-tag">{scheme.category}</span><VerificationBadge status={scheme.verification.status} /></div><h1>{scheme.name}</h1><p className="department">{scheme.department}</p></div>
        <button className={saved ? 'secondary-button saved' : 'secondary-button'} onClick={() => toggleSaved(scheme.id)}><Bookmark fill={saved ? 'currentColor' : 'none'} />{saved ? 'Saved to Jhola' : 'Save scheme'}</button>
      </article>
      <div className="details-grid">
        <div className="details-main">
          <section><h2>Overview</h2><p>{scheme.description}</p></section>
          <section><h2>Benefits</h2><ul className="check-list">{scheme.benefits.map((item) => <li key={item}><Check />{item}</li>)}</ul></section>
          <section><h2>Eligibility requirements</h2><ul className="check-list">{scheme.eligibilitySummary.map((item) => <li key={item}><CircleAlert />{item}</li>)}</ul></section>
          <section><h2>Required documents</h2><ul className="check-list">{scheme.documents.map((item) => <li key={item}><Check />{item}</li>)}</ul></section>
          <section><h2>Application process</h2><ol>{scheme.applicationProcess.map((item) => <li key={item}>{item}</li>)}</ol></section>
        </div>
        <aside className="details-aside">
          <h2>Check this scheme</h2>
          <p>Use your current profile or complete it in Discovery.</p>
          <button className="primary-button full" onClick={evaluate}>Evaluate eligibility</button>
          {result && <div className={`eligibility-result ${result.overall.toLowerCase()}`}><div className={`stamp ${result.stamp}`}>{result.overall === 'MATCH' ? 'Potential match' : result.overall === 'UNKNOWN' ? 'More information' : 'No match'}</div><h3>{result.statusLabel}</h3><ul>{result.conditions.map((item, index) => <li key={index}><strong>{item.status}</strong> — {item.label}<br /><small>{item.explanation}</small></li>)}</ul></div>}
          {scheme.applicationUrl ? <a className="secondary-button full" href={scheme.applicationUrl} target="_blank" rel="noreferrer">Official application / information</a> : <p className="review-note">No application URL recorded. Confirm through the official department source below.</p>}
        </aside>
      </div>
      <section className="source-section">
        <h2>Sources and verification</h2>
        <p>Last checked: {scheme.lastCheckedAt}</p>
        <VerificationBadge status={scheme.verification.status} />
        <ul>{scheme.informationSources.map((source) => <li key={source.url}><a href={source.url} target="_blank" rel="noreferrer">{source.title}</a></li>)}</ul>
        <p className="disclaimer">{scheme.disclaimer}</p>
      </section>
    </main>
  );
}

function SavedSchemes() {
  const { savedIds, clearSaved } = useApp();
  const [schemes, setSchemes] = useState<Scheme[]>([]);
  useEffect(() => { api.schemes().then((items) => setSchemes(items.filter((item) => savedIds.includes(item.id)))).catch(() => setSchemes([])); }, [savedIds]);
  return (
    <main className="page">
      <div className="page-heading"><div><span className="eyebrow">Aapka Jhola</span><h1>Your saved schemes</h1></div>{savedIds.length > 0 && <button className="text-button" onClick={clearSaved}><Trash2 size={16} /> Clear saved list</button>}</div>
      {schemes.length === 0 ? <div className="empty-state"><div className="empty-icon"><HeartHandshake /></div><h2>Your jhola is empty</h2><p>Save schemes while exploring and return to them here.</p><Link className="primary-button" to="/discover">Discover schemes</Link></div> : <><div className="scheme-grid">{schemes.map((scheme) => <SchemeCard key={scheme.id} scheme={scheme} />)}</div>{schemes.length >= 2 && <Link className="compare-bar" to="/compare" state={{ ids: savedIds }}>Compare saved schemes <ChevronRight size={16} /></Link>}</>}
    </main>
  );
}

function ComparePage() {
  const location = useLocation();
  const [ids, setIds] = useState<string[]>((location.state as { ids?: string[] } | null)?.ids ?? []);
  const [schemes, setSchemes] = useState<Scheme[]>([]);
  useEffect(() => { if (ids.length >= 2) api.compare(ids).then(setSchemes).catch(() => setSchemes([])); }, [ids]);
  return (
    <main className="page">
      <div className="page-heading"><div><span className="eyebrow">Side by side</span><h1>Compare schemes</h1></div></div>
      {ids.length < 2 ? <div className="empty-state"><h2>Select at least two schemes</h2><Link className="primary-button" to="/discover">Choose schemes</Link></div> : (
        <div className="comparison" style={{ gridTemplateColumns: `repeat(${schemes.length}, minmax(220px, 1fr))` }}>
          {schemes.map((scheme) => (
            <article key={scheme.id}>
              <header><VerificationBadge status={scheme.verification.status} /><h2>{scheme.name}</h2></header>
              <section><h3>Benefits</h3>{scheme.benefits.map((item) => <p key={item}>• {item}</p>)}</section>
              <section><h3>Eligibility</h3>{scheme.eligibilitySummary.map((item) => <p key={item}>• {item}</p>)}</section>
              <section><h3>Documents</h3>{scheme.documents.map((item) => <p key={item}>• {item}</p>)}</section>
              <section><h3>Application process</h3>{scheme.applicationProcess.map((item) => <p key={item}>• {item}</p>)}</section>
              <section><h3>Official source</h3>{scheme.informationSources.map((source) => <a key={source.url} href={source.url} target="_blank" rel="noreferrer">{source.title}</a>)}</section>
              <button className="text-button" onClick={() => setIds((items) => items.filter((item) => item !== scheme.id))}><X size={14} /> Remove</button>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}

function Footer() {
  return (
    <footer>
      <div className="footer-brand"><Brand /><p>SchemeSaathi helps you understand government schemes with clarity and care.</p></div>
      <nav aria-label="Footer navigation">
        <strong>Navigate</strong>
        <Link to="/">Home</Link>
        <Link to="/discover">Discover Schemes</Link>
        <Link to="/saved">Saved Schemes</Link>
      </nav>
      <div><strong>Privacy</strong><p>Saved profiles and scheme lists are stored in this browser. Clear them through the app at any time.</p></div>
      <div><strong>Important disclaimer</strong><p>SchemeSaathi is independent and is not a government department or approval authority. A result is indicative, not a guarantee. Final eligibility and approval belong to the relevant authority.</p></div>
    </footer>
  );
}

function AppRoutes() {
  const location = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  return (
    <>
      <Navbar />
      <div className="route-transition" key={location.pathname}>
        <Routes location={location}>
          <Route path="/" element={<Home />} />
          <Route path="/discover" element={<Discover />} />
          <Route path="/scheme/:id" element={<SchemeDetails />} />
          <Route path="/saved" element={<SavedSchemes />} />
          <Route path="/compare" element={<ComparePage />} />
          <Route path="*" element={
            <main className="page not-found">
              <span className="eyebrow">404</span>
              <h1>This page could not be found.</h1>
              <Link className="primary-button" to="/">Return home</Link>
            </main>
          } />
        </Routes>
      </div>
      <Footer />
    </>
  );
}

export default function App() {
  return <AppProvider><AppRoutes /></AppProvider>;
}
