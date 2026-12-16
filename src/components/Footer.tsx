import { Moon, Sun } from 'lucide-react';
import type { AppRoute } from './Navbar.tsx';

interface FooterProps {
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onNavigate: (route: AppRoute, sectionId?: string) => void;
}

export function Footer({ theme, onToggleTheme, onNavigate }: FooterProps) {
  return (
    <footer className="border-t border-slate-200 bg-white/60 py-10 dark:border-slate-800/80 dark:bg-[#070B14]">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-6 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="font-display text-base font-bold text-slate-900 dark:text-white">
            Meterline
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Deterministic LLM cost optimization · Published provider pricing verified 2026-12-15
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-6 text-xs font-medium text-slate-600 dark:text-slate-400">
          <button
            type="button"
            onClick={() => onNavigate('calculator')}
            className="transition-colors hover:text-slate-950 dark:hover:text-white"
          >
            Calculator
          </button>
          <button
            type="button"
            onClick={() => onNavigate('methodology')}
            className="transition-colors hover:text-slate-950 dark:hover:text-white"
          >
            Pricing Methodology
          </button>
          <button
            type="button"
            onClick={() => onNavigate('docs')}
            className="transition-colors hover:text-slate-950 dark:hover:text-white"
          >
            Documentation
          </button>
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-100 dark:border-slate-800 dark:text-slate-300 dark:hover:border-slate-700 dark:hover:bg-slate-900"
          >
            {theme === 'dark' ? (
              <>
                <Sun className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Light mode</span>
              </>
            ) : (
              <>
                <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Dark mode</span>
              </>
            )}
          </button>
        </div>
      </div>
    </footer>
  );
}
