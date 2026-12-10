import { useEffect, useState } from 'react';
import { Link, Navigate, Route, Routes, useLocation, useParams } from 'react-router-dom';
import {
  Bookmark, Check, ChevronRight, CircleAlert, HeartHandshake, Languages, Menu,
  Search, ShieldCheck, Sparkles, Trash2, X,
} from 'lucide-react';
import { AppProvider, useApp } from './context/AppContext';
import { api } from './services/api';
import type { EligibilityResult, Profile, Scheme } from './types';

function Brand() {
  return (
    <Link className="brand" to="/" aria-label="SchemeSaathi home">
      <span className="brand-mark">स</span>
      <span>Scheme<span>Saathi</span></span>
    </Link>
  );
}

function Navbar() {
  const { language, setLanguage } = useApp();
  const [open, setOpen] = useState(false);
  return (
    <header className="navbar">
      <Brand />
      <button className="icon-button menu-button" onClick={() => setOpen(!open)} aria-label="Toggle navigation">
        {open ? <X /> : <Menu />}
      </button>
      <nav className={open ? 'nav-links open' : 'nav-links'} aria-label="Main navigation">
        <Link to="/discover" onClick={() => setOpen(false)}>Discover</Link>
        <Link to="/saved" onClick={() => setOpen(false)}>Aapka Jhola</Link>
        <label className="language-select">
          <Languages size={16} />
          <select value={language} onChange={(event) => setLanguage(event.target.value as typeof language)} aria-label="Language">
            <option value="en">English</option>
            <option value="hi">हिन्दी</option>
            <option value="hinglish">Hinglish</option>
          </select>
        </label>
      </nav>
    </header>
  );
}

function Mohar({ small = false }: { small?: boolean }) {
  return (
    <div className={small ? 'mohar small' : 'mohar'} role="img" aria-label="Mohar mascot">
      <div className="mohar-ear left" /><div className="mohar-ear right" />
      <div className="mohar-face"><span className="mohar-eye left" /><span className="mohar-eye right" /><span className="mohar-smile" /></div>
      <div className="mohar-crown">★</div>
    </div>
  );
}

