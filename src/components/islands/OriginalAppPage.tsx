import React, { Suspense, useEffect } from 'react';
import { BrowserRouter, MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import '../../index.css';
import '../../styles/home-mobile.css';
import { AuthProvider, useAuth } from '../../context/AuthContext';
import { ConfigProvider } from '../../context/ConfigContext';
import { LocaleProvider, useLocale } from '../../i18n/LocaleContext';
import type { Locale } from '../../i18n/config';
import Background from '../Background';
import Navbar from '../Navbar';
import Footer from '../Footer';
import MobileBottomNav from '../MobileBottomNav';
import PageGuard from '../PageGuard';
import Hero from '../../sections/Hero';
import About from '../../sections/About';
import FilmStrip from '../../sections/FilmStrip';
import Skills from '../../sections/Skills';
import TrustedApps from '../../sections/TrustedApps';
import Testimonials from '../../sections/Testimonials';

const Blog = React.lazy(() => import('../../pages/blog/Blog'));
const BlogPost = React.lazy(() => import('../../pages/blog/BlogPost'));
const Chronicles = React.lazy(() => import('../../pages/Chronicles'));
const Showcase = React.lazy(() => import('../../pages/Showcase'));
const ProjectDetail = React.lazy(() => import('../../pages/ProjectDetail'));
const LinkShortener = React.lazy(() => import('../../pages/LinkShortener'));
const ShortLinkRedirect = React.lazy(() => import('../../pages/ShortLinkRedirect'));
const QuizMaker = React.lazy(() => import('../../pages/QuizMaker'));
const QuizPlayer = React.lazy(() => import('../../pages/QuizPlayer'));
const Login = React.lazy(() => import('../../pages/Login'));
const AdminDashboard = React.lazy(() => import('../../pages/admin/AdminDashboard'));
const BlogCMS = React.lazy(() => import('../../pages/admin/BlogCMS'));
const ProjectCMS = React.lazy(() => import('../../pages/admin/ProjectCMS'));
const NotFound = React.lazy(() => import('../../pages/NotFound'));

const OriginalHome = () => (
  <>
    <Hero />
    <About />
    <FilmStrip />
    <Skills />
    <TrustedApps />
    <Testimonials />
    <MobileBottomNav />
  </>
);

function OriginalAppShell() {
  const location = useLocation();
  const { isAdmin, currentUser } = useAuth();
  const { t } = useLocale();

  const isLoginPage = location.pathname === '/login';
  const isAdminPage = location.pathname.startsWith('/admin');
  const isShortenerPage = location.pathname === '/shortener';
  const isBlogPage = location.pathname.startsWith('/blog');
  const isChroniclesPage = location.pathname === '/chronicles';
  const isShowcasePage = location.pathname.startsWith('/showcase');
  const isQuizMakerPage = location.pathname === '/quiz-maker';
  const isQuizPage = location.pathname.startsWith('/quiz/');
  const isRedirectPage =
    location.pathname.length > 1 &&
    !isLoginPage &&
    !isAdminPage &&
    !isBlogPage &&
    !isChroniclesPage &&
    !isShowcasePage &&
    !isShortenerPage &&
    !isQuizMakerPage &&
    !isQuizPage;

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', 'light');
  }, []);

  return (
    <div style={{ position: 'relative' }} data-theme="light">
      <Background />
      {!isLoginPage && !isAdminPage && !isRedirectPage && <Navbar />}
      <Suspense
        fallback={
          <div
            style={{
              minHeight: '60vh',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--text-muted)',
            }}
          >
            {t('common.loading')}
          </div>
        }
      >
        <Routes>
          <Route path="/" element={<OriginalHome />} />
          <Route path="/login" element={<Login />} />
          <Route
            path="/blog"
            element={
              <PageGuard pageId="blog">
                <Blog />
              </PageGuard>
            }
          />
          <Route
            path="/blog/:id"
            element={
              <PageGuard pageId="blog">
                <BlogPost />
              </PageGuard>
            }
          />
          <Route
            path="/chronicles"
            element={
              <PageGuard pageId="chronicles">
                <Chronicles />
              </PageGuard>
            }
          />
          <Route
            path="/showcase"
            element={
              <PageGuard pageId="showcase">
                <Showcase />
              </PageGuard>
            }
          />
          <Route
            path="/showcase/:id"
            element={
              <PageGuard pageId="showcase">
                <ProjectDetail />
              </PageGuard>
            }
          />
          <Route
            path="/shortener"
            element={
              <PageGuard pageId="shortener">
                <LinkShortener />
              </PageGuard>
            }
          />
          <Route
            path="/quiz-maker"
            element={
              <PageGuard pageId="quiz">
                {currentUser || isAdmin ? <QuizMaker /> : <Login />}
              </PageGuard>
            }
          />
          <Route
            path="/quiz/:slug"
            element={
              <PageGuard pageId="quiz">
                <QuizPlayer />
              </PageGuard>
            }
          />
          <Route path="/admin" element={isAdmin ? <AdminDashboard /> : <Login />} />
          <Route path="/admin/cms/:id" element={isAdmin ? <BlogCMS /> : <Login />} />
          <Route path="/admin/projects/:id" element={isAdmin ? <ProjectCMS /> : <Login />} />
          <Route path="/admin/projects/edit/:id" element={isAdmin ? <ProjectCMS /> : <Login />} />
          <Route path="/:slug" element={<ShortLinkRedirect />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
      {!isLoginPage && !isAdminPage && !isRedirectPage && <Footer technicalFont={isShortenerPage} />}
    </div>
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
          <ConfigProvider>
            <OriginalAppShell />
          </ConfigProvider>
        </AuthProvider>
      </LocaleProvider>
    </RouterWrapper>
  );
}
