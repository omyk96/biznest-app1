import { useCallback, useEffect, useState } from 'react';
import {
  ExternalLink,
  FileText,
  Globe,
  Inbox,
  LayoutDashboard,
  LogOut,
  Menu,
  QrCode,
  Settings,
  ShoppingBag,
  X,
} from 'lucide-react';
import { BizNestLogo } from '../components/BizNestLogo.tsx';
import { EnquiriesView } from '../components/dashboard/EnquiriesView.tsx';
import { OverviewView } from '../components/dashboard/OverviewView.tsx';
import { ProductsView } from '../components/dashboard/ProductsView.tsx';
import { QrGeneratorView } from '../components/dashboard/QrGeneratorView.tsx';
import { QuotationGeneratorView } from '../components/dashboard/QuotationGeneratorView.tsx';
import { SettingsView } from '../components/dashboard/SettingsView.tsx';
import { WebsiteBuilderView } from '../components/dashboard/WebsiteBuilderView.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { dictionaries, SupportedLanguage } from '../lib/i18n.ts';
import { useRouter } from '../lib/router.tsx';
import { DashboardData } from '../types/biznest.ts';

export type DashboardTab =
  | 'overview'
  | 'website'
  | 'products'
  | 'qr'
  | 'quotations'
  | 'enquiries'
  | 'settings';

export function DashboardPage({ activeTab }: { activeTab: DashboardTab }) {
  const { user, loading: authLoading, authFetch, logout, setUserState } = useAuth();
  const { navigate } = useRouter();

  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const loadDashboard = useCallback(async () => {
    setError('');
    try {
      const res = await authFetch('/api/dashboard');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load workspace.');
      setDashboardData(data);
    } catch (err: any) {
      setError(err.message || 'Could not load dashboard.');
    } finally {
      setLoading(false);
    }
  }, [authFetch]);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      navigate('/login');
      return;
    }
    loadDashboard();
  }, [authLoading, user, navigate, loadDashboard]);

  const navigateTab = (tab: string) => {
    setMobileDrawerOpen(false);
    if (tab === 'overview') {
      navigate('/dashboard');
    } else {
      navigate(`/dashboard/${tab}`);
    }
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center">
        <div className="space-y-3 text-center">
          <BizNestLogo />
          <p className="text-sm text-slate-500">Loading your business workspace...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  const lang: SupportedLanguage = (dashboardData?.user?.preferredLang || user.preferredLang) === 'hi' ? 'hi' : 'en';
  const t = dictionaries[lang];

  const navItems: { id: DashboardTab; label: string; icon: React.ComponentType<{ className?: string }>; count?: number }[] = [
    { id: 'overview', label: t.nav.dashboard, icon: LayoutDashboard },
    { id: 'website', label: t.nav.website, icon: Globe },
    {
      id: 'products',
      label: t.nav.products,
      icon: ShoppingBag,
      count: dashboardData?.stats.productsCount,
    },
    { id: 'qr', label: t.nav.qr, icon: QrCode },
    {
      id: 'quotations',
      label: t.nav.quotations,
      icon: FileText,
      count: dashboardData?.stats.quotationsCount,
    },
    {
      id: 'enquiries',
      label: t.nav.enquiries,
      icon: Inbox,
      count: dashboardData?.stats.newEnquiriesCount,
    },
    { id: 'settings', label: t.nav.settings, icon: Settings },
  ];

  const SidebarContent = () => (
    <div className="flex flex-col h-full justify-between py-5 px-3.5">
      <div className="space-y-6">
        <div className="px-2 flex items-center justify-between">
          <button onClick={() => navigate('/')} className="focus:outline-none">
            <BizNestLogo />
          </button>
          <button
            type="button"
            onClick={() => setMobileDrawerOpen(false)}
            className="lg:hidden p-1.5 text-slate-500"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => navigateTab(item.id)}
                className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#0F172A] text-white'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-blue-300' : 'text-slate-400'}`} />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.count !== undefined && item.count > 0 && (
                  <span
                    className={`text-xs font-mono-tabular ${
                      active ? 'text-slate-300' : 'text-slate-400'
                    }`}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="pt-4 border-t border-slate-200 space-y-2 px-1">
        <div className="px-2 py-1">
          <p className="text-xs font-semibold text-slate-900 truncate">
            {dashboardData?.business?.name || user.name}
          </p>
          <p className="text-[11px] text-slate-500 truncate">{user.email}</p>
        </div>
        <button
          onClick={async () => {
            await logout();
            navigate('/');
          }}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:text-red-700 hover:bg-red-50 transition-colors"
        >
          <LogOut className="w-4 h-4" />
          {t.actions.signOut}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 bg-white border-r border-slate-200 no-print">
        <div className="sticky top-0 h-screen overflow-y-auto">
          <SidebarContent />
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div
            className="fixed inset-0 bg-slate-950/40"
            onClick={() => setMobileDrawerOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-white h-full border-r border-slate-200 z-10 overflow-y-auto">
            <SidebarContent />
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-slate-200 text-slate-700"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-xs sm:text-sm text-slate-500 truncate">
              <span>BizNest</span>
              <span className="mx-2">/</span>
              <span className="font-semibold text-slate-900">
                {navItems.find((n) => n.id === activeTab)?.label}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {dashboardData?.business?.slug && (
              <button
                onClick={() => navigate(`/b/${dashboardData.business!.slug}`)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
              >
                <span className="hidden sm:inline">Public Page</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-6xl w-full mx-auto">
          {error && (
            <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700 flex items-center justify-between gap-4">
              <span>{error}</span>
              <button
                onClick={loadDashboard}
                className="text-xs font-semibold underline shrink-0"
              >
                Retry
              </button>
            </div>
          )}

          {dashboardData && (
            <>
              {activeTab === 'overview' && (
                <OverviewView data={dashboardData} onNavigateTab={navigateTab} />
              )}
              {activeTab === 'website' && (
                <WebsiteBuilderView
                  business={dashboardData.business}
                  testimonials={dashboardData.testimonials || []}
                  userEmail={dashboardData.user.email}
                  onSaved={loadDashboard}
                />
              )}
              {activeTab === 'products' && (
                <ProductsView
                  business={dashboardData.business}
                  products={dashboardData.products}
                  onChanged={loadDashboard}
                  onGoToWebsite={() => navigateTab('website')}
                />
              )}
              {activeTab === 'qr' && (
                <QrGeneratorView
                  business={dashboardData.business}
                  products={dashboardData.products}
                  onGoToWebsite={() => navigateTab('website')}
                />
              )}
              {activeTab === 'quotations' && (
                <QuotationGeneratorView
                  business={dashboardData.business}
                  products={dashboardData.products}
                  quotations={dashboardData.quotations}
                  onChanged={loadDashboard}
                  onGoToWebsite={() => navigateTab('website')}
                />
              )}
              {activeTab === 'enquiries' && (
                <EnquiriesView
                  business={dashboardData.business}
                  enquiries={dashboardData.enquiries}
                  onChanged={loadDashboard}
                  onGoToWebsite={() => navigateTab('website')}
                />
              )}
              {activeTab === 'settings' && (
                <SettingsView
                  user={dashboardData.user}
                  onUpdated={(updatedUser) => {
                    setUserState(updatedUser);
                    setDashboardData((prev) => (prev ? { ...prev, user: updatedUser } : prev));
                  }}
                />
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
