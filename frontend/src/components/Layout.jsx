import { NavLink, Outlet } from 'react-router-dom';
import { t } from '../texts.js';

const LINKS = [['/', 'nav.home'], ['/rules', 'nav.rules'], ['/play', 'nav.play'], ['/pult', 'nav.pult'], ['/history', 'nav.history']];

export default function Layout() {
  return (
    <div className="site">
      <header className="topbar">
        <NavLink to="/" className="brand"><i /><i />{t('app.name')}</NavLink>
        <nav>{LINKS.map(([to, key]) => <NavLink key={to} to={to} end={to === '/'}>{t(key)}</NavLink>)}</nav>
      </header>
      <main className="page"><Outlet /></main>
    </div>
  );
}
