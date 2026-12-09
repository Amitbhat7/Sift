import { useCallback, useEffect, useState } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AgentBridge, ColorSchemeProvider, ThemeStyle, Toaster, UIProvider } from './components/ui';
import { Layout } from './components/Layout';
import { SplashScreen, type SplashPhase } from './components/SplashScreen';
import { AboutPage } from './pages/AboutPage';
import { AwarenessPage } from './pages/AwarenessPage';
import { HistoryPage } from './pages/HistoryPage';
import { HomePage } from './pages/HomePage';
import { InspectorPage } from './pages/InspectorPage';
import { LibraryPage } from './pages/LibraryPage';
import { PrivacyPolicyPage } from './pages/PrivacyPolicyPage';
import { QuizPage } from './pages/QuizPage';
import { ReportingGuidePage } from './pages/ReportingGuidePage';
import { ScamDetailPage } from './pages/ScamDetailPage';
import { ScenariosPage } from './pages/ScenariosPage';
import { TermsPage } from './pages/TermsPage';
import { TipsPage } from './pages/TipsPage';

export const THEME = 'sui2-bf5d000-gw-pg-r20-d110-s175-ml';

export function App() {
  const [splashPhase, setSplashPhase] = useState<SplashPhase>(() => {
    if (typeof window === 'undefined') return 'done';
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return 'done';
    }
    if (window.location.search.includes('autorun=1')) {
      return 'done';
    }
    return 'enter';
  });

  const handleStartExit = useCallback(() => {
    setSplashPhase((prev) => (prev === 'enter' ? 'exit' : prev));
  }, []);

  useEffect(() => {
    const onReplay = () => {
      setSplashPhase('enter');
    };
    window.addEventListener('sift:replay-intro', onReplay);
    return () => window.removeEventListener('sift:replay-intro', onReplay);
  }, []);

  useEffect(() => {
    if (splashPhase !== 'exit') return;
    const doneTimer = window.setTimeout(() => setSplashPhase('done'), 760);
    return () => window.clearTimeout(doneTimer);
  }, [splashPhase]);

  useEffect(() => {
    if (splashPhase === 'done') {
      document.documentElement.style.overflow = '';
      return;
    }
    document.documentElement.style.overflow = 'hidden';
    return () => {
      document.documentElement.style.overflow = '';
    };
  }, [splashPhase]);

  return (
    <UIProvider>
      <ThemeStyle theme={THEME} />
      <ColorSchemeProvider>
        <SplashScreen phase={splashPhase} onStartExit={handleStartExit} />
        {splashPhase !== 'enter' ? (
          <div className={splashPhase === 'exit' ? 'ca-app-reveal' : undefined}>
            <BrowserRouter>
              <Layout>
                <Routes>
                  <Route path="/" element={<HomePage />} />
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
          </div>
        ) : null}
        <Toaster />
        <AgentBridge />
      </ColorSchemeProvider>
    </UIProvider>
  );
}

export default App;
