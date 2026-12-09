import { useEffect, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  ColorSchemeSwitch,
  CommandPalette,
  Row,
  Separator,
  SiteHeader,
  SitePage,
  Stack,
  type NavigationEntry,
} from './ui';
import { AppLink } from './AppLink';
import { SiftLockup } from './SiftBrand';

export function Layout({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const navigate = useNavigate();
  const isHome = location.pathname === '/';

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [location.pathname]);

  const awarenessActive =
    location.pathname === '/awareness' ||
    location.pathname.startsWith('/library') ||
    location.pathname === '/quiz' ||
    location.pathname === '/tips' ||
    location.pathname === '/scenarios';

  const navItems: NavigationEntry[] = useMemo(
    () => [
      {
        label: 'Inspector',
        href: '/inspector',
        current: location.pathname === '/inspector',
      },
      {
        label: 'Awareness',
        current: awarenessActive,
        links: [
          {
            label: 'Awareness Hub',
            href: '/awareness',
            description: 'Overview of all 4 learning modules',
          },
          {
            label: 'Scam Library',
            href: '/library',
            description: '22 scam patterns across 9 categories',
          },
          {
            label: 'Awareness Quiz',
            href: '/quiz',
            description: '4 question types across 5 security tracks',
          },
          {
            label: 'Daily Cyber Tips',
            href: '/tips',
            description: '24 practical habits organized by topic',
          },
          {
            label: 'Real-World Scenarios',
            href: '/scenarios',
            description: '10 step-by-step case walkthroughs',
          },
        ],
      },
      {
        label: 'Reporting 1930',
        href: '/reporting',
        current: location.pathname === '/reporting',
      },
      {
        label: 'History',
        href: '/history',
        current: location.pathname === '/history',
      },
    ],
    [location.pathname, awarenessActive]
  );

  const commandItems = useMemo(
    () => [
      { id: 'home', label: 'Home', hint: 'Overview', onSelect: () => navigate('/') },
      { id: 'inspector', label: 'Scam Inspector', hint: 'Inspect SMS, Email, WhatsApp', onSelect: () => navigate('/inspector') },
      { id: 'url-inspector', label: 'URL Inspection Engine', hint: 'Inspect a link', onSelect: () => navigate('/inspector?mode=url') },
      { id: 'awareness', label: 'Awareness Hub', hint: 'All 4 learning modules', onSelect: () => navigate('/awareness') },
      { id: 'library', label: 'Scam Library', hint: '22 cases · 9 categories', onSelect: () => navigate('/library') },
      { id: 'quiz', label: 'Awareness Quiz', hint: '5 tracks · 22 questions', onSelect: () => navigate('/quiz') },
      { id: 'tips', label: 'Daily Cyber Tips', hint: '24 habits', onSelect: () => navigate('/tips') },
      { id: 'scenarios', label: 'Real-World Scenarios', hint: '10 walkthroughs', onSelect: () => navigate('/scenarios') },
      { id: 'reporting', label: 'India Reporting Guide', hint: '1930 & cybercrime.gov.in', onSelect: () => navigate('/reporting') },
      { id: 'history', label: 'Analysis History', hint: 'Opt-in saved reports', onSelect: () => navigate('/history') },
      { id: 'about', label: 'About & Methodology', hint: 'Architecture', onSelect: () => navigate('/about') },
      { id: 'privacy', label: 'Privacy Policy', hint: 'Data handling', onSelect: () => navigate('/privacy') },
      { id: 'terms', label: 'Terms of Service', hint: 'Usage terms', onSelect: () => navigate('/terms') },
    ],
    [navigate]
  );

  const header = (
    <SiteHeader
      brand={
        <AppLink to="/" className="ui-logo ca-brand-lockup" aria-label="Sift home">
          <SiftLockup size="sm" />
        </AppLink>
      }
      items={navItems}
      link={<AppLink />}
      menuTitle="Sift"
      actions={<ColorSchemeSwitch />}
    />
  );

  const footer = (
    <Stack gap={6}>
      <div className="ca-footer-grid">
        <Stack gap={2}>
          <SiftLockup size="sm" />
          <p className="ui-small ui-muted">
            Understand the threat. Recognise the signs. Stay protected.
          </p>
          <p className="ui-small ui-muted">
            India Cyber Fraud Helpline: <span className="ui-mono">1930</span> &middot;{' '}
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
          <span className="ui-overline">Inspector</span>
          <ul className="ca-footer-links ui-small">
            <li>
              <AppLink to="/inspector" className="ui-link">
                Scam Inspector
              </AppLink>
            </li>
            <li>
              <AppLink to="/inspector?mode=url" className="ui-link">
                URL Inspection Engine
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
          <span className="ui-overline">Cyber Awareness</span>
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
                India Reporting Guide
              </AppLink>
            </li>
          </ul>
        </Stack>

        <Stack gap={2}>
          <span className="ui-overline">Governance</span>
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
          Sift provides educational security analysis and cannot guarantee that any message or website is safe
        </p>
        <span className="ui-small ui-mono ui-muted">Never share OTPs, UPI PINs, or passwords</span>
      </Row>
    </Stack>
  );

  return (
    <>
      <div key={`bar-${location.pathname}`} className="ca-route-bar" aria-hidden="true" />
      <SitePage
        header={header}
        footer={isHome ? undefined : footer}
        className={isHome ? 'ca-site-page--home' : undefined}
      >
        <div key={location.pathname} className="ca-page-transition">
          {children}
        </div>
      </SitePage>
      <CommandPalette items={commandItems} placeholder="Jump to a tool or guide..." />
    </>
  );
}
