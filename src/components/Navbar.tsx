import { Menu, X } from 'lucide-react';
import { useState } from 'react';

export type AppRoute = 'landing' | 'calculator' | 'methodology' | 'docs' | 'report';

interface NavbarProps {
  currentRoute: AppRoute;
  onNavigate: (route: AppRoute, sectionId?: string) => void;
}

export function Navbar({ currentRoute, onNavigate }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLink = (route: AppRoute, sectionId?: string) => {
    setMobileOpen(false);
    onNavigate(route, sectionId);
  };

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur-md dark:border-slate-800/80 dark:bg-[#070B14]/90">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-6 py-4">
        <button
          type="button"
          onClick={() => handleLink('landing')}
          className="font-display text-lg font-bold tracking-tight text-slate-950 whitespace-nowrap shrink-0 transition-opacity hover:opacity-80 focus-visible:outline-2 focus-visible:outline-blue-500 dark:text-white"
        >
          Meterline
        </button>

        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300"
        >
          <button
            type="button"
            onClick={() => handleLink('landing', 'product')}
            className="whitespace-nowrap shrink-0 transition-colors hover:text-slate-950 hover:underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-blue-500 dark:hover:text-white"
          >
            Product
          </button>
          <button
            type="button"
            onClick={() => handleLink('landing', 'how-it-works')}
            className="whitespace-nowrap shrink-0 transition-colors hover:text-slate-950 hover:underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-blue-500 dark:hover:text-white"
          >
            How it works
          </button>
          <button
            type="button"
            onClick={() => handleLink('methodology')}
            className={`whitespace-nowrap shrink-0 transition-colors hover:text-slate-950 hover:underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-blue-500 dark:hover:text-white ${
              currentRoute === 'methodology' ? 'text-blue-600 dark:text-blue-400' : ''
            }`}
          >
            Pricing
          </button>
          <button
            type="button"
            onClick={() => handleLink('docs')}
            className={`whitespace-nowrap shrink-0 transition-colors hover:text-slate-950 hover:underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-blue-500 dark:hover:text-white ${
              currentRoute === 'docs' ? 'text-blue-600 dark:text-blue-400' : ''
            }`}
          >
            Documentation
          </button>
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => handleLink('calculator')}
            className="hidden md:inline-flex items-center justify-center rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-blue-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500"
          >
            Get started
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-700 md:hidden dark:border-slate-800 dark:text-slate-200"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-6 py-4 md:hidden dark:border-slate-800 dark:bg-[#070B14]">
          <div className="flex flex-col gap-3 text-sm font-medium text-slate-700 dark:text-slate-300">
            <button
              type="button"
              onClick={() => handleLink('landing', 'product')}
              className="py-2 text-left hover:text-slate-950 dark:hover:text-white"
            >
              Product
            </button>
            <button
              type="button"
              onClick={() => handleLink('landing', 'how-it-works')}
              className="py-2 text-left hover:text-slate-950 dark:hover:text-white"
            >
              How it works
            </button>
            <button
              type="button"
              onClick={() => handleLink('methodology')}
              className="py-2 text-left hover:text-slate-950 dark:hover:text-white"
            >
              Pricing
            </button>
            <button
              type="button"
              onClick={() => handleLink('docs')}
              className="py-2 text-left hover:text-slate-950 dark:hover:text-white"
            >
              Documentation
            </button>
            <button
              type="button"
              onClick={() => handleLink('calculator')}
              className="mt-1 inline-flex w-full items-center justify-center rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-500"
            >
              Get started
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
