import { useCallback, useEffect, useState } from 'react';
import { CalculatorWorkspace } from './components/CalculatorWorkspace.tsx';
import { DocsViewerPage } from './components/DocsViewerPage.tsx';
import { Footer } from './components/Footer.tsx';
import { LandingPage } from './components/LandingPage.tsx';
import { MethodologyPage } from './components/MethodologyPage.tsx';
import { Navbar, type AppRoute } from './components/Navbar.tsx';
import { PublicReportView } from './components/PublicReportView.tsx';
import { ToastProvider } from './components/ToastContext.tsx';

function parseLocation(): { route: AppRoute; reportId: string | null } {
  const path = window.location.pathname;
  const reportMatch = path.match(/^\/report\/([a-zA-Z0-9_-]+)\/?$/);
  if (reportMatch) {
    return { route: 'report', reportId: reportMatch[1] };
  }
  if (path.startsWith('/calculator')) {
    return { route: 'calculator', reportId: null };
  }
  if (path.startsWith('/methodology') || path.startsWith('/pricing')) {
    return { route: 'methodology', reportId: null };
  }
  if (path.startsWith('/docs')) {
    return { route: 'docs', reportId: null };
  }
  return { route: 'landing', reportId: null };
}

export default function App() {
  const initial = parseLocation();
  const [route, setRoute] = useState<AppRoute>(initial.route);
  const [reportId, setReportId] = useState<string | null>(initial.reportId);

  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    try {
      const saved = localStorage.getItem('meterline_theme');
      if (saved === 'light' || saved === 'dark') {
        return saved;
      }
    } catch {
      // Ignore
    }
    return 'dark';
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('meterline_theme', theme);
    } catch {
      // Ignore
    }
  }, [theme]);

  useEffect(() => {
    const handlePop = () => {
      const next = parseLocation();
      setRoute(next.route);
      setReportId(next.reportId);
    };
    window.addEventListener('popstate', handlePop);
    return () => window.removeEventListener('popstate', handlePop);
  }, []);

  const navigate = useCallback((nextRoute: AppRoute, sectionId?: string, nextReportId?: string) => {
    let targetPath = '/';
    if (nextRoute === 'calculator') targetPath = '/calculator';
    else if (nextRoute === 'methodology') targetPath = '/methodology';
    else if (nextRoute === 'docs') targetPath = '/docs';
    else if (nextRoute === 'report' && nextReportId) targetPath = `/report/${nextReportId}`;

    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }

    setRoute(nextRoute);
    setReportId(nextReportId ?? null);

    if (sectionId) {
      requestAnimationFrame(() => {
        setTimeout(() => {
          document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
        }, 40);
      });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const toggleTheme = () => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));

  return (
    <ToastProvider>
      <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900 transition-colors duration-150 dark:bg-[#070B14] dark:text-slate-100">
        <Navbar currentRoute={route} onNavigate={(r, s) => navigate(r, s)} />

        <div className="flex-1">
          {route === 'landing' && (
            <LandingPage
              onStartCalculator={() => navigate('calculator')}
              onNavigate={(r, s) => navigate(r, s)}
            />
          )}
          {route === 'calculator' && (
            <CalculatorWorkspace
              theme={theme}
              onToggleTheme={toggleTheme}
              onOpenPublicReport={(id) => navigate('report', undefined, id)}
            />
          )}
          {route === 'methodology' && (
            <MethodologyPage onOpenCalculator={() => navigate('calculator')} />
          )}
          {route === 'docs' && (
            <DocsViewerPage onOpenCalculator={() => navigate('calculator')} />
          )}
          {route === 'report' && reportId && (
            <PublicReportView
              reportId={reportId}
              onStartOwnAudit={() => navigate('calculator')}
            />
          )}
        </div>

        <Footer
          theme={theme}
          onToggleTheme={toggleTheme}
          onNavigate={(r, s) => navigate(r, s)}
        />
      </div>
    </ToastProvider>
  );
}
