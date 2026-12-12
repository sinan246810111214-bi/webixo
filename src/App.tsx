import React, { useEffect } from 'react';
import { WebixoErrorBoundary, WebixoProvider } from './context/WebixoContext';
import { navigateTo, usePathname } from './lib/utils';
import { LandingPage } from './components/landing/LandingPage';
import { UserDashboard } from './components/dashboard/UserDashboard';
import { SuperAdminPanel } from './components/admin/SuperAdminPanel';
import { PublicSitePage } from './components/public/PublicSitePage';

function AppRouter() {
  const pathname = usePathname();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1' && pathname === '/') {
      navigateTo('/dashboard');
    }
  }, [pathname]);

  if (pathname === '/dashboard' || pathname.startsWith('/dashboard/')) {
    return <UserDashboard />;
  }

  if (pathname === '/admin' || pathname.startsWith('/admin/')) {
    return <SuperAdminPanel />;
  }

  const siteMatch = pathname.match(/^\/site\/([a-z0-9-]+)\/?$/i);
  if (siteMatch) {
    return <PublicSitePage slug={siteMatch[1].toLowerCase()} />;
  }

  return <LandingPage />;
}

export default function App() {
  return (
    <WebixoErrorBoundary>
      <WebixoProvider>
        <AppRouter />
      </WebixoProvider>
    </WebixoErrorBoundary>
  );
}
