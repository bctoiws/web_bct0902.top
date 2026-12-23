import React, { Suspense, useEffect } from 'react';
import { BrowserRouter, MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from '../../context/AuthContext';
import { LocaleProvider } from '../../i18n/LocaleContext';
import type { Locale } from '../../i18n/config';
import AdminLogin from '../admin/AdminLogin';

const AdminDashboard = React.lazy(() => import('../admin/AdminDashboard'));
const ProjectCMS = React.lazy(() => import('../../pages/admin/ProjectCMS'));
const NotFound = React.lazy(() => import('../../pages/NotFound'));

function OriginalAppShell({ locale }: { locale: Locale }) {
  const { isAdmin, authLoading, logout, currentUser } = useAuth();
  const isVi = locale === 'vi';

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', 'light');
  }, []);

  if (authLoading) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#faf7f2] text-sm text-[#78716c]">
        {isVi ? 'Đang kiểm tra quyền quản trị...' : 'Checking admin session...'}
      </div>
    );
  }

  return (
    <Suspense
      fallback={
        <div className="flex min-h-dvh items-center justify-center bg-[#faf7f2] text-sm text-[#78716c]">
          {isVi ? 'Đang tải...' : 'Loading...'}
        </div>
      }
    >
      <Routes>
        <Route
          path="/admin"
          element={
            isAdmin ? (
              <AdminDashboard
                locale={locale}
                adminEmail={(currentUser as { email?: string } | null)?.email}
                onLogout={logout}
              />
            ) : (
              <AdminLogin locale={locale} />
            )
          }
        />
        <Route
          path="/admin/projects/edit/:id"
          element={isAdmin ? <ProjectCMS /> : <AdminLogin locale={locale} />}
        />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  );
}

interface Props {
  locale: Locale;
}

export default function OriginalAppPage({ locale }: Props) {
  const RouterWrapper = typeof window !== 'undefined' ? BrowserRouter : MemoryRouter;
  const routerProps = typeof window !== 'undefined' ? { basename: `/${locale}` } : {};

  return (
    <RouterWrapper {...routerProps}>
      <LocaleProvider locale={locale}>
        <AuthProvider>
          <OriginalAppShell locale={locale} />
        </AuthProvider>
      </LocaleProvider>
    </RouterWrapper>
  );
}
