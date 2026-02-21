'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';
import { useAuth } from '@/contexts/AuthContext';
import { useT } from '@/contexts/LangContext';
import BottomNavBar from '@/components/BottomNavBar';
import {
    ChevronRight,
    Save
} from 'lucide-react';

export default function ProfilePage() {
    const { user, loading: authLoading } = useAuth();
    const { t, lang, setLang } = useT();
    const router = useRouter();
    const [userData, setUserData] = useState<any>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!authLoading && !user) router.push('/');
    }, [user, authLoading, router]);

    useEffect(() => {
        if (!user) return;
        const fetchUser = async () => {
            try {
                const snap = await getDoc(doc(db, 'users', user.uid));
                if (snap.exists()) setUserData(snap.data());
            } catch { }
            setLoading(false);
        };
        fetchUser();
    }, [user]);

    const handleUpdateLang = async (newLang: 'te' | 'hi' | 'en') => {
        setLang(newLang);
        if (user) {
            await updateDoc(doc(db, 'users', user.uid), { language: newLang });
        }
    };

    if (authLoading || loading) return <div className="spinner" />;

    return (
        <div style={{ minHeight: '100vh', background: 'var(--background)' }}>
            <header style={{ height: '64px', background: 'white', borderBottom: '1px solid #E8E8E8', display: 'flex', alignItems: 'center' }}>
                <div className="container" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <span style={{ fontWeight: 900, fontSize: '20px', color: '#0A0A0A', letterSpacing: '-0.02em' }}>{t('settings_profile').toUpperCase()}</span>
                </div>
            </header>

            <main className="container" style={{ paddingTop: '40px', paddingBottom: '100px' }}>
                <div className="grid md-grid-cols-3">

                    {/* Left: User Identity Card */}
                    <div className="farmer-card" style={{ height: 'fit-content', textAlign: 'center', padding: '40px 24px' }}>
                        <div style={{ width: '100px', height: '100px', borderRadius: '50%', background: '#F7F7F7', color: '#0A0A0A', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 24px', fontSize: '40px', fontWeight: 900 }}>
                            {userData?.name?.charAt(0) || 'U'}
                        </div>
                        <h2 style={{ fontSize: '24px', fontWeight: 900, marginBottom: '8px' }}>{userData?.name || t('guest_user')}</h2>
                        <div className="badge badge-success" style={{ padding: '6px 16px', borderRadius: '20px' }}>{userData?.role?.toUpperCase() || 'USER'}</div>

                        <div style={{ marginTop: '32px', paddingTop: '32px', borderTop: '1px solid var(--divider)', textAlign: 'left' }}>
                            <div style={{ fontSize: '11px', fontWeight: 800, color: 'var(--text-secondary)', marginBottom: '12px', letterSpacing: '0.05em' }}>CROPS MANAGED</div>
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                                {(userData?.crops || (userData?.crop ? [userData.crop] : [])).map((c: string) => (
                                    <div key={c} className="badge badge-primary">
                                        {c.toUpperCase()}
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div style={{ marginTop: '32px', paddingTop: '32px', borderTop: '1px solid #F0F0F0' }}>
                            <button className="btn-secondary" onClick={async () => {
                                await auth.signOut();
                                router.push('/onboarding?role=farmer');
                            }} style={{ borderColor: '#FF4D4F', color: '#FF4D4F', border: '1px solid', height: '44px', fontWeight: 800 }}>
                                {t('logout').toUpperCase()}
                            </button>
                        </div>
                    </div>

                    {/* Right: Account & System Settings */}
                    <div style={{ gridColumn: 'span 2' }}>
                        <div className="grid grid-cols-1">

                            <div className="farmer-card">
                                <div className="card-title">{t('verified_details')}</div>
                                <div className="grid md-grid-cols-2" style={{ gap: '32px' }}>
                                    <div>
                                        <div style={{ fontSize: '11px', fontWeight: 800, color: '#A0A0A0', marginBottom: '4px' }}>{t('phone_number_label').toUpperCase()}</div>
                                        <div style={{ fontSize: '18px', fontWeight: 900, color: '#0A0A0A' }}>{user?.phoneNumber}</div>
                                    </div>
                                    <div>
                                        <div style={{ fontSize: '11px', fontWeight: 800, color: '#A0A0A0', marginBottom: '4px' }}>{t('primary_district').toUpperCase()}</div>
                                        <div style={{ fontSize: '18px', fontWeight: 900, color: '#0A0A0A' }}>{userData?.district || t('not_set')}</div>
                                    </div>
                                    <div>
                                        <div style={{ fontSize: '11px', fontWeight: 800, color: '#A0A0A0', marginBottom: '4px' }}>{t('member_since').toUpperCase()}</div>
                                        <div style={{ fontSize: '18px', fontWeight: 900, color: '#0A0A0A' }}>FEB 2024</div>
                                    </div>
                                    <div>
                                        <div style={{ fontSize: '11px', fontWeight: 800, color: 'var(--success)', marginBottom: '4px' }}>{t('identity_status').toUpperCase()}</div>
                                        <div style={{ fontSize: '18px', fontWeight: 900, color: 'var(--success)' }}>{t('aadhar_verified')}</div>
                                    </div>
                                </div>
                            </div>

                            <div className="farmer-card">
                                <div className="card-title">{t('system_preferences')}</div>
                                <div style={{ marginBottom: '24px' }}>
                                    <label style={{ display: 'block', marginBottom: '12px' }}>{t('preferred_language')}</label>
                                    <div style={{ display: 'flex', background: 'var(--background)', padding: '6px', borderRadius: '10px' }}>
                                        {['te', 'hi', 'en'].map(l => (
                                            <button
                                                key={l}
                                                onClick={() => handleUpdateLang(l as any)}
                                                style={{
                                                    flex: 1, padding: '12px', borderRadius: '8px', border: 'none',
                                                    background: lang === l ? 'white' : 'transparent',
                                                    color: lang === l ? 'var(--primary)' : 'var(--text-secondary)',
                                                    fontWeight: 800, fontSize: '14px', cursor: 'pointer',
                                                    boxShadow: lang === l ? '0 2px 4px rgba(0,0,0,0.1)' : 'none'
                                                }}
                                            >
                                                {l === 'te' ? 'తెలుగు' : l === 'hi' ? 'हिंदी' : 'English'}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </div>

                        </div>
                    </div>
                </div>
            </main>
            <BottomNavBar />
        </div>
    );
}
