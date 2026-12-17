import { useEffect } from 'react';

export function useTheme() {
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', 'light');
    try {
      localStorage.setItem('bct0902_theme', 'light');
    } catch {}
  }, []);

  return {
    theme: 'light',
    toggleTheme: () => {},
    setTheme: () => {},
  };
}
