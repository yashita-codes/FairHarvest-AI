import { useState, type ReactNode } from 'react';
import {
  ArrowLeft,
  BarChart3,
  Bookmark,
  Bot,
  Calculator,
  GitCompareArrows,
  LayoutDashboard,
  Menu,
  TrendingUp,
  X,
} from 'lucide-react';
import { BIHAR_DISTRICTS, SUPPORTED_CROPS } from '../../data/biharMarketData';
import { FairHarvestLogo } from '../FairHarvestLogo';
import type {
  BiharDistrict,
  FarmerProfile,
  SupportedCrop,
} from '../../types/market';

export type DashboardRoute =
  | '/dashboard'
  | '/dashboard/prices'
  | '/dashboard/compare'
  | '/dashboard/calculator'
  | '/dashboard/insights'
  | '/dashboard/advisor'
  | '/dashboard/saved';

interface DashboardLayoutProps {
  activeRoute: DashboardRoute;
  profile: FarmerProfile;
  onUpdateProfile: (next: FarmerProfile) => void;
  savedCount: number;
  onNavigate: (path: string) => void;
  children: ReactNode;
}

const NAV_ITEMS: Array<{
  path: DashboardRoute;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { path: '/dashboard', label: 'Overview', icon: LayoutDashboard },
  { path: '/dashboard/prices', label: 'Market Prices', icon: BarChart3 },
  { path: '/dashboard/compare', label: 'Compare Markets', icon: GitCompareArrows },
  { path: '/dashboard/calculator', label: 'Profit Calculator', icon: Calculator },
  { path: '/dashboard/insights', label: 'Market Insights', icon: TrendingUp },
  { path: '/dashboard/advisor', label: 'AI Assistant', icon: Bot },
  { path: '/dashboard/saved', label: 'My Saved Comparisons', icon: Bookmark },
];

export function DashboardLayout({
  activeRoute,
  profile,
  onUpdateProfile,
  savedCount,
  onNavigate,
  children,
}: DashboardLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const activeNav = NAV_ITEMS.find((item) => item.path === activeRoute) || NAV_ITEMS[0];

  const handleNavClick = (path: string) => {
    setSidebarOpen(false);
    onNavigate(path);
  };

  return (
    <div className="min-h-screen bg-[#FAFAF7] text-[#1C1917] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-stone-200 bg-white">
        <div className="flex h-16 items-center gap-2.5 border-b border-stone-200 px-5">
          <button
            type="button"
            onClick={() => handleNavClick('/')}
            className="flex items-center gap-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-800 rounded-md"
          >
            <FairHarvestLogo className="h-8 w-8 shrink-0" />
            <span className="font-display text-lg font-bold tracking-tight text-[#14532D] whitespace-nowrap">
              FairHarvest AI
            </span>
          </button>
        </div>

        <nav aria-label="Dashboard navigation" className="flex-1 px-3 py-5 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeRoute === item.path;
            return (
              <button
                key={item.path}
                type="button"
                onClick={() => handleNavClick(item.path)}
                className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#14532D] text-white'
                    : 'text-stone-700 hover:bg-stone-100 hover:text-stone-900'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0 truncate">
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.path === '/dashboard/saved' && savedCount > 0 ? (
                  <span
                    className={`font-mono tabular-nums text-xs ${
                      active ? 'text-amber-300' : 'text-stone-500'
                    }`}
                  >
                    {savedCount}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-stone-200 p-4 space-y-3">
          <div className="rounded-lg border border-stone-200 bg-[#FAFAF7] p-3 text-xs space-y-1.5">
            <div className="font-semibold text-stone-900">Active Crop Profile</div>
            <div className="text-stone-600">
              {profile.crop} · {profile.district}
            </div>
            <div className="font-mono tabular-nums text-stone-600">
              {profile.availableForSaleQtl} qtl for sale
            </div>
          </div>

          <button
            type="button"
            onClick={() => handleNavClick('/')}
            className="flex w-full items-center gap-2 rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Public Site
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-72 max-w-[85vw] bg-white border-r border-stone-200 flex flex-col">
            <div className="flex h-14 items-center justify-between border-b border-stone-200 px-4">
              <div className="flex items-center gap-2">
                <FairHarvestLogo className="h-7 w-7" />
                <span className="font-display text-base font-bold text-[#14532D]">
                  FairHarvest AI
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                className="rounded-lg p-1.5 text-stone-600 hover:bg-stone-100"
                aria-label="Close dashboard menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <nav className="flex-1 p-3 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeRoute === item.path;
                return (
                  <button
                    key={item.path}
                    type="button"
                    onClick={() => handleNavClick(item.path)}
                    className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium ${
                      active
                        ? 'bg-[#14532D] text-white'
                        : 'text-stone-700 hover:bg-stone-100'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="h-4 w-4" />
                      <span>{item.label}</span>
                    </span>
                    {item.path === '/dashboard/saved' && savedCount > 0 ? (
                      <span className="font-mono tabular-nums text-xs">{savedCount}</span>
                    ) : null}
                  </button>
                );
              })}
            </nav>

            <div className="border-t border-stone-200 p-4">
              <button
                type="button"
                onClick={() => handleNavClick('/')}
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs font-semibold text-stone-700"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to Public Site
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-stone-200 bg-white/95 backdrop-blur-sm px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden inline-flex h-10 w-10 items-center justify-center rounded-lg border border-stone-200 text-stone-700 hover:bg-stone-50"
              aria-label="Open dashboard menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 text-xs sm:text-sm text-stone-500 truncate">
              <span>Dashboard</span>
              <span aria-hidden="true">/</span>
              <span className="font-semibold text-stone-900 truncate">{activeNav.label}</span>
            </div>
          </div>

          {/* Instant Crop & District Switcher */}
          <div className="flex items-center gap-2 shrink-0">
            <label htmlFor="top-crop-switch" className="sr-only">
              Active crop
            </label>
            <select
              id="top-crop-switch"
              value={profile.crop}
              onChange={(e) =>
                onUpdateProfile({
                  ...profile,
                  crop: e.target.value as SupportedCrop,
                })
              }
              className="rounded-lg border border-stone-300 bg-[#FAFAF7] px-2.5 py-1.5 text-xs font-semibold text-stone-800 focus:border-[#14532D] focus:outline-none"
            >
              {SUPPORTED_CROPS.map((crop) => (
                <option key={crop} value={crop}>
                  {crop}
                </option>
              ))}
            </select>

            <label htmlFor="top-district-switch" className="sr-only">
              Active district
            </label>
            <select
              id="top-district-switch"
              value={profile.district}
              onChange={(e) =>
                onUpdateProfile({
                  ...profile,
                  district: e.target.value as BiharDistrict,
                })
              }
              className="hidden sm:block rounded-lg border border-stone-300 bg-[#FAFAF7] px-2.5 py-1.5 text-xs font-medium text-stone-800 focus:border-[#14532D] focus:outline-none"
            >
              {BIHAR_DISTRICTS.map((dist) => (
                <option key={dist} value={dist}>
                  {dist}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => handleNavClick('/guides')}
              className="hidden md:inline-flex rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-50 whitespace-nowrap"
            >
              Guides
            </button>
          </div>
        </header>

        <main className="flex-1 mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
