import { useCallback, useEffect, useState } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'motion/react';
import { ColorSchemeProvider, ThemeStyle, Toaster, UIProvider } from './components/ui';
import { BrandIntro } from './components/BrandIntro';
import { Layout } from './components/Layout';
import { AboutPage } from './pages/AboutPage';
import { AwarenessPage } from './pages/AwarenessPage';
import { HistoryPage } from './pages/HistoryPage';
import { InspectorPage } from './pages/InspectorPage';
import { LandingPage } from './pages/LandingPage';
import { LibraryPage } from './pages/LibraryPage';
import { PrivacyPolicyPage } from './pages/PrivacyPolicyPage';
import { QuizPage } from './pages/QuizPage';
import { ReportingGuidePage } from './pages/ReportingGuidePage';
import { ScamDetailPage } from './pages/ScamDetailPage';
import { ScenariosPage } from './pages/ScenariosPage';
import { TermsPage } from './pages/TermsPage';
import { TipsPage } from './pages/TipsPage';

export const THEME = 'sui2-bf5d000-gw-pg-r20-d110-s175-ml';
const INTRO_STORAGE_KEY = 'sift_intro_seen';

function shouldShowIntroInitially(): boolean {
  if (typeof window === 'undefined') return false;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return false;
  // Bypass introduction for direct links to internal pages or query shortcuts
  if (window.location.pathname !== '/') return false;
  if (window.location.search.includes('autorun=1') || window.location.search.includes('sample=')) {
    return false;
  }
  try {
    return window.sessionStorage.getItem(INTRO_STORAGE_KEY) !== '1';
  } catch {
    return false;
  }
}

export function App() {
  const [introOpen, setIntroOpen] = useState<boolean>(shouldShowIntroInitially);

  const handleIntroFinished = useCallback(() => {
    try {
      window.sessionStorage.setItem(INTRO_STORAGE_KEY, '1');
    } catch {
      // Ignore storage access restrictions
    }
    setIntroOpen(false);
  }, []);

  useEffect(() => {
    const onReplay = () => {
      try {
        window.sessionStorage.removeItem(INTRO_STORAGE_KEY);
      } catch {
        // Ignore storage errors
      }
      setIntroOpen(true);
    };
    window.addEventListener('sift:replay-intro', onReplay);
    return () => window.removeEventListener('sift:replay-intro', onReplay);
  }, []);

  useEffect(() => {
    if (!introOpen) {
      document.documentElement.style.overflow = '';
      return;
    }
    document.documentElement.style.overflow = 'hidden';
    return () => {
      document.documentElement.style.overflow = '';
    };
  }, [introOpen]);

  return (
    <MotionConfig reducedMotion="user">
      <UIProvider>
        <ThemeStyle theme={THEME} />
        <ColorSchemeProvider>
          <BrandIntro open={introOpen} onFinished={handleIntroFinished} />
          <BrowserRouter>
            <Layout>
              <Routes>
                <Route path="/" element={<LandingPage />} />
                <Route path="/inspector" element={<InspectorPage />} />
                <Route path="/awareness" element={<AwarenessPage />} />
                <Route path="/history" element={<HistoryPage />} />
                <Route path="/library" element={<LibraryPage />} />
                <Route path="/library/:slug" element={<ScamDetailPage />} />
                <Route path="/quiz" element={<QuizPage />} />
                <Route path="/tips" element={<TipsPage />} />
                <Route path="/scenarios" element={<ScenariosPage />} />
                <Route path="/reporting" element={<ReportingGuidePage />} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="/privacy" element={<PrivacyPolicyPage />} />
                <Route path="/terms" element={<TermsPage />} />
              </Routes>
            </Layout>
          </BrowserRouter>
          <Toaster />
        </ColorSchemeProvider>
      </UIProvider>
    </MotionConfig>
  );
}

export default App;
