import React, { useState, useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';

const CodeTypewriter = () => {
  const { t } = useTranslation();

  const dynamicItems = useMemo(() => [
    `'${t('about.skills_wrong_code')}',`,
    `'${t('about.skills_wrong_logic')}',`,
    `'${t('about.skills_wrong_design')}',`,
    `'${t('about.skills_wrong_handsome')}'`
  ], [t]);

  const [currentLineIdx, setCurrentLineIdx] = useState(0);
  const [currentChars, setCurrentChars] = useState(0);

  useEffect(() => {
    let timeout;
    if (currentLineIdx < dynamicItems.length) {
      const targetText = dynamicItems[currentLineIdx];
      if (currentChars < targetText.length) {
        timeout = setTimeout(() => {
          setCurrentChars(prev => prev + 1);
        }, 35);
      } else {
        timeout = setTimeout(() => {
          setCurrentLineIdx(prev => prev + 1);
          setCurrentChars(0);
        }, 120);
      }
    } else {
      timeout = setTimeout(() => {
        setCurrentLineIdx(0);
        setCurrentChars(0);
      }, 3500);
    }
    return () => clearTimeout(timeout);
  }, [currentLineIdx, currentChars, dynamicItems]);

  return (
    <div style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: '1.65rem', minHeight: '290px', fontFamily: 'var(--font-mono)' }}>
      {/* Line 0 */}
      <div style={{ whiteSpace: 'pre', minHeight: '1.65rem', display: 'flex', alignItems: 'center' }}>
        <span style={{ color: 'var(--accent-secondary)' }}>const </span>
        <span style={{ color: 'var(--accent-main)' }}>Dell_phai_developer</span>
        <span> = {'{'}</span>
      </div>

      {/* Line 1 */}
      <div style={{ whiteSpace: 'pre', minHeight: '1.65rem', display: 'flex', alignItems: 'center' }}>
        <span>  name: </span>
        <span style={{ color: '#10b981' }}>'BCT0902'</span>
        <span>,</span>
      </div>

      {/* Line 2 */}
      <div style={{ whiteSpace: 'pre', minHeight: '1.65rem', display: 'flex', alignItems: 'center' }}>
        <span>  {t('about.role_label')}: </span>
        <span style={{ color: '#10b981' }}>'{t('about.role_value')}'</span>
        <span>,</span>
      </div>

      {/* Line 3 */}
      <div style={{ whiteSpace: 'pre', minHeight: '1.65rem', display: 'flex', alignItems: 'center' }}>
        <span>  coffee: </span>
        <span style={{ color: '#f59e0b' }}>true</span>
        <span>,</span>
      </div>

      {/* Line 4 */}
      <div style={{ whiteSpace: 'pre', minHeight: '1.65rem', display: 'flex', alignItems: 'center' }}>
        <span>  {t('about.skills_label')}: [</span>
      </div>

      {/* Dynamic Lines (5, 6, 7, 8) */}
      {dynamicItems.map((item, idx) => {
        const isTypingThisLine = idx === currentLineIdx && currentLineIdx < dynamicItems.length;
        const isCompletedLine = idx < currentLineIdx;
        const textToShow = isCompletedLine ? item : isTypingThisLine ? item.slice(0, currentChars) : '';

        return (
          <div key={idx} style={{ whiteSpace: 'pre', minHeight: '1.65rem', display: 'flex', alignItems: 'center' }}>
            <span>    </span>
            <span style={{ color: '#10b981' }}>{textToShow}</span>
            {isTypingThisLine && (
              <motion.span
                animate={{ opacity: [0, 1, 0] }}
                transition={{ duration: 0.8, repeat: Infinity }}
                style={{ borderLeft: '2px solid var(--accent-main)', marginLeft: '2px', height: '1.1rem', display: 'inline-block' }}
              />
            )}
          </div>
        );
      })}

      {/* Closing bracket lines */}
      <div style={{ whiteSpace: 'pre', minHeight: '1.65rem', display: 'flex', alignItems: 'center' }}>
        <span>  ]</span>
        {currentLineIdx >= dynamicItems.length && (
          <motion.span
            animate={{ opacity: [0, 1, 0] }}
            transition={{ duration: 0.8, repeat: Infinity }}
            style={{ borderLeft: '2px solid var(--accent-main)', marginLeft: '2px', height: '1.1rem', display: 'inline-block' }}
          />
        )}
      </div>
      <div style={{ whiteSpace: 'pre', minHeight: '1.65rem', display: 'flex', alignItems: 'center' }}>
        <span>{'};'}</span>
      </div>
    </div>
  );
};

