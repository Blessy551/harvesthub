'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { doc, getDoc, collection, getDocs } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuth } from '@/contexts/AuthContext';
import BottomNavBar from '@/components/BottomNavBar';

export default function FPOPage() {
    const { user, loading: authLoading } = useAuth();
    const router = useRouter();
    const [profile, setProfile] = useState<{ name: string; isFpoLeader?: boolean } | null>(null);
    const [membersCount, setMembersCount] = useState(0);

    useEffect(() => {
        if (!authLoading && !user) router.push('/auth');
    }, [user, authLoading, router]);

    useEffect(() => {
        if (!user) return;
        getDoc(doc(db, 'users', user.uid)).then(snap => {
            if (snap.exists()) {
                const u = snap.data();
                setProfile(u);
                if (!u?.isFpoLeader) router.push('/profile');
            }
        }).catch(() => router.push('/profile'));
    }, [user, router]);

    useEffect(() => {
        getDocs(collection(db, 'users')).then(snap => {
            const count = snap.docs.filter(d => d.data().role === 'farmer').length;
            setMembersCount(count);
        }).catch(() => {});
    }, []);

    if (authLoading || !profile) {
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
                <p style={{ fontWeight: 700, fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.1em', color: '#2E7D32', marginBottom: '4px' }}>FPO MANAGEMENT</p>
                <h1 style={{ fontWeight: 900, fontSize: '28px', color: '#0A0A0A', letterSpacing: '-0.03em', marginBottom: '24px' }}>FPO Leader Dashboard</h1>

                <div style={{ background: '#C8FF00', borderRadius: '16px', padding: '20px', marginBottom: '16px', border: '1px solid #E8E8E8' }}>
                    <p style={{ fontWeight: 800, fontSize: '32px', color: '#0A0A0A', marginBottom: '4px' }}>{membersCount}</p>
                    <p style={{ fontWeight: 600, fontSize: '12px', color: '#1B1B1B' }}>Total Farmer Members</p>
                </div>

                <div style={{ background: 'white', borderRadius: '16px', padding: '20px', marginBottom: '16px', border: '1px solid #E8E8E8' }}>
                    <p style={{ fontWeight: 700, fontSize: '12px', color: '#2E7D32', marginBottom: '8px' }}>PENDING TASKS</p>
                    <p style={{ fontSize: '14px', color: '#616161' }}>• View member list and harvest coordination</p>
                    <p style={{ fontSize: '14px', color: '#616161' }}>• Approve FPO-level bulk transport requests</p>
                    <p style={{ fontSize: '14px', color: '#616161' }}>• Manage group savings and disbursements</p>
                    <p style={{ fontSize: '12px', color: '#BDBDBD', marginTop: '12px' }}>Full FPO management coming soon.</p>
                </div>

                <a href="/profile" style={{ textDecoration: 'none' }}>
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
