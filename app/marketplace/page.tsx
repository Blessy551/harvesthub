'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuth } from '@/contexts/AuthContext';
import { useT } from '@/contexts/LangContext';
import BottomNavBar from '@/components/BottomNavBar';
import {
    ChevronRight,
    CheckCircle2
} from 'lucide-react';

const MSP_VALUES: Record<string, number> = {
    paddy: 2183, cotton: 7121, maize: 2225, turmeric: 7000, red_chilli: 5500,
};

interface Listing {
    listingId: string;
    crop: string;
    variety: string;
    quantityQtl: number;
    targetDate: string;
    pricePerQtl: number;
    district: string;
    status: string;
    isBelowMSP: boolean;
}

export default function MarketplacePage() {
    const { user, loading: authLoading } = useAuth();
    const { t, lang } = useT();
    const router = useRouter();
    const [listings, setListings] = useState<Listing[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [filterCrop, setFilterCrop] = useState('all');
    const [acceptingId, setAcceptingId] = useState<string | null>(null);

    useEffect(() => {
        if (!authLoading && !user) router.push('/');
    }, [user, authLoading, router]);

    useEffect(() => {
        const fetchListings = async () => {
            try {
                // 1. Fetch from Firestore
                const q = query(collection(db, 'buyer_listings'), where('status', '==', 'open'));
                const snap = await getDocs(q);
                let data = snap.docs.map(doc => ({ ...doc.data() as Listing, listingId: doc.id }));

                // 2. Fetch from Dummy Data for breadth
                const res = await fetch('/fallback-data/buyer_listings.json');
                if (res.ok) {
                    const dummy = await res.json();
                    data = [...data, ...dummy.slice(0, 50)]; // Add 50 dummy records for scale
                }

                setListings(data);
            } catch (err) {
                console.error(err);
            } finally {
                setLoading(false);
            }
        };
        fetchListings();
    }, []);

    const filtered = listings.filter(l => {
        const matchesSearch = l.crop.toLowerCase().includes(searchTerm.toLowerCase()) || l.variety.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesCrop = filterCrop === 'all' || l.crop === filterCrop;
        return matchesSearch && matchesCrop;
    });

    const handleAccept = async (listingId: string) => {
        if (!user) return;
        if (!window.confirm(t('confirm_accept_msg'))) return;

        setAcceptingId(listingId);
        try {
            const res = await fetch('/api/marketplace/accept', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ farmerUid: user.uid, listingId }),
            });
            const result = await res.json();
            if (result.success) {
                router.push('/dashboard');
            } else if (result.reason === 'below_msp') {
                alert(result.message);
            }
        } catch {
            alert('Failed to accept listing.');
        } finally {
            setAcceptingId(null);
        }
    };

    if (authLoading || loading) return <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><div className="spinner" /></div>;

    return (
        <div style={{ minHeight: '100vh', background: 'var(--background)' }}>
            <header style={{ height: '64px', background: 'white', borderBottom: '1px solid #E8E8E8', display: 'flex', alignItems: 'center', position: 'sticky', top: 0, zIndex: 100 }}>
                <div className="container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div style={{ fontSize: '20px', fontWeight: 900, color: '#0A0A0A', letterSpacing: '-0.02em' }}>
                        {t('marketplace').toUpperCase()}
                    </div>
                </div>
            </header>

            <main className="container" style={{ paddingTop: '32px', paddingBottom: '100px' }}>

                {/* Search & Filter Bar */}
                <div className="farmer-card" style={{ padding: '16px', marginBottom: '32px' }}>
                    <div className="grid md-grid-cols-3" style={{ gap: '16px', alignItems: 'flex-end' }}>
                        <div style={{ flex: 2 }}>
                            <label style={{ marginBottom: '8px', display: 'block', fontSize: '11px', fontWeight: 800, color: '#616161' }}>SEARCH CROP OR VARIETY</label>
                            <input
                                className="input-field"
                                placeholder="e.g. Sona Masuri Paddy"
                                value={searchTerm}
                                onChange={e => setSearchTerm(e.target.value)}
                                style={{ borderRadius: '12px' }}
                            />
                        </div>
                        <div>
                            <label style={{ marginBottom: '8px', display: 'block', fontSize: '11px', fontWeight: 800, color: '#616161' }}>FILTER BY CROP</label>
                            <select
                                className="input-field"
                                value={filterCrop}
                                onChange={e => setFilterCrop(e.target.value)}
                                style={{ borderRadius: '12px' }}
                            >
                                <option value="all">All Crops</option>
                                <option value="paddy">Paddy</option>
                                <option value="cotton">Cotton</option>
                                <option value="maize">Maize</option>
                            </select>
                        </div>
                        <div style={{ textAlign: 'right', paddingBottom: '14px' }}>
                            <span style={{ fontSize: '14px', fontWeight: 800, color: '#0A0A0A' }}>
                                {filtered.length} Listings Found
                            </span>
                        </div>
                    </div>
                </div>

                {/* Fairness Engine Policy Banner */}
                <div style={{ background: '#C8FF00', padding: '24px', borderRadius: '24px', marginBottom: '32px', display: 'flex', gap: '20px', alignItems: 'center' }}>
                    <div style={{ flex: 1 }}>
                        <h3 style={{ color: '#0A0A0A', fontWeight: 900, fontSize: '18px', marginBottom: '4px', letterSpacing: '-0.02em' }}>{t('marketplace_policy_title')}</h3>
                        <p style={{ fontSize: '14px', color: '#0A0A0A', opacity: 0.8, maxWidth: '800px', fontWeight: 500 }}>
                            {t('marketplace_policy_text')}
                        </p>
                    </div>
                </div>

                {/* Grid Layout for Listings */}
                <div className="grid md-grid-cols-2 md-grid-cols-3">
                    {filtered.map(l => {
                        const msp = MSP_VALUES[l.crop] || 2183;
                        const isBelow = l.pricePerQtl < msp;

                        return (
                            <div key={l.listingId} className="farmer-card" style={{ display: 'flex', flexDirection: 'column', transition: 'transform 0.2s', cursor: 'pointer' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px' }}>
                                    <div>
                                        <div style={{ fontWeight: 900, fontSize: '18px', color: 'var(--text-primary)' }}>{l.crop.toUpperCase()}</div>
                                        <div style={{ fontSize: '13px', color: 'var(--text-secondary)', fontWeight: 600 }}>{l.variety}</div>
                                    </div>
                                    <div style={{ textAlign: 'right' }}>
                                        <div style={{ fontSize: '20px', fontWeight: 900, color: isBelow ? 'var(--danger)' : 'var(--success)' }}>₹{l.pricePerQtl}</div>
                                        <div style={{ fontSize: '10px', fontWeight: 800, color: 'var(--text-disabled)' }}>PER QUINTAL</div>
                                    </div>
                                </div>

                                <div style={{ background: 'var(--background)', padding: '12px', borderRadius: '12px', marginBottom: '20px', flex: 1 }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px', fontSize: '13px' }}>
                                        <span style={{ fontSize: '11px', fontWeight: 800, color: 'var(--text-secondary)' }}>LOCATION</span>
                                        <strong>{l.district} Mandal</strong>
                                    </div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px' }}>
                                        <span style={{ fontSize: '11px', fontWeight: 800, color: 'var(--text-secondary)' }}>DEMAND</span>
                                        <strong>{l.quantityQtl} Quintals</strong>
                                    </div>
                                </div>

                                {isBelow && (
                                    <div style={{ background: 'var(--danger-light)', color: 'var(--danger)', padding: '10px', borderRadius: '4px', fontSize: '11px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '16px', position: 'relative' }} title={t('restricted_tooltip')}>
                                        <span>BELOW GOVERNMENT MSP (₹{msp})</span>
                                    </div>
                                )}

                                <button
                                    className={isBelow ? "btn-secondary" : "btn-primary"}
                                    disabled={isBelow || acceptingId === l.listingId}
                                    onClick={() => handleAccept(l.listingId)}
                                    style={{ height: '44px', fontSize: '14px' }}
                                >
                                    {acceptingId === l.listingId ? t('processing') : (isBelow ? t('restricted_deal') : t('accept_offer'))}
                                </button>
                            </div>
                        );
                    })}
                </div>

                {filtered.length === 0 && (
                    <div style={{ textAlign: 'center', padding: '100px 0' }}>
                        <span style={{ fontSize: '48px' }}>🔍</span>
                        <p style={{ marginTop: '16px', color: 'var(--text-secondary)' }}>No matching listings found for "{searchTerm}"</p>
                    </div>
                )}
            </main>

            <BottomNavBar />
        </div>
    );
}