function Home() {
  const [featured, setFeatured] = useState<Scheme[]>([]);
  useEffect(() => { api.schemes().then((items) => setFeatured(items.slice(0, 3))).catch(() => setFeatured([])); }, []);
  return (
    <main>
      <section className="hero">
        <div className="hero-copy">
          <div className="eyebrow"><Sparkles size={16} /> Personalised scheme discovery</div>
          <h1>Don't search for schemes.<br /><em>Let them find you.</em></h1>
          <p>Government schemes made simpler. Tell us about yourself and discover potentially relevant support.</p>
          <Link className="primary-button" to="/discover">Find My Schemes <ChevronRight size={18} /></Link>
        </div>
        <div className="hero-art">
          <div className="chat-preview"><span className="bot-avatar">स</span><div><small>SchemeSaathi</small><strong>What helps are you looking for?</strong></div></div>
          <Mohar />
          <div className="sticker sticker-one">आसान <small>& simple</small></div>
          <div className="sticker sticker-two">RULES <small>+ clarity</small></div>
        </div>
      </section>

      <section className="trust-strip" aria-label="How SchemeSaathi works">
        <div><span>1</span><strong>Tell us</strong><small>Your situation</small></div>
        <div><span>2</span><strong>Understand</strong><small>Your profile</small></div>
        <div><span>3</span><strong>Explore</strong><small>Possible matches</small></div>
      </section>

      <section className="content-section">
        <div className="section-heading"><div><span className="eyebrow">Explore</span><h2>Featured schemes</h2></div><Link to="/discover">View all <ChevronRight size={16} /></Link></div>
        <div className="scheme-grid">{featured.map((scheme) => <SchemeCard key={scheme.id} scheme={scheme} />)}</div>
      </section>

      <section className="privacy-band">
        <div className="privacy-icon"><ShieldCheck /></div>
        <div><h2>Your situation stays in your control</h2><p>Profile saving is optional and uses this browser only. Nothing is sent to an AI provider in mock mode. No Aadhaar, PAN, bank passwords or document uploads are requested.</p></div>
        <button className="text-button" onClick={() => document.getElementById('privacy')?.scrollIntoView()}>Privacy details</button>
      </section>
      <div id="privacy" className="sr-only">Profile data may be stored in browser localStorage until you clear it.</div>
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
  const { profile, setProfile, clearProfile } = useApp();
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
      setProfile({ ...profile, ...extracted.profile });
      setMessages((items) => [...items, { from: 'bot', text: extracted.missing.length ? `I understood some details. Please confirm or complete the profile. Missing: ${extracted.missing.join(', ')}.` : 'Your profile is complete. Review it below before assessing schemes.' }]);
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

  function updateProfile(field: keyof Profile, value: string | number | undefined) {
    setProfile({ ...profile, [field]: value });
  }

  return (
    <main className="page discover-page">
      <section className="discovery-layout">
        <div>
          <span className="eyebrow">Saathi chat</span>
          <h1>Tell us what you need</h1>
          <div className="chat-panel">
            <div className="chat-messages" aria-live="polite">
              {messages.map((message, index) => <div className={`chat-message ${message.from}`} key={index}>{message.from === 'bot' && <Mohar small />}<p>{message.text}</p></div>)}
            </div>
            <form className="chat-input" onSubmit={sendChat}>
              <input value={chatText} onChange={(event) => setChatText(event.target.value)} placeholder="Example: I am a 20 year old student from Delhi" aria-label="Describe your situation" />
              <button className="primary-button" disabled={loading}>Send</button>
            </form>
          </div>
        </div>
        <aside className="profile-panel">
          <div className="panel-heading"><div><span className="eyebrow">Saathi's Notes</span><h2>Your profile</h2></div><button className="text-button" onClick={clearProfile}><Trash2 size={15} /> Clear</button></div>
          <form className="profile-form" onSubmit={(event) => { event.preventDefault(); evaluate(); }}>
            <label>Age<input type="number" min="1" max="120" value={profile.age ?? ''} onChange={(event) => updateProfile('age', event.target.value ? Number(event.target.value) : undefined)} /></label>
            <label>State<input value={profile.state ?? ''} onChange={(event) => updateProfile('state', event.target.value || undefined)} placeholder="Delhi" /></label>
            <label>Occupation<select value={profile.occupation ?? ''} onChange={(event) => updateProfile('occupation', event.target.value || undefined)}><option value="">Select</option><option>student</option><option>farmer</option><option>self-employed</option><option>employed</option><option>unemployed</option></select></label>
            <label>Education<select value={profile.education ?? ''} onChange={(event) => updateProfile('education', event.target.value || undefined)}><option value="">Select</option><option>School</option><option>Student</option><option>Graduate</option><option>Postgraduate</option></select></label>
            <label>Annual family income (₹)<input type="number" min="0" value={profile.annualIncome ?? ''} onChange={(event) => updateProfile('annualIncome', event.target.value ? Number(event.target.value) : undefined)} /></label>
            <button className="primary-button full" disabled={loading}>Assess schemes</button>
          </form>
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
  if (!scheme) return <main className="page"><div className="loading">Loading scheme…</div></main>;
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
      <div><Brand /><p>AI understands. Rules decide.</p></div>
      <div><strong>Important</strong><p>SchemeSaathi is an independent information platform, not a government department or approval authority.</p></div>
      <div><strong>Privacy</strong><p>No profile is sent to an external AI provider in the default demo mode. Browser data can be cleared at any time.</p></div>
    </footer>
  );
}

function AppRoutes() {
  return (
    <>
      <Navbar />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/discover" element={<Discover />} />
        <Route path="/scheme/:id" element={<SchemeDetails />} />
        <Route path="/saved" element={<SavedSchemes />} />
        <Route path="/compare" element={<ComparePage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <Footer />
    </>
  );
}

export default function App() {
  return <AppProvider><AppRoutes /></AppProvider>;
}
