/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { AuthProvider } from './context/AuthContext.tsx';
import { RouterProvider, useRouter } from './lib/router.tsx';
import { AuthPage } from './pages/AuthPages.tsx';
import { DashboardPage, DashboardTab } from './pages/DashboardLayout.tsx';
import { LandingPage } from './pages/LandingPage.tsx';
import { PublicBusinessPage } from './pages/PublicBusinessPage.tsx';

function AppRoutes() {
  const { pathname } = useRouter();

  if (pathname === '/login') {
    return <AuthPage mode="login" />;
  }
  if (pathname === '/register') {
    return <AuthPage mode="register" />;
  }

  if (pathname.startsWith('/b/')) {
    const slug = pathname.slice(3).replace(/\/+$/, '');
    return <PublicBusinessPage slug={slug || 'urban-salon'} />;
  }

  if (pathname === '/dashboard' || pathname.startsWith('/dashboard/')) {
    const sub = pathname.replace(/^\/dashboard\/?/, '').split('/')[0] || 'overview';
    const validTabs: DashboardTab[] = [
      'overview',
      'website',
      'products',
      'qr',
      'quotations',
      'enquiries',
      'settings',
    ];
    const tab: DashboardTab = validTabs.includes(sub as DashboardTab)
      ? (sub as DashboardTab)
      : 'overview';
    return <DashboardPage activeTab={tab} />;
  }

  return <LandingPage />;
}

export default function App() {
  return (
    <AuthProvider>
      <RouterProvider>
        <AppRoutes />
      </RouterProvider>
    </AuthProvider>
  );
}
