import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  Milk,
  IndianRupee,
  BookOpen,
  Truck,
  BarChart3,
  Settings,
  LogOut,
  Menu,
  X,
  Droplets,
  UserCircle2,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import ThemeToggle from './ThemeToggle';
import LanguageToggle from './LanguageToggle';

const ADMIN_LINKS = [
  { to: '/admin', labelKey: 'dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/collections', labelKey: 'milkCollection', icon: Milk },
  { to: '/admin/farmers', labelKey: 'farmers', icon: Users },
  { to: '/admin/payments', labelKey: 'payments', icon: IndianRupee },
  { to: '/admin/ledger', labelKey: 'farmerLedger', icon: BookOpen },
  { to: '/admin/dispatch', labelKey: 'sudhaDispatch', icon: Truck },
  { to: '/admin/rate-chart', labelKey: 'rateChart', icon: SlidersHorizontal },
  { to: '/admin/reports', labelKey: 'reports', icon: BarChart3 },
  { to: '/admin/settings', labelKey: 'backupLogs', icon: Settings },
];

const FARMER_LINKS = [
  { to: '/farmer', labelKey: 'dashboard', icon: LayoutDashboard, end: true },
  { to: '/farmer/milk', labelKey: 'milkDetails', icon: Milk },
  { to: '/farmer/payments', labelKey: 'payments', icon: IndianRupee },
  { to: '/farmer/profile', labelKey: 'myProfile', icon: UserCircle2 },
];

