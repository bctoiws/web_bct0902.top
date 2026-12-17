import React, { Suspense, useEffect } from 'react';
import { BrowserRouter, MemoryRouter } from 'react-router-dom';
import { AuthProvider, useAuth } from '../../context/AuthContext';
import { ConfigProvider } from '../../context/ConfigContext';
import { LocaleProvider } from '../../i18n/LocaleContext';
import type { Locale } from '../../i18n/config';
import { t } from '../../i18n/utils';

const LinkShortener = React.lazy(() => import('../../pages/LinkShortener'));
const QuizMaker = React.lazy(() => import('../../pages/QuizMaker'));
const QuizPlayer = React.lazy(() => import('../../pages/QuizPlayer'));
const Login = React.lazy(() => import('../../pages/Login'));
const AdminDashboard = React.lazy(() => import('../../pages/admin/AdminDashboard'));

export type LegacyToolKind = 'shortener' | 'quiz-maker' | 'quiz-player' | 'login' | 'admin';

interface Props {
  locale: Locale;
  tool: LegacyToolKind;
}

function ToolBody({ locale, tool }: Props) {
  const { isAdmin, currentUser } = useAuth();

  if (tool === 'shortener') return <LinkShortener />;
  if (tool === 'quiz-player') return <QuizPlayer />;
  if (tool === 'login') return <Login />;
  if (tool === 'quiz-maker') {
    return currentUser || isAdmin ? <QuizMaker /> : <Login />;
  }
  if (tool === 'admin') {
    return isAdmin ? <AdminDashboard /> : <Login />;
  }
  return <div className="p-6 text-sm text-[var(--text-muted)]">{t(locale, 'not_found.page_not_found_title')}</div>;
}

export default function LegacyToolIsland({ locale, tool }: Props) {
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', 'light');
  }, [locale]);

  const RouterWrapper = typeof window !== 'undefined' ? BrowserRouter : MemoryRouter;

  return (
    <LocaleProvider locale={locale}>
      <RouterWrapper>
        <AuthProvider>
          <ConfigProvider>
            <Suspense
              fallback={
                <div className="bento-card p-8 text-center text-sm text-[var(--text-muted)]">
                  {t(locale, 'ui.loading_module')}
                </div>
              }
            >
              <div data-theme="light" className="w-full overflow-x-hidden">
                <ToolBody locale={locale} tool={tool} />
              </div>
            </Suspense>
          </ConfigProvider>
        </AuthProvider>
      </RouterWrapper>
    </LocaleProvider>
  );
}
