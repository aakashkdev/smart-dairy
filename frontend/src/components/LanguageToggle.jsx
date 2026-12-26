import React from 'react';
import { useLanguage } from '../context/LanguageContext';

export default function LanguageToggle({ className = '' }) {
  const { lang, toggleLang } = useLanguage();
  const isHindi = lang === 'hi';

  return (
    <button
      type="button"
      onClick={toggleLang}
      aria-label={isHindi ? 'Switch to English' : 'Switch to Hindi'}
      aria-pressed={isHindi}
      title={isHindi ? 'Switch to English' : 'हिंदी में बदलें'}
      className={`inline-flex h-9 items-center gap-1 rounded-xl border px-2.5 text-xs font-extrabold transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 shrink-0 ${className}`}
      style={{
        backgroundColor: 'var(--surface-2)',
        borderColor: 'var(--border)',
        color: 'var(--text)',
      }}
    >
      <span className={!isHindi ? 'text-emerald-600' : 'opacity-60'}>EN</span>
      <span className="opacity-40">|</span>
      <span className={isHindi ? 'text-emerald-600' : 'opacity-60'}>हिं</span>
    </button>
  );
}
