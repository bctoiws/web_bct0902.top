import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useLocale } from '../../i18n/LocaleContext';
import { Calendar, User, ArrowRight, Search, Tag } from 'lucide-react';
import { collection, query, orderBy, onSnapshot, where } from 'firebase/firestore';
import { db } from '../../firebase';
import { Link } from 'react-router-dom';

const Blog = () => {
  const { t, locale } = useLocale();
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorKey, setErrorKey] = useState(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let settled = false;
    setLoading(true);
    setErrorKey(null);

    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        setErrorKey('blog.error_timeout');
        setLoading(false);
      }
    }, 12000);

    const q = query(collection(db, 'blog_posts'), where('published', '==', true), orderBy('timestamp', 'desc'));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        const postsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setPosts(postsData);
        setLoading(false);
      },
      () => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        setErrorKey('blog.error_load');
        setLoading(false);
      }
    );
    return () => {
      clearTimeout(timer);
      unsubscribe();
    };
  }, [attempt]);

  return (
    <div className="blog-container" style={{ paddingTop: '100px', minHeight: '100vh', background: 'var(--bg-primary)' }}>
      <div className="container">
        <header style={{ textAlign: 'center', marginBottom: '4rem' }}>
          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-gradient"
            style={{ fontSize: '3.5rem', marginBottom: '1rem', fontFamily: 'Chakra Petch' }}
          >
            {t('blog.title', 'AI INSIGHTS')}
          </motion.h1>
          <p style={{ color: 'var(--text-secondary)', maxWidth: '600px', margin: '0 auto' }}>
            {t('blog.subtitle', 'Exploring the frontiers of AI, Web Development, and Digital Creativity.')}
          </p>
        </header>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))', gap: '2.5rem' }}>
          {loading ? (
            <div style={{ gridColumn: '1/-1', textAlign: 'center', padding: '3rem' }}>
              <div style={{ width: '36px', height: '36px', margin: '0 auto 1rem', borderRadius: '50%', border: '3px solid var(--bg-glass-border)', borderTopColor: 'var(--accent-main)', animation: 'spin 0.8s linear infinite' }} />
              <p style={{ color: 'var(--text-secondary)' }}>{t('blog.loading')}</p>
            </div>
          ) : errorKey ? (
            <div style={{ gridColumn: '1/-1', textAlign: 'center', padding: '3rem' }} role="alert">
              <p style={{ color: 'var(--danger)', marginBottom: '1rem' }}>{t(errorKey)}</p>
              <button type="button" onClick={() => setAttempt(n => n + 1)} className="btn-primary">
                {t('blog.retry')}
              </button>
            </div>
          ) : posts.length === 0 ? (
            <div style={{ gridColumn: '1/-1', textAlign: 'center', padding: '4rem', opacity: 0.5 }}>
               <Search size={48} style={{ marginBottom: '1rem' }} />
               <p>{t('blog.empty', 'No insights found yet. Check back soon!')}</p>
            </div>
          ) : posts.map((post, idx) => (post.published !== false && (
            <motion.article 
              key={post.id}
              initial={{ opacity: 0, scale: 0.9 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ delay: idx * 0.1 }}
              className="glass-panel post-card"
              style={{ padding: '0', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}
            >
              {post.thumbnail && (
                <div style={{ height: '220px', overflow: 'hidden' }}>
                   <img src={post.thumbnail} alt={post.title} style={{ width: '100%', height: '100%', objectFit: 'cover', transition: 'transform 0.5s ease' }} />
                </div>
              )}
              <div style={{ padding: '2rem', flex: 1, display: 'flex', flexDirection: 'column' }}>
                <div style={{ display: 'flex', gap: '1rem', fontSize: '0.8rem', color: 'var(--accent-main)', marginBottom: '1rem', fontFamily: 'var(--font-mono)' }}>
                   <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}><Calendar size={14} /> {post.date}</span>
                   <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}><Tag size={14} /> {post.category || 'Tech'}</span>
                </div>
                <h2 style={{ fontSize: '1.5rem', marginBottom: '1rem', lineHeight: '1.3' }}>
                  {locale === 'en' && post.titleEn ? post.titleEn : post.title}
                </h2>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '2rem', flex: 1 }}>
                  {(locale === 'en' && post.excerptEn) ? post.excerptEn : post.excerpt}
                </p>
                <Link to={`/blog/${post.id}`} className="read-more-btn" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--accent-main)', fontWeight: 600, fontSize: '0.9rem' }}>
                  {t('blog.read_more', 'READ INSIGHT')} <ArrowRight size={16} />
                </Link>
              </div>
            </motion.article>
          )))}
        </div>
      </div>
    </div>
  );
};

export default Blog;
