'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { collection, query, where, getDocs, onSnapshot } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';
import { useAuth } from '@/contexts/AuthContext';
import { useT } from '@/contexts/LangContext';
import {
    ChevronRight,
    CheckCircle2
} from 'lucide-react';

const MSP_VALUES: Record<string, number> = {
    paddy: 2183, cotton: 7121, maize: 2225, turmeric: 7000, red_chilli: 5500,
};

const CROPS = ['paddy', 'cotton', 'maize', 'turmeric', 'red_chilli'];

interface Listing {
    listingId: string; crop: string; variety: string; quantityQtl: number;
    targetDate: string; pricePerQtl: number; district: string; status: string; isBelowMSP: boolean;
}
interface Match {
    matchId: string; farmerUid: string; crop: string; quantityQtl: number; pricePerQtl: number; matchedAt: { seconds: number };
}

export default function BuyerDashboardPage() {
    const { user, loading: authLoading } = useAuth();
    const { t, lang } = useT();
    const router = useRouter();
    const [listings, setListings] = useState<Listing[]>([]);
    const [matches, setMatches] = useState<Match[]>([]);
    const [loading, setLoading] = useState(true);
    const [posting, setPosting] = useState(false);
    const [toast, setToast] = useState('');

    const [crop, setCrop] = useState('paddy');
    const [variety, setVariety] = useState('');
    const [quantity, setQuantity] = useState('');
    const [targetDate, setTargetDate] = useState('');
    const [price, setPrice] = useState('');
    const [district, setDistrict] = useState('Warangal');

    useEffect(() => {
        if (!authLoading && !user) router.push('/');
    }, [user, authLoading, router]);

    useEffect(() => {
        if (!user) return;
        const unsubMatches = onSnapshot(query(collection(db, 'matches'), where('buyerUid', '==', user.uid)), (snap) => {
            setMatches(snap.docs.map(d => d.data() as Match));
        });
        const fetchData = async () => {
            try {
                const listingSnap = await getDocs(query(collection(db, 'buyer_listings'), where('buyerUid', '==', user.uid)));
                setListings(listingSnap.docs.map(d => d.data() as Listing));
            } catch { }
            setLoading(false);
        };
        fetchData();
        return () => unsubMatches();
    }, [user]);

    const handlePost = async () => {
        if (!user) return;
        if (!crop || !quantity || !price) { alert('Please fill all required fields.'); return; }
        setPosting(true);
        try {
            const res = await fetch('/api/marketplace/post-demand', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ buyerUid: user.uid, crop, variety, quantityQtl: Number(quantity), targetDate, pricePerQtl: Number(price), district }),
            });
            const data = await res.json();
            if (data.success) {
                setVariety(''); setQuantity(''); setTargetDate(''); setPrice('');
                const snap = await getDocs(query(collection(db, 'buyer_listings'), where('buyerUid', '==', user.uid)));
                setListings(snap.docs.map(d => d.data() as Listing));
            }
        } catch { }
        setPosting(false);
    };

    if (authLoading || loading) return <div className="spinner" />;

    const msp = MSP_VALUES[crop] || 2183;
    const belowMSP = Number(price) > 0 && Number(price) < msp;

    return (
        <div style={{ minHeight: '100vh', background: 'var(--background)' }}>
            <header style={{ height: '64px', background: 'white', borderBottom: '1px solid #E8E8E8', display: 'flex', alignItems: 'center', position: 'sticky', top: 0, zIndex: 100 }}>
                <div className="container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div style={{ fontSize: '20px', fontWeight: 900, color: '#0A0A0A', letterSpacing: '-0.02em' }}>
                        {t('buyer_terminal').toUpperCase()}
                    </div>
                    <button onClick={() => auth.signOut()} style={{ background: 'transparent', color: '#616161', border: 'none', cursor: 'pointer', fontWeight: 800, fontSize: '12px', letterSpacing: '0.05em' }}>
                        {t('logout').toUpperCase()}
                    </button>
                </div>
            </header>

            <main className="container" style={{ paddingTop: '32px', paddingBottom: '100px' }}>
                <div className="grid md-grid-cols-3">

                    {/* Left: Create Demand Listing */}
                    <div className="farmer-card" style={{ height: 'fit-content' }}>
                        <div className="card-title">{t('new_demand_listing')}</div>
                        <div style={{ background: '#F7F7F7', padding: '16px', borderRadius: '16px', marginBottom: '24px' }}>
                            <div style={{ fontSize: '11px', fontWeight: 800, color: 'var(--primary)', letterSpacing: '0.1em', marginBottom: '8px' }}>SYSTEM ALERT</div>
                            <div style={{ fontSize: '13px', fontWeight: 700, color: '#0A0A0A', lineHeight: 1.4 }}>
                                {t('msp_for')} {crop.toUpperCase()}: ₹{msp}/{t('quintal_short')}. {t('msp_warning')}
                            </div>
                        </div>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                            <div>
                                <label>{t('crop_type').toUpperCase()}</label>
                                <select className="input-field" value={crop} onChange={e => setCrop(e.target.value)}>
                                    {CROPS.map(c => <option key={c} value={c}>{c.toUpperCase()}</option>)}
                                </select>
                            </div>
                            <div>
                                <label>{t('variety').toUpperCase()}</label>
                                <input className="input-field" value={variety} onChange={e => setVariety(e.target.value)} placeholder={t('eg_sona_masuri')} />
                            </div>
                            <div className="grid grid-cols-2">
                                <div>
                                    <label>{t('quantity').toUpperCase()} ({t('quintals_short').toUpperCase()})</label>
                                    <input className="input-field" type="number" value={quantity} onChange={e => setQuantity(e.target.value)} placeholder="0" />
                                </div>
                                <div>
                                    <label>{t('target_date').toUpperCase()}</label>
                                    <input className="input-field" type="date" value={targetDate} onChange={e => setTargetDate(e.target.value)} />
                                </div>
                            </div>
                            <div>
                                <label>{t('offer_price').toUpperCase()} (₹ / {t('quintals_short').toUpperCase()})</label>
                                <input className="input-field" type="number" value={price} onChange={e => setPrice(e.target.value)} style={{ borderColor: belowMSP ? 'var(--danger)' : 'var(--border)' }} />
                            </div>
                            <button className="btn-primary" onClick={handlePost} disabled={posting}>
                                {posting ? t('posting') : t('proceed_to_market')}
                            </button>
                        </div>
                    </div>

                    {/* Middle: Active Listings & Matches */}
                    <div style={{ gridColumn: 'span 2' }}>
                        <div className="grid grid-cols-1">

                            <div className="farmer-card">
                                <div className="card-title">{t('fairness_match_pipeline')}</div>
                                {matches.length === 0 ? (
                                    <div style={{ textAlign: 'center', padding: '40px', background: 'var(--background)', borderRadius: '16px' }}>
                                        <p style={{ color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 600 }}>{t('waiting_for_matches')}</p>
                                    </div>
                                ) : (
                                    <div className="grid grid-cols-1">
                                        {matches.map(m => (
                                            <div key={m.matchId} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '20px', background: '#C8FF00', borderRadius: '16px', marginBottom: '12px' }}>
                                                <div>
                                                    <div style={{ fontWeight: 900, color: '#0A0A0A', fontSize: '16px', letterSpacing: '-0.02em' }}>{t('match_verified').toUpperCase()}</div>
                                                    <div style={{ fontSize: '14px', fontWeight: 600, color: '#0A0A0A' }}>{m.crop.toUpperCase()} • {m.quantityQtl} {t('quintals_short')} @ ₹{m.pricePerQtl}</div>
                                                </div>
                                                <CheckCircle2 color="#0A0A0A" />
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>

                            <div className="farmer-card">
                                <div className="card-title">{t('live_demand_pool')}</div>
                                <div className="grid md-grid-cols-2">
                                    {listings.map(l => (
                                        <div key={l.listingId} style={{ padding: '16px', border: '1px solid var(--divider)', borderRadius: '8px' }}>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}>
                                                <span style={{ fontWeight: 800 }}>{l.crop.toUpperCase()}</span>
                                                <span className={`badge ${l.status === 'matched' ? 'badge-success' : 'badge-warning'}`}>{l.status ? t(`status_${l.status}`) : t('status_active')}</span>
                                            </div>
                                            <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                                                {l.quantityQtl} {t('quintals_short')} • ₹{l.pricePerQtl}/{t('quintals_short')}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>

                        </div>
                    </div>

                </div>
            </main>
        </div>
    );
}
