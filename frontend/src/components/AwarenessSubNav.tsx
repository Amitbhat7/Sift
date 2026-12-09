import { useLocation } from 'react-router-dom';
import { AppLink } from './AppLink';

const ITEMS = [
  { label: 'Awareness Hub', href: '/awareness' },
  { label: 'Scam Library', href: '/library' },
  { label: 'Awareness Quiz', href: '/quiz' },
  { label: 'Daily Cyber Tips', href: '/tips' },
  { label: 'Real-World Scenarios', href: '/scenarios' },
] as const;

export function AwarenessSubNav() {
  const { pathname } = useLocation();

  return (
    <nav aria-label="Awareness sections" className="ca-awareness-subnav">
      {ITEMS.map((item) => {
        const active =
          item.href === '/library'
            ? pathname.startsWith('/library')
            : pathname === item.href;
        return (
          <AppLink
            key={item.href}
            to={item.href}
            className={`ca-awareness-pill ${active ? 'ca-awareness-pill--active' : ''}`}
            aria-current={active ? 'page' : undefined}
          >
            {item.label}
          </AppLink>
        );
      })}
    </nav>
  );
}