export default function Layout({ children }) {
  const { user, logout } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  if (user?.role === 'farmer') {
    return (
      <div className="min-h-screen bg-[#F4F7F6] pb-24 md:pb-10">
        {/* Next-Gen Frosted Farmer Topbar */}
        <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md no-print">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-[#0F5132] to-emerald-500 text-white shadow-md shadow-emerald-700/25">
                <Droplets className="h-5 w-5" />
              </div>
              <div>
                <div className="text-base font-extrabold tracking-tight text-slate-900">{t('appTitle')}</div>
                <div className="text-[11px] font-semibold text-emerald-700">Lohra, Harnaut</div>
              </div>
            </div>

            <nav className="hidden items-center gap-1 rounded-2xl bg-slate-100/90 p-1 md:flex">
              {FARMER_LINKS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition-all ${
                      isActive
                        ? 'bg-white text-emerald-800 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`
                  }
                >
                  <item.icon className="h-4 w-4" />
                  {t(item.labelKey)}
                </NavLink>
              ))}
            </nav>

            <div className="flex items-center gap-2.5">
              <div className="flex items-center gap-2.5 rounded-2xl border border-slate-200 bg-slate-50/80 py-1.5 pl-1.5 pr-3">
                <img
                  src="/images/farmer_avatar.jpg"
                  alt={user.name}
                  className="h-8 w-8 rounded-xl object-cover ring-2 ring-white"
                />
                <div className="text-left leading-tight">
                  <div className="text-xs font-extrabold text-slate-900">{user.name}</div>
                  <div className="text-[11px] font-bold text-emerald-700">{user.farmerCode}</div>
                </div>
              </div>
              <LanguageToggle />
              <ThemeToggle />
              <button
                type="button"
                onClick={handleLogout}
                aria-label={t('logout')}
                title={t('logout')}
                className="rounded-xl border border-slate-200 bg-white p-2.5 text-slate-500 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-6xl p-4 sm:p-6">{children}</main>

        {/* Mobile Bottom Floating Navigation */}
        <nav className="fixed bottom-3 left-3 right-3 z-30 grid grid-cols-4 rounded-2xl border border-slate-200/90 bg-white/95 p-1.5 shadow-elevated backdrop-blur-md md:hidden no-print">
          {FARMER_LINKS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-1 rounded-xl py-2 text-[11px] font-bold transition-all ${
                  isActive
                    ? 'bg-gradient-to-r from-[#0F5132] to-emerald-600 text-white shadow-sm'
                    : 'text-slate-500 hover:text-slate-800'
                }`
              }
            >
              <item.icon className="h-4 w-4" />
              <span className="truncate max-w-[72px]">{t(item.labelKey).split(' ')[0]}</span>
            </NavLink>
          ))}
        </nav>
      </div>
    );
  }

  // Next-Gen Deep Forest-Emerald Admin Sidebar
  return (
    <div className="flex min-h-screen bg-[#F4F7F6]">
      <aside className="hidden w-68 shrink-0 flex-col bg-gradient-to-b from-[#06221A] via-[#0B3126] to-[#0F3F32] text-white lg:flex no-print shadow-2xl">
        <div className="flex items-center gap-3 border-b border-white/10 px-6 py-5">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-600 text-white shadow-lg shadow-emerald-950/50">
            <Droplets className="h-6 w-6" />
          </div>
          <div>
            <div className="text-lg font-extrabold tracking-tight">{t('appTitle')}</div>
            <div className="flex items-center gap-1 text-[11px] font-semibold text-emerald-300">
              <Sparkles className="h-3 w-3" /> Lohra, Harnaut
            </div>
          </div>
        </div>

        <nav className="space-y-1.5 px-3.5 py-5">
          {ADMIN_LINKS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition-all duration-150 ${
                  isActive
                    ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-lg shadow-emerald-950/40'
                    : 'text-emerald-100/75 hover:bg-white/10 hover:text-white'
                }`
              }
            >
              <item.icon className="h-5 w-5 shrink-0" />
              {t(item.labelKey)}
            </NavLink>
          ))}

          <div className="pt-2 mt-2 border-t border-white/10">
            <button
              type="button"
              onClick={handleLogout}
              className="flex w-full items-center gap-3 rounded-xl bg-red-500/15 px-4 py-3 text-sm font-bold text-red-200 transition hover:bg-red-500 hover:text-white"
            >
              <LogOut className="h-5 w-5 shrink-0" />
              {t('logout')}
            </button>
          </div>
        </nav>

        <div className="mt-auto border-t border-white/10 p-4">
          <div className="rounded-xl bg-white/10 px-3.5 py-2.5 text-xs border border-white/10">
            <div className="text-emerald-200/80">{t('dairyOwner')}</div>
            <div className="font-bold text-white truncate">Aakash Kumar ({user?.username})</div>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden no-print">
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
          <aside className="relative z-10 flex w-72 flex-col bg-gradient-to-b from-[#06221A] to-[#0F3F32] text-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
              <div className="flex items-center gap-2.5">
                <Droplets className="h-6 w-6 text-emerald-400" />
                <span className="text-lg font-extrabold">{t('appTitle')}</span>
              </div>
              <button type="button" onClick={() => setMobileOpen(false)} className="rounded-lg p-1 text-emerald-100 hover:bg-white/10">
                <X className="h-6 w-6" />
              </button>
            </div>
            <nav className="space-y-1 p-3 overflow-y-auto">
              {ADMIN_LINKS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold ${
                      isActive ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-md' : 'text-emerald-100 hover:bg-white/10'
                    }`
                  }
                >
                  <item.icon className="h-5 w-5" />
                  {t(item.labelKey)}
                </NavLink>
              ))}
              <div className="pt-2 mt-2 border-t border-white/10">
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex w-full items-center gap-3 rounded-xl bg-red-500/20 px-4 py-3 text-sm font-bold text-red-200 hover:bg-red-500 hover:text-white"
                >
                  <LogOut className="h-5 w-5" />
                  {t('logout')}
                </button>
              </div>
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex flex-1 flex-col min-w-0">
        {/* Desktop top bar with Language & Theme Toggle on right */}
        <header className="hidden lg:flex items-center justify-between border-b border-slate-200/80 bg-white/90 px-8 py-3 backdrop-blur-md no-print">
          <div className="text-xs font-bold text-slate-500">
            {t('adminHeaderSub')}
          </div>
          <div className="flex items-center gap-2">
            <LanguageToggle />
            <ThemeToggle />
          </div>
        </header>

        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-slate-200/80 bg-white/90 px-4 py-3 backdrop-blur-md lg:hidden no-print">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="rounded-xl border border-slate-200 bg-white p-2 text-slate-700 shadow-sm"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="flex items-center gap-2 font-extrabold text-slate-900">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-700 text-white">
              <Droplets className="h-4 w-4" />
            </div>
            {t('appTitle')}
          </div>
          <div className="flex items-center gap-1.5">
            <LanguageToggle />
            <ThemeToggle />
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-xl border border-slate-200 bg-white p-2 text-slate-600"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