const BioTerminal = () => {
  const { t } = useTranslation();

  const dynamicItems = useMemo(() => [
    `'${t('about.hobbies_music')}',`,
    `'${t('about.hobbies_walking')}',`,
    `'${t('about.hobbies_apples')}'`
  ], [t]);

  const [currentLineIdx, setCurrentLineIdx] = useState(0);
  const [currentChars, setCurrentChars] = useState(0);

  useEffect(() => {
    let timeout;
    if (currentLineIdx < dynamicItems.length) {
      const targetText = dynamicItems[currentLineIdx];
      if (currentChars < targetText.length) {
        timeout = setTimeout(() => {
          setCurrentChars(prev => prev + 1);
        }, 35);
      } else {
        timeout = setTimeout(() => {
          setCurrentLineIdx(prev => prev + 1);
          setCurrentChars(0);
        }, 120);
      }
    } else {
      timeout = setTimeout(() => {
        setCurrentLineIdx(0);
        setCurrentChars(0);
      }, 3500);
    }
    return () => clearTimeout(timeout);
  }, [currentLineIdx, currentChars, dynamicItems]);

  return (
    <div style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: '1.65rem', minHeight: '290px', fontFamily: 'var(--font-mono)' }}>
      <div style={{ whiteSpace: 'pre', minHeight: '1.65rem', display: 'flex', alignItems: 'center' }}>
        <span style={{ color: 'var(--accent-secondary)' }}>const </span>
        <span style={{ color: 'var(--accent-main)' }}>PersonalInfo</span>
        <span> = {'{'}</span>
      </div>

      <div style={{ whiteSpace: 'pre', minHeight: '1.65rem', display: 'flex', alignItems: 'center' }}>
        <span>  age: </span>
        <span style={{ color: '#f59e0b' }}>25</span>
        <span>,</span>
      </div>

      <div style={{ whiteSpace: 'pre', minHeight: '1.65rem', display: 'flex', alignItems: 'center' }}>
        <span>  {t('about.hometown_label')}: </span>
        <span style={{ color: '#10b981' }}>'{t('about.hometown_value')}'</span>
        <span>,</span>
      </div>

      <div style={{ whiteSpace: 'pre', minHeight: '1.65rem', display: 'flex', alignItems: 'center' }}>
        <span>  {t('about.residence_label')}: </span>
        <span style={{ color: '#10b981' }}>'{t('about.residence_value')}'</span>
        <span>,</span>
      </div>

      <div style={{ whiteSpace: 'pre', minHeight: '1.65rem', display: 'flex', alignItems: 'center' }}>
        <span>  {t('about.major_label')}: </span>
        <span style={{ color: '#10b981' }}>'{t('about.major_value')}'</span>
        <span>,</span>
      </div>

      <div style={{ whiteSpace: 'pre', minHeight: '1.65rem', display: 'flex', alignItems: 'center' }}>
        <span>  {t('about.hobbies_label')}: [</span>
      </div>

      {dynamicItems.map((item, idx) => {
        const isTypingThisLine = idx === currentLineIdx && currentLineIdx < dynamicItems.length;
        const isCompletedLine = idx < currentLineIdx;
        const textToShow = isCompletedLine ? item : isTypingThisLine ? item.slice(0, currentChars) : '';

        return (
          <div key={idx} style={{ whiteSpace: 'pre', minHeight: '1.65rem', display: 'flex', alignItems: 'center' }}>
            <span>    </span>
            <span style={{ color: '#10b981' }}>{textToShow}</span>
            {isTypingThisLine && (
              <motion.span
                animate={{ opacity: [0, 1, 0] }}
                transition={{ duration: 0.8, repeat: Infinity }}
                style={{ borderLeft: '2px solid var(--accent-main)', marginLeft: '2px', height: '1.1rem', display: 'inline-block' }}
              />
            )}
          </div>
        );
      })}

      <div style={{ whiteSpace: 'pre', minHeight: '1.65rem', display: 'flex', alignItems: 'center' }}>
        <span>  ]</span>
        {currentLineIdx >= dynamicItems.length && (
          <motion.span
            animate={{ opacity: [0, 1, 0] }}
            transition={{ duration: 0.8, repeat: Infinity }}
            style={{ borderLeft: '2px solid var(--accent-main)', marginLeft: '2px', height: '1.1rem', display: 'inline-block' }}
          />
        )}
      </div>
      <div style={{ whiteSpace: 'pre', minHeight: '1.65rem', display: 'flex', alignItems: 'center' }}>
        <span>{'};'}</span>
      </div>
    </div>
  );
};

const About = () => {
  const { t } = useTranslation();

  return (
    <section id="about" style={{ padding: '2rem 2rem 1.5rem', background: 'transparent' }}>
      <div className="container">
        <motion.h2 
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          style={{ 
            fontSize: '3rem', 
            marginBottom: '2rem', 
            textAlign: 'center',
            fontFamily: "'Chakra Petch', sans-serif"
          }}
        >
          <span className="text-gradient">{t('about.title')}</span>
        </motion.h2>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '2rem', alignItems: 'start' }}>
          
          {/* Card 1: bio.js */}
          <motion.div
            initial={{ opacity: 0, x: -50 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ duration: 0.6 }}
            className="glass-panel"
            style={{ 
              padding: '2rem', 
              fontFamily: 'var(--font-mono)',
              minHeight: '340px'
            }}
          >
            <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem', borderBottom: '1px solid var(--bg-glass-border)', paddingBottom: '1rem' }}>
              <div style={{ width: 12, height: 12, borderRadius: '50%', background: '#ff5f56' }} />
              <div style={{ width: 12, height: 12, borderRadius: '50%', background: '#ffbd2e' }} />
              <div style={{ width: 12, height: 12, borderRadius: '50%', background: '#27c93f' }} />
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginLeft: 'auto', fontFamily: 'var(--font-mono)' }}>{t('about.bio_file')}</span>
            </div>
            <BioTerminal />
          </motion.div>

          {/* Card 2: coding.js */}
          <motion.div
            initial={{ opacity: 0, x: 50 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ duration: 0.6 }}
            className="glass-panel"
            style={{ padding: '2rem', fontFamily: 'var(--font-mono)', minHeight: '340px' }}
          >
            <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem', borderBottom: '1px solid var(--bg-glass-border)', paddingBottom: '1rem' }}>
              <div style={{ width: 12, height: 12, borderRadius: '50%', background: 'var(--danger)' }} />
              <div style={{ width: 12, height: 12, borderRadius: '50%', background: '#f59e0b' }} />
              <div style={{ width: 12, height: 12, borderRadius: '50%', background: 'var(--success)' }} />
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginLeft: 'auto', fontFamily: 'var(--font-mono)' }}>{t('about.coding_file')}</span>
            </div>
            
            <CodeTypewriter />
          </motion.div>

        </div>
      </div>
    </section>
  );
};

export default About;
