import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Home, ArrowLeft } from 'lucide-react';

const NotFound = () => {
  const navigate = useNavigate();

  return (
    <div
      style={{
        minHeight: '100vh',
        width: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        background: '#f8fafc',
        color: '#0f172a',
        position: 'relative',
        padding: '2rem',
        fontFamily: "'Inter', sans-serif",
      }}
    >
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
          maxWidth: '650px',
          width: '100%',
          zIndex: 10,
        }}
      >
        <div
          style={{
            position: 'relative',
            width: '280px',
            height: '240px',
            marginBottom: '1.5rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <motion.span
            animate={{
              y: [0, -10, 0],
              opacity: [0.3, 1, 0.3],
              scale: [0.9, 1.15, 0.9],
            }}
            transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
            style={{
              position: 'absolute',
              top: '5px',
              left: '55px',
              fontSize: '1.5rem',
              fontWeight: 800,
              color: '#f43f5e',
              fontFamily: "'Chakra Petch', sans-serif",
              pointerEvents: 'none',
            }}
          >
            ?
          </motion.span>

          <motion.span
            animate={{
              y: [0, -12, 0],
              opacity: [0.4, 1, 0.4],
              scale: [0.9, 1.2, 0.9],
            }}
            transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut', delay: 0.3 }}
            style={{
              position: 'absolute',
              top: '-10px',
              left: '130px',
              fontSize: '1.9rem',
              fontWeight: 800,
              color: '#fb923c',
              fontFamily: "'Chakra Petch', sans-serif",
              pointerEvents: 'none',
            }}
          >
            ?
          </motion.span>

          <motion.span
            animate={{
              y: [0, -8, 0],
              opacity: [0.3, 1, 0.3],
              scale: [0.9, 1.1, 0.9],
            }}
            transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut', delay: 0.6 }}
            style={{
              position: 'absolute',
              top: '10px',
              right: '50px',
              fontSize: '1.6rem',
              fontWeight: 800,
              color: '#f59e0b',
              fontFamily: "'Chakra Petch', sans-serif",
              pointerEvents: 'none',
            }}
          >
            ?
          </motion.span>

          <motion.div
            animate={{
              y: [0, -10, 0],
              rotate: [0, -1, 1, 0],
            }}
            transition={{
              duration: 4,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
          >
            <svg
              width="220"
              height="200"
              viewBox="0 0 220 200"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <defs>
                <linearGradient
                  id="robotBodyGradLight"
                  x1="50"
                  y1="20"
                  x2="170"
                  y2="150"
                  gradientUnits="userSpaceOnUse"
                >
                  <stop stopColor="#ffffff" />
                  <stop offset="0.7" stopColor="#f1f5f9" />
                  <stop offset="1" stopColor="#e2e8f0" />
                </linearGradient>

                <linearGradient
                  id="visorGradLight"
                  x1="60"
                  y1="40"
                  x2="160"
                  y2="80"
                  gradientUnits="userSpaceOnUse"
                >
                  <stop stopColor="#0f172a" />
                  <stop offset="1" stopColor="#1e293b" />
                </linearGradient>

                <pattern
                  id="hazardPatternLight"
                  width="24"
                  height="24"
                  patternUnits="userSpaceOnUse"
                  patternTransform="rotate(45)"
                >
                  <rect width="12" height="24" fill="#f59e0b" />
                  <rect x="12" width="12" height="24" fill="#1e293b" />
                </pattern>

                <filter id="glowCyanLight" x="-20%" y="-20%" width="140%" height="140%">
                  <feGaussianBlur stdDeviation="2.5" result="blur" />
                  <feComposite in="SourceGraphic" in2="blur" operator="over" />
                </filter>
              </defs>

              <rect
                x="52"
                y="44"
                width="12"
                height="22"
                rx="6"
                fill="#cbd5e1"
                stroke="#94a3b8"
                strokeWidth="1"
              />
              <rect
                x="156"
                y="44"
                width="12"
                height="22"
                rx="6"
                fill="#cbd5e1"
                stroke="#94a3b8"
                strokeWidth="1"
              />
              <circle cx="58" cy="38" r="4" fill="#64748b" />
              <circle cx="162" cy="38" r="4" fill="#64748b" />

              <rect
                x="62"
                y="24"
                width="96"
                height="68"
                rx="28"
                fill="url(#robotBodyGradLight)"
                stroke="#cbd5e1"
                strokeWidth="2"
              />

              <rect
                x="74"
                y="36"
                width="72"
                height="44"
                rx="16"
                fill="url(#visorGradLight)"
                stroke="#334155"
                strokeWidth="1.5"
              />

              <g>
                <path
                  d="M88 56 C88 51, 98 51, 98 56"
                  stroke="#00f2fe"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  fill="none"
                  filter="url(#glowCyanLight)"
                />
                <path
                  d="M122 56 C122 51, 132 51, 132 56"
                  stroke="#00f2fe"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  fill="none"
                  filter="url(#glowCyanLight)"
                />
              </g>

              <path
                d="M82 92 L138 92 C146 92, 150 102, 146 112 L140 130 C138 136, 132 140, 126 140 L94 140 C88 140, 82 136, 80 130 L74 112 C70 102, 74 92, 82 92 Z"
                fill="url(#robotBodyGradLight)"
                stroke="#cbd5e1"
                strokeWidth="1.5"
              />

              <circle cx="68" cy="116" r="10" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.5" />
              <circle cx="152" cy="116" r="10" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.5" />

              <rect
                x="36"
                y="112"
                width="148"
                height="74"
                rx="10"
                fill="url(#hazardPatternLight)"
                stroke="#d97706"
                strokeWidth="2"
              />
              <rect
                x="46"
                y="122"
                width="128"
                height="54"
                rx="6"
                fill="#0f172a"
                stroke="#334155"
                strokeWidth="1"
              />
              <text
                x="110"
                y="160"
                fontFamily="'Chakra Petch', sans-serif"
                fontSize="34"
                fontWeight="800"
                fill="#ffffff"
                textAnchor="middle"
                letterSpacing="3"
              >
                404
              </text>
            </svg>
          </motion.div>
        </div>

        <h1
          style={{
            fontFamily: "'Chakra Petch', sans-serif",
            fontSize: 'clamp(2rem, 5vw, 2.6rem)',
            fontWeight: 800,
            letterSpacing: '2px',
            textTransform: 'uppercase',
            marginBottom: '0.5rem',
            color: '#0f172a',
          }}
        >
          SOMETHING WENT WRONG
        </h1>

        <h2
          style={{
            fontFamily: "'Share Tech Mono', monospace",
            fontSize: '1.05rem',
            fontWeight: 600,
            color: '#64748b',
            letterSpacing: '3px',
            textTransform: 'uppercase',
            marginBottom: '1rem',
          }}
        >
          PAGE NOT FOUND
        </h2>

        <p
          style={{
            fontSize: '0.95rem',
            lineHeight: '1.6',
            color: '#64748b',
            maxWidth: '480px',
            marginBottom: '2.5rem',
          }}
        >
          The page you are looking for might have been removed, had its name changed, or is temporarily
          unavailable.
        </p>

        <div
          style={{
            display: 'flex',
            gap: '1.2rem',
            justifyContent: 'center',
            flexWrap: 'wrap',
          }}
        >
          <button
            onClick={() => navigate('/')}
            style={{
              background: '#0284c7',
              color: '#ffffff',
              padding: '0.85rem 2.2rem',
              borderRadius: '50px',
              fontSize: '0.95rem',
              fontWeight: 700,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.6rem',
              border: 'none',
              cursor: 'pointer',
              boxShadow: '0 8px 20px -4px rgba(2, 132, 199, 0.4)',
              transition: 'all 0.3s ease',
            }}
            onMouseOver={(e) => {
              e.currentTarget.style.background = '#0369a1';
              e.currentTarget.style.transform = 'translateY(-2px)';
            }}
            onMouseOut={(e) => {
              e.currentTarget.style.background = '#0284c7';
              e.currentTarget.style.transform = 'translateY(0)';
            }}
          >
            <Home size={18} />
            <span>BACK TO HOME</span>
          </button>

          <button
            onClick={() => navigate(-1)}
            style={{
              background: '#ffffff',
              color: '#0f172a',
              padding: '0.85rem 2rem',
              borderRadius: '50px',
              fontSize: '0.95rem',
              fontWeight: 600,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.6rem',
              border: '1px solid #cbd5e1',
              cursor: 'pointer',
              boxShadow: '0 4px 12px rgba(0, 0, 0, 0.05)',
              transition: 'all 0.3s ease',
            }}
            onMouseOver={(e) => {
              e.currentTarget.style.background = '#f1f5f9';
              e.currentTarget.style.borderColor = '#94a3b8';
              e.currentTarget.style.transform = 'translateY(-2px)';
            }}
            onMouseOut={(e) => {
              e.currentTarget.style.background = '#ffffff';
              e.currentTarget.style.borderColor = '#cbd5e1';
              e.currentTarget.style.transform = 'translateY(0)';
            }}
          >
            <ArrowLeft size={18} />
            <span>GO BACK</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default NotFound;
