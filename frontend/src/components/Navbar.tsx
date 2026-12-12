import { useEffect, useState } from 'react';
import { NavLink } from 'react-router-dom';
import { Languages, Menu, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Brand } from './Brand';

export function Navbar() {
  const { language, setLanguage } = useApp();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    const closeOnWideScreen = () => {
      if (window.innerWidth > 650) setOpen(false);
    };
    document.addEventListener('keydown', closeOnEscape);
    window.addEventListener('resize', closeOnWideScreen);
    return () => {
      document.removeEventListener('keydown', closeOnEscape);
      window.removeEventListener('resize', closeOnWideScreen);
    };
  }, []);

  return (
    <header className="nav-shell">
      <div className="navbar">
        <Brand />
        <button
          className="icon-button menu-button"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          aria-controls="primary-navigation"
          aria-label={open ? 'Close navigation' : 'Open navigation'}
        >
          {open ? <X size={19} /> : <Menu size={19} />}
        </button>
        <nav id="primary-navigation" className={open ? 'nav-links open' : 'nav-links'} aria-label="Main navigation">
          <NavLink to="/" end onClick={() => setOpen(false)}>Home</NavLink>
          <NavLink to="/schemes" onClick={() => setOpen(false)}>Discover Schemes</NavLink>
          <NavLink to="/discover" onClick={() => setOpen(false)}>Saathi Chat</NavLink>
          <NavLink to="/saved" onClick={() => setOpen(false)}>Saved Schemes</NavLink>
          <label className="language-select">
            <Languages size={15} aria-hidden="true" />
            <select value={language} onChange={(event) => setLanguage(event.target.value as typeof language)} aria-label="Language">
              <option value="en">EN</option>
              <option value="hi">हिन्दी</option>
              <option value="hinglish">Hinglish</option>
            </select>
          </label>
        </nav>
      </div>
    </header>
  );
}
