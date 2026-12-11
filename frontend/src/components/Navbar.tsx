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
    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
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
          <NavLink to="/discover" onClick={() => setOpen(false)}>Discover</NavLink>
          <NavLink to="/saved" onClick={() => setOpen(false)}>Aapka Jhola</NavLink>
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
