import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ColorSchemeSwitch,
  CommandPalette,
  Row,
  Separator,
  SitePage,
  Stack,
} from './ui';
import { AppLink } from './AppLink';
import { MorphIcon } from './MorphIcon';
import { PendulumWaveLoader } from './PendulumWaveLoader';
import { SiftLockup } from './SiftLogo';
import { CONTROLLED_SPRING, DURATION_MICRO, EASE_PRECISE } from '../motion/primitives';

const ROUTE_TITLES: Record<string, string> = {
  '/': 'Sift — See through the scam.',
  '/inspector': 'Scam & URL Inspector — Sift',
  '/awareness': 'Cyber Awareness — Sift',
  '/library': 'Scam Library — Sift',
  '/quiz': 'Awareness Quiz — Sift',
  '/tips': 'Daily Cyber Tips — Sift',
  '/scenarios': 'Real-World Scam Scenarios — Sift',
  '/reporting': 'Report a Scam (1930) — Sift',
  '/history': 'Analysis History — Sift',
  '/about': 'Methodology & Limitations — Sift',
  '/privacy': 'Privacy Policy — Sift',
  '/terms': 'Terms of Service — Sift',
};

export function Layout({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const navigate = useNavigate();
  const reduced = useReducedMotion();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [routeShiftActive, setRouteShiftActive] = useState(false);
  const prevPathRef = useRef(location.pathname);
  const isHome = location.pathname === '/';

  // Synchronous render check prevents even 1 frame of the next route painting before the pendulum
  const routeJustChanged = !reduced && prevPathRef.current !== location.pathname;
  const showPendulumShift = routeJustChanged || routeShiftActive;

  useLayoutEffect(() => {
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'auto' });
    const title =
      ROUTE_TITLES[location.pathname] ??
      (location.pathname.startsWith('/library/')
        ? 'Scam Dossier — Sift'
        : 'Sift — See through the scam.');
    document.title = title;

    if (prevPathRef.current !== location.pathname) {
      prevPathRef.current = location.pathname;
      if (!reduced) {
        setRouteShiftActive(true);
        const timer = window.setTimeout(() => setRouteShiftActive(false), 180);
        return () => window.clearTimeout(timer);
      }
    }
  }, [location.pathname, reduced]);

  // Safety cleanup in case reduced motion toggles mid-shift
  useEffect(() => {
    if (reduced && routeShiftActive) {
      setRouteShiftActive(false);
    }
  }, [reduced, routeShiftActive]);

  const centerNav = useMemo(
    () => [
      {
        label: 'Inspector',
        to: '/inspector',
        active: location.pathname === '/inspector',
      },
      {
        label: 'Awareness',
        to: '/awareness',
        active:
          location.pathname === '/awareness' ||
          location.pathname === '/quiz' ||
          location.pathname === '/tips' ||
          location.pathname === '/scenarios',
      },
      {
        label: 'Scam Library',
        to: '/library',
        active: location.pathname.startsWith('/library'),
      },
      {
        label: 'History',
        to: '/history',
        active: location.pathname === '/history',
      },
    ],
    [location.pathname]
  );

  const commandItems = useMemo(
    () => [
      { id: 'home', label: 'Home', hint: 'Landing page', onSelect: () => navigate('/') },
      { id: 'inspector', label: 'Inspector', hint: 'Inspect SMS, WhatsApp, Email, URL', onSelect: () => navigate('/inspector') },
      { id: 'url-inspector', label: 'URL & QR Inspector', hint: 'Inspect a link or QR image', onSelect: () => navigate('/inspector?mode=url') },
      { id: 'awareness', label: 'Awareness', hint: 'All learning modules', onSelect: () => navigate('/awareness') },
      { id: 'library', label: 'Scam Library', hint: '22 cases across 9 categories', onSelect: () => navigate('/library') },
      { id: 'quiz', label: 'Awareness Quiz', hint: '5 tracks, 22 questions', onSelect: () => navigate('/quiz') },
      { id: 'tips', label: 'Daily Cyber Tips', hint: '24 habits', onSelect: () => navigate('/tips') },
      { id: 'scenarios', label: 'Real-World Scenarios', hint: '10 walkthroughs', onSelect: () => navigate('/scenarios') },
      { id: 'reporting', label: 'Report a Scam (1930)', hint: '1930 & cybercrime.gov.in', onSelect: () => navigate('/reporting') },
      { id: 'history', label: 'History', hint: 'Opt-in saved reports', onSelect: () => navigate('/history') },
      { id: 'about', label: 'About & Methodology', hint: 'Architecture', onSelect: () => navigate('/about') },
      { id: 'privacy', label: 'Privacy Policy', hint: 'Data handling', onSelect: () => navigate('/privacy') },
      { id: 'terms', label: 'Terms of Service', hint: 'Usage terms', onSelect: () => navigate('/terms') },
    ],
    [navigate]
  );

  const header = (
    <header className="ca-navbar">
      <div className="ca-navbar-inner">
        <div className="ca-navbar-left">
          <AppLink to="/" className="ca-brand-lockup" aria-label="Sift home">
            <SiftLockup size="sm" />
          </AppLink>
        </div>

        <nav className="ca-navbar-center" aria-label="Primary navigation">
          {centerNav.map((item, idx) => (
            <div key={item.to} className="ca-nav-item-group">
              {idx > 0 ? <span className="ca-nav-sep" aria-hidden="true" /> : null}
              <AppLink
                to={item.to}
                className={`ca-nav-link ${item.active ? 'ca-nav-link--active' : ''}`}
                aria-current={item.active ? 'page' : undefined}
              >
                <span>{item.label}</span>
                {item.active ? (
                  <motion.span
                    layoutId="sift-nav-underline"
                    className="ca-nav-active-line"
                    transition={
                      reduced ? { duration: 0 } : { duration: DURATION_MICRO, ease: EASE_PRECISE }
                    }
                  />
                ) : null}
              </AppLink>
            </div>
          ))}
        </nav>

        <div className="ca-navbar-right">
          <ColorSchemeSwitch />
          <span className="ca-nav-sep ca-nav-sep--hide-sm" aria-hidden="true" />
          <AppLink
            to="/reporting"
            className={`ca-nav-report ${
              location.pathname === '/reporting' ? 'ca-nav-report--active' : ''
            }`}
          >
            Report a Scam
          </AppLink>
          <button
            type="button"
            className="ca-mobile-toggle"
            aria-label={mobileMenuOpen ? 'Close menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((v) => !v)}
          >
            <MorphIcon stateKey={mobileMenuOpen ? 'close' : 'menu'}>
              {mobileMenuOpen ? (
                <X size={18} strokeWidth={1.75} aria-hidden="true" />
              ) : (
                <Menu size={18} strokeWidth={1.75} aria-hidden="true" />
              )}
            </MorphIcon>
          </button>
        </div>
      </div>

      <AnimatePresence>
        {mobileMenuOpen ? (
          <motion.nav
            key="mobile-drawer"
            className="ca-mobile-drawer"
            aria-label="Mobile navigation"
            initial={reduced ? false : { opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduced ? undefined : { opacity: 0, y: -8 }}
            transition={reduced ? { duration: 0 } : CONTROLLED_SPRING}
            drag={reduced ? false : 'y'}
            dragConstraints={{ top: -24, bottom: 0 }}
            dragElastic={0.18}
            onDragEnd={(_, info) => {
              if (info.offset.y < -18 || info.velocity.y < -180) {
                setMobileMenuOpen(false);
              }
            }}
          >
            <div className="ca-mobile-links">
              {centerNav.map((item) => (
                <AppLink
                  key={item.to}
                  to={item.to}
                  className={`ca-mobile-link ${item.active ? 'ca-mobile-link--active' : ''}`}
                >
                  {item.label}
                </AppLink>
              ))}
              <AppLink to="/quiz" className="ca-mobile-link">
                Awareness Quiz
              </AppLink>
              <AppLink to="/tips" className="ca-mobile-link">
                Daily Cyber Tips
              </AppLink>
              <AppLink to="/scenarios" className="ca-mobile-link">
                Real-World Scenarios
              </AppLink>
              <AppLink to="/reporting" className="ca-mobile-link ca-mobile-link--report">
                Report a Scam (1930)
              </AppLink>
            </div>
          </motion.nav>
        ) : null}
      </AnimatePresence>
    </header>
  );

  const footer = (
    <Stack gap={6}>
      <div className="ca-footer-grid">
        <Stack gap={2}>
          <SiftLockup size="sm" />
          <p className="ui-small ui-muted">
            Clarity through scrutiny. Separating deception from truth across messages, links, and
            payment requests.
          </p>
          <p className="ui-small ui-muted">
            India Cyber Fraud Helpline: <span className="ui-mono">1930</span> —{' '}
            <a
              href="https://cybercrime.gov.in/"
              target="_blank"
              rel="noopener noreferrer"
              className="ui-link"
            >
              cybercrime.gov.in
            </a>
          </p>
        </Stack>

        <Stack gap={2}>
          <span className="ui-subheading">Inspector</span>
          <ul className="ca-footer-links ui-small">
            <li>
              <AppLink to="/inspector" className="ui-link">
                Scam Inspector
              </AppLink>
            </li>
            <li>
              <AppLink to="/inspector?mode=url" className="ui-link">
                URL &amp; QR Inspector
              </AppLink>
            </li>
            <li>
              <AppLink to="/history" className="ui-link">
                Opt-In Analysis History
              </AppLink>
            </li>
          </ul>
        </Stack>

        <Stack gap={2}>
          <span className="ui-subheading">Awareness</span>
          <ul className="ca-footer-links ui-small">
            <li>
              <AppLink to="/awareness" className="ui-link">
                Awareness Hub
              </AppLink>
            </li>
            <li>
              <AppLink to="/library" className="ui-link">
                Scam Library
              </AppLink>
            </li>
            <li>
              <AppLink to="/quiz" className="ui-link">
                Awareness Quiz
              </AppLink>
            </li>
            <li>
              <AppLink to="/tips" className="ui-link">
                Daily Cyber Tips
              </AppLink>
            </li>
            <li>
              <AppLink to="/scenarios" className="ui-link">
                Real-World Scenarios
              </AppLink>
            </li>
            <li>
              <AppLink to="/reporting" className="ui-link">
                Report a Scam (1930)
              </AppLink>
            </li>
          </ul>
        </Stack>

        <Stack gap={2}>
          <span className="ui-subheading">Governance</span>
          <ul className="ca-footer-links ui-small">
            <li>
              <AppLink to="/about" className="ui-link">
                About &amp; Limitations
              </AppLink>
            </li>
            <li>
              <AppLink to="/privacy" className="ui-link">
                Privacy Policy
              </AppLink>
            </li>
            <li>
              <AppLink to="/terms" className="ui-link">
                Terms of Service
              </AppLink>
            </li>
          </ul>
        </Stack>
      </div>

      <Separator decorative />

      <Row between gap={3}>
        <p className="ui-small ui-muted">
          Sift provides educational security analysis and never claims unverified senders are safe.
        </p>
        <span className="ui-small ui-mono ui-muted">Never share OTPs, UPI PINs, or passwords</span>
      </Row>
    </Stack>
  );

  return (
    <>
      <AnimatePresence>
        {showPendulumShift ? (
          <motion.div
            key="pendulum-shift"
            className="ca-pendulum-shift-veil"
            aria-hidden="true"
            initial={{ opacity: 1 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.11, ease: [0.22, 1, 0.36, 1] }}
          >
            <PendulumWaveLoader compact />
          </motion.div>
        ) : null}
      </AnimatePresence>
      <SitePage
        header={header}
        footer={footer}
        className={isHome ? 'ca-site-page--home' : undefined}
      >
        <div
          key={location.pathname}
          className={showPendulumShift ? 'ca-route-content ca-route-content--pending' : 'ca-route-content'}
        >
          {children}
        </div>
      </SitePage>
      <CommandPalette items={commandItems} placeholder="Jump to a tool or guide..." />
    </>
  );
}
