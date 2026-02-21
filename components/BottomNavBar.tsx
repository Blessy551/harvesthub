'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useT } from '@/contexts/LangContext';
import {
    LayoutDashboard,
    LineChart,
    Users,
    UserCircle
} from 'lucide-react';

export default function BottomNavBar() {
    const pathname = usePathname();
    const router = useRouter();
    const { t } = useT();

    const tabs = [
        { path: '/dashboard', label: t('dashboard'), icon: <LayoutDashboard size={20} /> },
        { path: '/market', label: t('market'), icon: <LineChart size={20} /> },
        { path: '/marketplace', label: t('marketplace'), icon: <Users size={20} /> },
        { path: '/profile', label: t('profile'), icon: <UserCircle size={20} /> },
    ];

    const hiddenOn = ['/auth', '/onboarding', '/buyer/dashboard', '/buyer/post-demand', '/'];
    if (hiddenOn.some(p => pathname.startsWith(p) && p !== '/dashboard')) return null;

    return (
        <nav style={{
            position: 'fixed', bottom: 0, left: 0, right: 0,
            height: '64px', background: 'white',
            borderTop: '1px solid var(--border)',
            display: 'flex', zIndex: 100,
            paddingBottom: 'env(safe-area-inset-bottom)'
        }}>
            {tabs.map(tab => {
                const active = pathname === tab.path;
                return (
                    <button
                        key={tab.path}
                        onClick={() => router.push(tab.path)}
                        style={{
                            flex: 1, display: 'flex', flexDirection: 'column',
                            alignItems: 'center', justifyContent: 'center', gap: '4px',
                            border: 'none', background: 'none', cursor: 'pointer',
                            color: active ? 'var(--primary)' : 'var(--text-disabled)',
                            transition: 'color 0.2s'
                        }}
                    >
                        {tab.icon}
                        <span style={{
                            fontSize: '10px', fontWeight: 800, textTransform: 'uppercase',
                            letterSpacing: '0.04em',
                        }}>
                            {tab.label}
                        </span>
                    </button>
                );
            })}
        </nav>
    );
}
