'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import BottomNavBar from '@/components/BottomNavBar';

export default function PaymentsPage() {
    const { user, loading: authLoading } = useAuth();
    const router = useRouter();

    useEffect(() => {
        if (!authLoading && !user) router.push('/auth');
    }, [user, authLoading, router]);

    if (authLoading) {
        return (
            <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#F7F7F7' }}>
                <div style={{ width: '32px', height: '32px', border: '3px solid #E8E8E8', borderTopColor: '#2E7D32', borderRadius: '50%', animation: 'spin 0.7s linear infinite' }} />
                <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
            </div>
        );
    }

    return (
        <div style={{ minHeight: '100vh', background: '#F7F7F7', fontFamily: 'system-ui, sans-serif', paddingBottom: '80px' }}>
            <div style={{ padding: '24px 16px', maxWidth: '480px', margin: '0 auto' }}>
                <p style={{ fontWeight: 700, fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.1em', color: '#2E7D32', marginBottom: '4px' }}>PAYMENT PROCESSING</p>
                <h1 style={{ fontWeight: 900, fontSize: '28px', color: '#0A0A0A', letterSpacing: '-0.03em', marginBottom: '24px' }}>Payments</h1>

                <div style={{ background: 'white', borderRadius: '16px', padding: '32px', border: '1px solid #E8E8E8', textAlign: 'center' }}>
                    <div style={{ fontSize: '48px', marginBottom: '16px' }}>💳</div>
                    <p style={{ fontWeight: 700, fontSize: '18px', color: '#1B1B1B', marginBottom: '8px' }}>Payment Processing Coming Soon</p>
                    <p style={{ fontSize: '14px', color: '#616161', lineHeight: 1.6 }}>
                        View payment history, settle transactions, and manage payouts will be available here.
                    </p>
                </div>

                <a href="/profile" style={{ textDecoration: 'none', display: 'block', marginTop: '20px' }}>
                    <button style={{
                        width: '100%', padding: '14px', background: 'white', border: '1px solid #E8E8E8',
                        borderRadius: '9999px', fontWeight: 700, fontSize: '15px', color: '#1B1B1B', cursor: 'pointer',
                    }}>
                        ← Back to Profile
                    </button>
                </a>
            </div>
            <BottomNavBar />
        </div>
    );
}
