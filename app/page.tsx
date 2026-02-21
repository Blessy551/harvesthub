'use client';

import { useRouter } from 'next/navigation';
import { useT } from '@/contexts/LangContext';
import { Leaf, ShieldCheck, ArrowRight, User, ShoppingBag } from 'lucide-react';

export default function Home() {
  const router = useRouter();
  const { lang, setLang, t } = useT();

  const handleRoleSelect = (role: 'farmer' | 'buyer') => {
    router.push(`/auth?role=${role}`);
  };

  const languages = [
    { code: 'te', label: 'తెలుగు' },
    { code: 'hi', label: 'हिंदी' },
    { code: 'en', label: 'English' },
  ];

  return (
    <div style={{ minHeight: '100vh', background: 'var(--background)', display: 'flex', flexDirection: 'column' }}>

      {/* Premium Header */}
      <header style={{ height: '72px', background: 'white', borderBottom: '1px solid var(--divider)', display: 'flex', alignItems: 'center' }}>
        <div className="container" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Leaf size={28} color="var(--primary)" />
            <span style={{ fontWeight: 900, fontSize: '24px', color: 'var(--primary)', letterSpacing: '-0.03em' }}>{t('app_title')}</span>
          </div>
          <div style={{ display: 'flex', gap: '8px', background: 'var(--background)', padding: '4px', borderRadius: '8px' }}>
            {languages.map((l) => (
              <button
                key={l.code}
                onClick={() => setLang(l.code as any)}
                style={{
                  padding: '8px 16px', borderRadius: '6px', border: 'none',
                  background: lang === l.code ? 'var(--primary)' : 'transparent',
                  color: lang === l.code ? 'white' : 'var(--text-secondary)',
                  fontSize: '14px', fontWeight: 700, cursor: 'pointer'
                }}
              >
                {l.label}
              </button>
            ))}
          </div>
        </div>
      </header>

      <main className="container" style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '60px 24px' }}>

        <div style={{ textAlign: 'center', maxWidth: '800px', marginBottom: '60px' }}>
          <h1 style={{ fontSize: '56px', fontWeight: 900, color: '#0A0A0A', lineHeight: 1.1, marginBottom: '24px', letterSpacing: '-0.04em' }}>
            {t('tagline')}
          </h1>
          <p style={{ fontSize: '20px', color: 'var(--text-secondary)', fontWeight: 500, lineHeight: 1.6 }}>
            {t('hero_subtext')}
          </p>
        </div>

        <div className="grid md-grid-cols-2" style={{ width: '100%', maxWidth: '900px', gap: '32px' }}>
          <button
            onClick={() => handleRoleSelect('farmer')}
            className="farmer-card"
            style={{ textAlign: 'left', padding: '40px', cursor: 'pointer', transition: 'all 0.3s', border: '2px solid transparent' }}
            onMouseOver={e => e.currentTarget.style.borderColor = 'var(--primary)'}
            onMouseOut={e => e.currentTarget.style.borderColor = 'transparent'}
          >
            <div style={{ width: '56px', height: '56px', borderRadius: '12px', background: 'var(--success-light)', color: 'var(--success)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '24px' }}>
              <User size={32} />
            </div>
            <h2 style={{ fontSize: '28px', fontWeight: 900, marginBottom: '12px' }}>{t('i_am_farmer')}</h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '16px', marginBottom: '24px' }}>
              Maximize your income with AI harvest windows and multi-mandi price insights.
            </p>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontWeight: 800, color: 'var(--primary)' }}>
              Enter Dashboard <ArrowRight size={18} />
            </div>
          </button>

          <button
            onClick={() => handleRoleSelect('buyer')}
            className="farmer-card"
            style={{ textAlign: 'left', padding: '40px', cursor: 'pointer', transition: 'all 0.3s', border: '2px solid transparent' }}
            onMouseOver={e => e.currentTarget.style.borderColor = 'var(--primary)'}
            onMouseOut={e => e.currentTarget.style.borderColor = 'transparent'}
          >
            <div style={{ width: '56px', height: '56px', borderRadius: '12px', background: 'var(--primary-light)', color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '24px' }}>
              <ShoppingBag size={32} />
            </div>
            <h2 style={{ fontSize: '28px', fontWeight: 900, marginBottom: '12px' }}>{t('i_am_buyer')}</h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '16px', marginBottom: '24px' }}>
              Source directly from verified farmers through the Fairness match engine.
            </p>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontWeight: 800, color: 'var(--primary)' }}>
              Access Marketplace <ArrowRight size={18} />
            </div>
          </button>
        </div>

      </main>

      <footer style={{ padding: '40px 0', borderTop: '1px solid var(--divider)' }}>
        <div className="container" style={{ textAlign: 'center', color: 'var(--text-disabled)', fontSize: '14px', fontWeight: 600 }}>
          © 2026 HarvestHub • Optimized by System Coordination v2.0
        </div>
      </footer>
    </div>
  );
}
