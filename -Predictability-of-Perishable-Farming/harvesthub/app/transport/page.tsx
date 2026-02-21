'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuth } from '@/contexts/AuthContext';
import BottomNavBar from '@/components/BottomNavBar';

const CROP_NAMES: Record<string, string> = {
    paddy: 'Paddy', cotton: 'Cotton', maize: 'Maize', turmeric: 'Turmeric', red_chilli: 'Red Chilli',
};

interface TransportAvailability {
    id: string;
    mandal: string;
    district: string;
    level: 'green' | 'yellow' | 'red';
    truckCount?: number;
}

interface TransportRequest {
    id: string;
    farmerUid: string;
    farmerName: string;
    mandal: string;
    district: string;
    crop: string;
    quantityQtl: number;
    status: string;
}

export default function TransportPage() {
    const { user, loading: authLoading } = useAuth();
    const router = useRouter();
    const [availability, setAvailability] = useState<TransportAvailability[]>([]);
    const [requestsByMandal, setRequestsByMandal] = useState<Record<string, TransportRequest[]>>({});
    const [loading, setLoading] = useState(true);
    const [registering, setRegistering] = useState(false);
    const [farmerMandal, setFarmerMandal] = useState('');
    const [farmerDistrict, setFarmerDistrict] = useState('');
    const [farmerCrop, setFarmerCrop] = useState('paddy');
    const [farmerQtl, setFarmerQtl] = useState('');
    const [farmerName, setFarmerName] = useState('');
    const [toast, setToast] = useState('');

    useEffect(() => {
        if (!authLoading && !user) router.push('/auth');
    }, [user, authLoading, router]);

    useEffect(() => {
        if (!user) return;

        const fetchFarmer = async () => {
            try {
                const farmerSnap = await getDoc(doc(db, 'farmers', user.uid));
                const userSnap = await getDoc(doc(db, 'users', user.uid));
                if (farmerSnap.exists()) {
                    const f = farmerSnap.data();
                    setFarmerMandal(f.mandal || '');
                    setFarmerDistrict(f.district || '');
                    setFarmerCrop(f.crop || 'paddy');
                    setFarmerQtl(String(f.expectedQtl || ''));
                }
                if (userSnap.exists()) setFarmerName(userSnap.data().name || '');
            } catch { /* silent */ }
        };
        fetchFarmer();
    }, [user]);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [availRes, reqRes] = await Promise.all([
                    fetch('/api/transport/availability'),
                    fetch('/api/transport/requests'),
                ]);
                const avail = await availRes.json();
                const reqs: TransportRequest[] = await reqRes.json();
                setAvailability(Array.isArray(avail) ? avail : []);

                const byMandal: Record<string, TransportRequest[]> = {};
                for (const r of reqs) {
                    const m = r.mandal || 'Other';
                    if (!byMandal[m]) byMandal[m] = [];
                    byMandal[m].push(r);
                }
                setRequestsByMandal(byMandal);
            } catch {
                setToast('Connection issue. Some data may be outdated.');
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, []);

    const handleRegister = async () => {
        if (!user || !farmerMandal || !farmerDistrict || !farmerCrop) {
            setToast('Please fill mandal, district, and crop.');
            return;
        }
        setRegistering(true);
        try {
            const res = await fetch('/api/transport/request', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    farmerUid: user.uid,
                    farmerName,
                    mandal: farmerMandal,
                    district: farmerDistrict,
                    crop: farmerCrop,
                    quantityQtl: Number(farmerQtl) || 0,
                }),
            });
            const data = await res.json();
            if (data.success) {
                setToast('✓ Transport request registered! Farmers in your mandal will be notified.');
                const m = farmerMandal;
                setRequestsByMandal(prev => ({
                    ...prev,
                    [m]: [...(prev[m] || []), { id: data.requestId, farmerUid: user.uid, farmerName, mandal: farmerMandal, district: farmerDistrict, crop: farmerCrop, quantityQtl: Number(farmerQtl) || 0, status: 'pending' }],
                }));
            } else {
                setToast(data.message || 'Could not register.');
            }
        } catch {
            setToast('Connection issue. Please try again.');
        } finally {
            setRegistering(false);
        }
    };

    const levelColor = (l: string) => (l === 'green' ? '#2E7D32' : l === 'yellow' ? '#F9A825' : '#C62828');
    const levelLabel = (l: string) => (l === 'green' ? 'Good' : l === 'yellow' ? 'Limited' : 'Low');

    if (authLoading || loading) {
        return (
            <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#F7F7F7' }}>
                <div style={{ width: '32px', height: '32px', border: '3px solid #E8E8E8', borderTopColor: '#2E7D32', borderRadius: '50%', animation: 'spin 0.7s linear infinite' }} />
                <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
            </div>
        );
    }

    const myMandalCount = (requestsByMandal[farmerMandal] || []).length;
    const showGroupSaving = myMandalCount >= 3;

    return (
        <div style={{ minHeight: '100vh', background: '#F7F7F7', fontFamily: 'system-ui, sans-serif', paddingBottom: '80px' }}>
            <div style={{ padding: '24px 16px', maxWidth: '480px', margin: '0 auto' }}>
                <p style={{ fontWeight: 700, fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.1em', color: '#2E7D32', marginBottom: '4px' }}>TRANSPORT AVAILABILITY</p>
                <h1 style={{ fontWeight: 900, fontSize: '28px', color: '#0A0A0A', letterSpacing: '-0.03em', marginBottom: '20px' }}>Truck Availability</h1>

                {showGroupSaving && (
                    <div style={{ background: '#C8FF00', borderRadius: '16px', padding: '16px', marginBottom: '20px', border: '1px solid #E8E8E8' }}>
                        <p style={{ fontWeight: 800, fontSize: '16px', color: '#0A0A0A', marginBottom: '4px' }}>Group Saving Available</p>
                        <p style={{ fontSize: '14px', color: '#1B1B1B' }}>{myMandalCount} farmers in {farmerMandal} need transport. Share a truck and save!</p>
                    </div>
                )}

                {availability.length > 0 ? (
                    <div style={{ marginBottom: '24px' }}>
                        <p style={{ fontWeight: 700, fontSize: '12px', color: '#616161', marginBottom: '12px' }}>Availability by mandal</p>
                        {availability.map((a) => (
                            <div key={a.id} style={{ background: 'white', borderRadius: '16px', border: '1px solid #E8E8E8', padding: '16px', marginBottom: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <div>
                                    <span style={{ fontWeight: 700, fontSize: '15px', color: '#1B1B1B' }}>{a.mandal}</span>
                                    <span style={{ fontSize: '13px', color: '#616161', marginLeft: '8px' }}>{a.district}</span>
                                </div>
                                <span style={{
                                    background: levelColor(a.level),
                                    color: a.level === 'yellow' ? '#1B1B1B' : 'white',
                                    borderRadius: '9999px',
                                    padding: '4px 12px',
                                    fontWeight: 700,
                                    fontSize: '12px',
                                    textTransform: 'uppercase',
                                }}>{levelLabel(a.level)}</span>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div style={{ background: 'white', borderRadius: '16px', border: '1px solid #E8E8E8', padding: '24px', marginBottom: '24px', textAlign: 'center', color: '#616161', fontSize: '14px' }}>
                        No transport availability data yet. Register below to be notified.
                    </div>
                )}

                <div style={{ background: 'white', borderRadius: '16px', border: '1px solid #E8E8E8', padding: '20px' }}>
                    <p style={{ fontWeight: 700, fontSize: '12px', color: '#2E7D32', marginBottom: '12px' }}>I NEED TRANSPORT</p>
                    <p style={{ fontSize: '14px', color: '#616161', marginBottom: '16px' }}>Register your need — we&apos;ll match you with others in your mandal for group transport.</p>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '16px' }}>
                        <div>
                            <label style={{ fontSize: '11px', fontWeight: 600, color: '#616161', display: 'block', marginBottom: '4px' }}>MANDAL</label>
                            <input
                                value={farmerMandal}
                                onChange={e => setFarmerMandal(e.target.value)}
                                placeholder="e.g. Warangal Urban"
                                style={{ width: '100%', padding: '12px 16px', borderRadius: '12px', border: '1px solid #E8E8E8', fontSize: '15px' }}
                            />
                        </div>
                        <div>
                            <label style={{ fontSize: '11px', fontWeight: 600, color: '#616161', display: 'block', marginBottom: '4px' }}>DISTRICT</label>
                            <input
                                value={farmerDistrict}
                                onChange={e => setFarmerDistrict(e.target.value)}
                                placeholder="e.g. Warangal"
                                style={{ width: '100%', padding: '12px 16px', borderRadius: '12px', border: '1px solid #E8E8E8', fontSize: '15px' }}
                            />
                        </div>
                        <div>
                            <label style={{ fontSize: '11px', fontWeight: 600, color: '#616161', display: 'block', marginBottom: '4px' }}>CROP</label>
                            <select value={farmerCrop} onChange={e => setFarmerCrop(e.target.value)} style={{ width: '100%', padding: '12px 16px', borderRadius: '12px', border: '1px solid #E8E8E8', fontSize: '15px' }}>
                                {Object.entries(CROP_NAMES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                            </select>
                        </div>
                        <div>
                            <label style={{ fontSize: '11px', fontWeight: 600, color: '#616161', display: 'block', marginBottom: '4px' }}>QUANTITY (Qt)</label>
                            <input
                                type="number"
                                value={farmerQtl}
                                onChange={e => setFarmerQtl(e.target.value)}
                                placeholder="e.g. 50"
                                style={{ width: '100%', padding: '12px 16px', borderRadius: '12px', border: '1px solid #E8E8E8', fontSize: '15px' }}
                            />
                        </div>
                    </div>
                    <button
                        onClick={handleRegister}
                        disabled={registering || !farmerMandal || !farmerDistrict}
                        style={{
                            width: '100%', padding: '14px 28px', background: registering || !farmerMandal || !farmerDistrict ? '#BDBDBD' : '#2E7D32',
                            color: 'white', fontWeight: 700, fontSize: '15px', border: 'none', borderRadius: '9999px', cursor: registering || !farmerMandal || !farmerDistrict ? 'not-allowed' : 'pointer',
                        }}
                    >
                        {registering ? 'Registering...' : 'Register Transport Need'}
                    </button>
                </div>

                {toast && (
                    <div style={{ position: 'fixed', bottom: '80px', left: '16px', right: '16px', background: '#1B1B1B', color: 'white', padding: '14px 20px', borderRadius: '16px', fontSize: '14px', zIndex: 50, maxWidth: '448px', margin: '0 auto' }}>
                        {toast}
                    </div>
                )}
            </div>
            <BottomNavBar />
        </div>
    );
}
