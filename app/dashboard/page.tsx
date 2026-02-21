'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { doc, getDoc, updateDoc, onSnapshot } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';
import { useAuth } from '@/contexts/AuthContext';
import { useT } from '@/contexts/LangContext';
import BottomNavBar from '@/components/BottomNavBar';
import {
    Save,
    ChevronRight,
    CheckCircle2,
    Users,
    CloudSun,
    LogOut
} from 'lucide-react';
import WeatherChart from '@/components/WeatherChart';

const STATUS_ORDER = ['growing', 'harvested', 'stored', 'transported', 'sold'];

interface DashboardData {
    farmer: {
        uid: string; name: string; crop: string; variety: string; mandal: string; sownDate: string;
        fieldSize_acres: number; expectedQtl: number | null; viability_days: number;
        harvestWeek: number; status: string; estimatedPrice: number | null; actualPrice: number | null;
        quantityConfirmed?: boolean;
    };
    supply_pressure: { farmer_count: number; level: string; label: string };
    msp: number;
    current_mandi_price: number;
    viability_status: string;
}

interface AIResult {
    loading: boolean; data: any | null; error: boolean;
}

const SectionEyebrow = ({ children }: { children: React.ReactNode }) => (
    <div style={{ fontSize: '11px', fontWeight: 800, color: 'var(--primary)', letterSpacing: '0.1em', marginBottom: '8px', textTransform: 'uppercase' }}>
        {children}
    </div>
);

const HeroStatCard = ({ value, label, primary = false, onClick }: { value: string | number; label: string; primary?: boolean; onClick?: () => void }) => (
    <div
        onClick={onClick}
        style={{
            minWidth: '140px',
            padding: '16px',
            borderRadius: '24px',
            background: primary ? '#C8FF00' : 'white',
            border: primary ? 'none' : '1px solid #E8E8E8',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            cursor: onClick ? 'pointer' : 'default'
        }}
    >
        <div style={{ fontSize: '32px', fontWeight: 900, color: '#0A0A0A', letterSpacing: '-0.04em' }}>{value}</div>
        <div style={{ fontSize: '12px', fontWeight: 600, color: primary ? '#0A0A0A' : '#616161' }}>{label}</div>
    </div>
);

export default function DashboardPage() {
    const { user, loading: authLoading } = useAuth();
    const { t, lang } = useT();
    const router = useRouter();
    const [dashboard, setDashboard] = useState<DashboardData | null>(null);
    const [pageLoading, setPageLoading] = useState(true);
    const [harvestAI, setHarvestAI] = useState<AIResult>({ loading: false, data: null, error: false });
    const [sellAI, setSellAI] = useState<AIResult>({ loading: false, data: null, error: false });
    const [quantityAI, setQuantityAI] = useState<AIResult>({ loading: false, data: null, error: false });
    const [showSellPanel, setShowSellPanel] = useState(false);
    const [showStatusSheet, setShowStatusSheet] = useState(false);
    const [editYield, setEditYield] = useState(false);
    const [newYield, setNewYield] = useState('');
    const [actualPrice, setActualPrice] = useState('');
    const [toast, setToast] = useState('');

    const showToast = (msg: string) => {
        setToast(msg);
        setTimeout(() => setToast(''), 4000);
    };

    useEffect(() => {
        if (!authLoading && !user) router.push('/');
    }, [user, authLoading, router]);

    useEffect(() => {
        if (!user) return;
        const uid = user.uid;

        const fetchDashboard = async () => {
            try {
                const res = await fetch(`/api/dashboard/summary?uid=${uid}`);
                if (res.ok) {
                    const data = await res.json();
                    setDashboard(data);
                }
            } catch {
                showToast(t('unavailable'));
            } finally {
                setPageLoading(false);
            }
        };

        fetchDashboard();
        const unsub = onSnapshot(doc(db, 'farmers', uid), () => fetchDashboard());
        return () => unsub();
    }, [user, t]);

    const loadHarvestAI = useCallback(async () => {
        if (!dashboard) return;
        setHarvestAI({ loading: true, data: null, error: false });
        try {
            const res = await fetch('/api/ai/harvest', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    crop: dashboard.farmer.crop,
                    variety: dashboard.farmer.variety,
                    sownDate: dashboard.farmer.sownDate,
                    fieldSize_acres: dashboard.farmer.fieldSize_acres,
                    district: 'Warangal',
                    viability_days: dashboard.farmer.viability_days,
                    current_price: dashboard.current_mandi_price,
                    msp: dashboard.msp,
                    farmer_count: dashboard.supply_pressure.farmer_count,
                    language: lang,
                }),
            });
            const data = await res.json();
            setHarvestAI({ loading: false, data, error: false });
        } catch {
            setHarvestAI({ loading: false, data: null, error: true });
        }
    }, [dashboard, lang]);

    useEffect(() => {
        if (dashboard && !harvestAI.data && !harvestAI.loading && !harvestAI.error) loadHarvestAI();
    }, [dashboard, loadHarvestAI, harvestAI.data, harvestAI.loading, harvestAI.error]);

    const loadQuantityAI = useCallback(async () => {
        if (!dashboard) return;
        setQuantityAI({ loading: true, data: null, error: false });
        try {
            const res = await fetch('/api/ai/quantity', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    crop: dashboard.farmer.crop,
                    variety: dashboard.farmer.variety,
                    fieldSize_acres: dashboard.farmer.fieldSize_acres,
                    district: 'Warangal',
                    season: 'Kharif',
                    district_avg_qtl_per_acre: 18,
                }),
            });
            const data = await res.json();
            setQuantityAI({ loading: false, data, error: false });
        } catch {
            setQuantityAI({ loading: false, data: null, error: true });
        }
    }, [dashboard]);

    useEffect(() => {
        if (dashboard && !quantityAI.data && !quantityAI.loading && !quantityAI.error) loadQuantityAI();
    }, [dashboard, loadQuantityAI, quantityAI.data, quantityAI.loading, quantityAI.error]);

    const loadSellAI = async () => {
        if (!dashboard) return;
        setShowSellPanel(true);
        setSellAI({ loading: true, data: null, error: false });
        try {
            const res = await fetch('/api/ai/sell', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    viability_days: dashboard.farmer.viability_days,
                    rain_in_3_days: false,
                    current_price: dashboard.current_mandi_price,
                    msp: dashboard.msp,
                    farmer_count_this_week: dashboard.supply_pressure.farmer_count,
                    storage_capacity_pct: 70,
                    transport_availability: 'medium',
                    matched_buyer_offer: { exists: false },
                    language: lang,
                }),
            });
            const data = await res.json();
            setSellAI({ loading: false, data, error: false });
        } catch {
            setSellAI({ loading: false, data: null, error: true });
        }
    };

    const handleUpdateYield = async () => {
        if (!user || !dashboard || !newYield) return;
        try {
            await updateDoc(doc(db, 'farmers', user.uid), { expectedQtl: Number(newYield) });
            setDashboard({
                ...dashboard,
                farmer: { ...dashboard.farmer, expectedQtl: Number(newYield) }
            });
            setEditYield(false);
            showToast(t('yield_updated_msg') || 'Yield updated.');
        } catch {
            showToast(t('failed_update_yield') || 'Failed to update yield.');
        }
    };

    const handleConfirmQuantity = async () => {
        if (!user || !dashboard) return;
        try {
            await updateDoc(doc(db, 'farmers', user.uid), { quantityConfirmed: true });
            setDashboard({
                ...dashboard,
                farmer: { ...dashboard.farmer, quantityConfirmed: true }
            });
            showToast(t('confirmed_qtl_msg'));
        } catch {
            showToast(t('failed_confirm_quantity'));
        }
    };

    const handleAcceptRec = async () => {
        if (!user || !dashboard) return;
        try {
            // Extract numeric week if possible, otherwise default to 1
            const window = (harvestAI.data as any)?.recommended_window || "";
            const weekNum = parseInt(window.match(/\d+/)?.[0] || "1");

            await updateDoc(doc(db, 'farmers', user.uid), {
                status: 'harvested',
                harvestWeek: weekNum
            });

            setDashboard({
                ...dashboard,
                farmer: { ...dashboard.farmer, status: 'harvested', harvestWeek: weekNum }
            });
            showToast(t('accepted_recommendation_msg'));
            // Force reload to ensure all AI boxes refresh with new status
            loadHarvestAI();
            setShowSellPanel(false); // Reset sell intelligence
        } catch (error) {
            console.error("Failed to accept recommendation:", error);
            showToast(t('failed_accept_recommendation'));
        }
    };

    const handleNextStatus = async () => {
        if (!user || !dashboard || currentStatusIdx >= STATUS_ORDER.length - 1) return;
        const nextStatus = STATUS_ORDER[currentStatusIdx + 1];
        try {
            await updateDoc(doc(db, 'farmers', user.uid), { status: nextStatus });
            setDashboard({ ...dashboard, farmer: { ...dashboard.farmer, status: nextStatus } });
            showToast(`${t('status_updated_to')} ${nextStatus.toUpperCase()}`);
        } catch {
            showToast(t('failed_update_status'));
        }
    };

    const handleUpdatePrice = async () => {
        if (!user || !dashboard || !actualPrice) return;
        try {
            await updateDoc(doc(db, 'farmers', user.uid), { actualPrice: Number(actualPrice) });
            setDashboard({ ...dashboard, farmer: { ...dashboard.farmer, actualPrice: Number(actualPrice) } });
            showToast(t('price_updated_msg'));
        } catch {
            showToast(t('failed_update_price'));
        }
    };

    if (authLoading || pageLoading) return <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><div className="spinner" /></div>;
    if (!dashboard) return null;

    const f = dashboard.farmer;
    const sp = dashboard.supply_pressure;
    const currentStatusIdx = STATUS_ORDER.indexOf(f.status);
    const isEmergency = f.viability_days < 3;

    return (
        <div style={{ minHeight: '100vh', background: 'var(--background)' }}>

            {/* Emergency Banner */}
            {(isEmergency || dashboard.viability_status === 'red') && (
                <div style={{ background: '#C62828', color: 'white', padding: '16px', textAlign: 'center', fontWeight: 800, fontSize: '16px', position: 'sticky', top: 0, zIndex: 100 }}>
                    ⚠️ {t('emergency_sell_message')}
                </div>
            )}

            <main className="container" style={{ paddingTop: '40px', paddingBottom: '120px' }}>

                {/* Header */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <SectionEyebrow>{t('your_farm_overview') || 'YOUR FARM OVERVIEW'}</SectionEyebrow>
                    <button
                        onClick={async () => {
                            await auth.signOut();
                            router.push('/onboarding?role=farmer');
                        }}
                        style={{
                            background: 'none',
                            border: 'none',
                            padding: '8px',
                            color: '#616161',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                            fontSize: '13px',
                            fontWeight: 700
                        }}
                    >
                        <LogOut size={18} />
                        {t('logout').toUpperCase()}
                    </button>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div>
                        <h1 style={{ fontSize: '36px', fontWeight: 900, color: '#0A0A0A', letterSpacing: '-0.04em', lineHeight: 1 }}>
                            {f.crop.toUpperCase()}
                            <span style={{ display: 'block', fontSize: '20px', color: '#616161', fontWeight: 600, marginTop: '4px' }}>
                                {f.variety}
                            </span>
                        </h1>
                    </div>
                </div>

                {/* Regional Quick Insight */}
                <div style={{ background: 'white', border: '1px solid #E8E8E8', borderRadius: '24px', padding: '20px', marginBottom: '32px', display: 'flex', alignItems: 'center', gap: '16px' }}>
                    <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: 'var(--primary-light)', color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <Users size={24} />
                    </div>
                    <div>
                        <div style={{ fontSize: '14px', fontWeight: 800, color: '#0A0A0A' }}>{t('regional_coordination') || 'REGIONAL COORDINATION'}</div>
                        <div style={{ fontSize: '12px', color: '#616161', fontWeight: 600 }}>
                            {sp.farmer_count} farmers in {f.mandal} are targeting this window.
                        </div>
                    </div>
                </div>

                {/* Hero Stats */}
                <div style={{ display: 'flex', gap: '12px', overflowX: 'auto', paddingBottom: '16px', marginBottom: '40px', scrollbarWidth: 'none' }} className="no-scrollbar">
                    <HeroStatCard value={f.viability_days} label={t('viability_days_label') || 'DAYS VIABLE'} primary />
                    <HeroStatCard value={`${f.harvestWeek}w`} label={t('harvest_week_label') || 'HARVEST WEEK'} />
                    <HeroStatCard value={`${f.fieldSize_acres}ac`} label={t('field_size_label') || 'FIELD SIZE'} />
                    <HeroStatCard value={f.sownDate} label={t('sown_date').toUpperCase() || 'SOWN DATE'} />
                    <HeroStatCard
                        value={`${f.expectedQtl}qt`}
                        label={t('expected_yield_label') || 'EXPECTED YIELD'}
                        onClick={() => {
                            setNewYield(f.expectedQtl?.toString() || '');
                            setEditYield(true);
                        }}
                    />
                </div>

                {/* Edit Yield Modal-ish */}
                {editYield && (
                    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px' }}>
                        <div className="farmer-card" style={{ width: '100%', maxWidth: '340px', marginBottom: 0 }}>
                            <SectionEyebrow>CORRECT YIELD ESTIMATE</SectionEyebrow>
                            <input
                                className="input-field"
                                type="number"
                                value={newYield}
                                onChange={e => setNewYield(e.target.value)}
                                placeholder="Enter expected quintals"
                                autoFocus
                            />
                            <div style={{ display: 'flex', gap: '8px', marginTop: '16px' }}>
                                <button className="btn-primary" onClick={handleUpdateYield} style={{ flex: 1 }}>SAVE</button>
                                <button className="btn-secondary" onClick={() => setEditYield(false)} style={{ flex: 1 }}>CANCEL</button>
                            </div>
                        </div>
                    </div>
                )}

                <div className="grid grid-cols-1">

                    {/* Section 1: Supply Pressure */}
                    <div className="farmer-card">
                        <SectionEyebrow>{t('zone_activity') || 'ZONE ACTIVITY'}</SectionEyebrow>
                        <h2 style={{ fontSize: '20px', fontWeight: 800, marginBottom: '20px' }}>{t('this_week_in_your_mandal') || 'This Week in Your Mandal'}</h2>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                            <div className={`badge badge-${sp.level}`} style={{ width: 'fit-content', padding: '6px 16px', fontSize: '14px' }}>
                                {sp.level.toUpperCase()}
                            </div>
                            <div>
                                <div style={{ fontSize: '32px', fontWeight: 900, color: 'var(--success)', letterSpacing: '-0.04em' }}>
                                    {sp.farmer_count}
                                </div>
                                <div style={{ fontSize: '14px', color: '#616161', fontWeight: 500 }}>
                                    {t('farmers_targeting_window') || 'farmers targeting this harvest window'}
                                </div>
                            </div>
                            <div style={{ fontSize: '13px', color: '#616161', fontStyle: 'italic', borderTop: '1px solid #F7F7F7', paddingTop: '12px' }}>
                                {sp.label}
                            </div>
                        </div>
                    </div>

                    {/* Section 2: Harvest Recommendation (AIBox) */}
                    <div className="farmer-card">
                        <SectionEyebrow>{t('ai_powered') || 'AI COORDINATION'}</SectionEyebrow>
                        <h2 style={{ fontSize: '20px', fontWeight: 800, marginBottom: '12px' }}>{t('harvest_window')}</h2>
                        <div style={{ borderTop: '1px solid #E8E8E8', paddingTop: '20px', marginTop: '12px' }}>
                            {harvestAI.loading ? (
                                <div style={{ textAlign: 'center', padding: '40px' }}>
                                    <div className="spinner" style={{ margin: '0 auto 16px' }} />
                                    <p style={{ color: '#616161' }}>{t('generating_recommendation')}</p>
                                </div>
                            ) : harvestAI.data ? (
                                <>
                                    <div style={{ fontSize: '40px', fontWeight: 900, color: 'var(--primary)', letterSpacing: '-0.05em', marginBottom: '8px' }}>
                                        {harvestAI.data.recommended_window}
                                    </div>
                                    <div style={{ fontSize: '18px', fontWeight: 700, color: '#0A0A0A', marginBottom: '16px' }}>
                                        {harvestAI.data.price_estimate}
                                    </div>
                                    <p style={{ fontSize: '14px', color: '#616161', lineHeight: '1.6' }}>
                                        {lang === 'te' ? harvestAI.data.reasoning_telugu : harvestAI.data.reasoning_english}
                                    </p>

                                    <div style={{ marginTop: '24px', background: '#F7F7F7', borderRadius: '16px', padding: '16px' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                                            <CloudSun size={18} color="#616161" />
                                            <span style={{ fontSize: '11px', fontWeight: 800, color: '#616161' }}>{t('weather_outlook') || 'WEATHER OUTLOOK'}</span>
                                        </div>
                                        <WeatherChart />
                                    </div>

                                    {f.status === 'growing' && (
                                        <button className="btn-primary" onClick={handleAcceptRec} style={{ marginTop: '24px', borderRadius: '99px' }}>
                                            {t('accept_recommendation')}
                                        </button>
                                    )}
                                </>
                            ) : (
                                <p style={{ color: '#616161' }}>Recommendation unavailable.</p>
                            )}
                        </div>
                    </div>

                    {/* Section 3: Sell Intelligence / Market Forecast */}
                    <div className="farmer-card">
                        <SectionEyebrow>
                            {f.status === 'growing' ? (t('market_forecast') || 'MARKET FORECAST') : (t('sell_intelligence') || 'SELL INTELLIGENCE')}
                        </SectionEyebrow>
                        <h2 style={{ fontSize: '20px', fontWeight: 800, marginBottom: '12px' }}>
                            {f.status === 'growing' ? (t('predicted_window_intelligence') || 'Predicted Window Analysis') : t('sell_decision')}
                        </h2>
                        <div style={{ borderTop: '1px solid #E8E8E8', paddingTop: '20px', marginTop: '12px' }}>
                            {!sellAI.data ? (
                                <button className="btn-primary" onClick={loadSellAI} disabled={sellAI.loading} style={{ borderRadius: '99px' }}>
                                    {sellAI.loading ? t('analyzing') : t('analyze_sell_decision')}
                                </button>
                            ) : (
                                <>
                                    <div style={{
                                        fontSize: '48px', fontWeight: 900,
                                        color: sellAI.data.decision === 'SELL NOW' ? 'var(--success)' : sellAI.data.decision === 'EMERGENCY' ? '#C62828' : 'var(--warning)',
                                        letterSpacing: '-0.05em', marginBottom: '24px'
                                    }}>
                                        {f.status === 'growing' ? 'MATCH FOUND' : sellAI.data.decision}
                                    </div>

                                    <div style={{ marginBottom: '24px' }}>
                                        <SectionEyebrow>{t('decision_factors')}</SectionEyebrow>
                                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '12px' }}>
                                            {(sellAI.data.factors || sellAI.data.factor_breakdown).map((f: any, idx: number) => {
                                                const factorName = f.factor || f.name;
                                                const factorDetail = f.detail || f.status;
                                                const impact = (f.impact || 'neutral').toLowerCase();
                                                const impactColor = impact === 'positive' || impact === 'up' ? '#2E7D32' : impact === 'neutral' || impact === 'even' ? '#F9A825' : '#C62828';
                                                const impactBg = impact === 'positive' || impact === 'up' ? '#E8F5E9' : impact === 'neutral' || impact === 'even' ? '#FFF9C4' : '#FFEBEE';

                                                return (
                                                    <div key={idx} style={{
                                                        padding: '12px', background: 'white', border: '1px solid #E8E8E8', borderRadius: '16px',
                                                        display: 'flex', flexDirection: 'column', gap: '4px'
                                                    }}>
                                                        <div style={{ fontSize: '10px', fontWeight: 800, color: '#A0A0A0', textTransform: 'uppercase' }}>
                                                            {t(`factor_${factorName.trim().toLowerCase().replace(/ /g, '_')}`) || factorName}
                                                        </div>
                                                        <div style={{ fontSize: '14px', fontWeight: 900, color: '#0A0A0A' }}>{factorDetail}</div>
                                                        <div style={{
                                                            fontSize: '9px', fontWeight: 900, padding: '2px 8px', borderRadius: '99px', width: 'fit-content',
                                                            background: impactBg, color: impactColor, marginTop: '4px'
                                                        }}>
                                                            {impact.toUpperCase()}
                                                        </div>
                                                    </div>
                                                )
                                            })}
                                        </div>
                                    </div>
                                    <p style={{ fontSize: '14px', color: '#616161', lineHeight: '1.6' }}>
                                        {lang === 'te' ? sellAI.data.reasoning_telugu : sellAI.data.reasoning_english}
                                    </p>
                                    <button className="btn-secondary" onClick={loadSellAI} style={{ marginTop: '20px', fontSize: '13px', padding: '10px', borderRadius: '99px' }}>
                                        {t('refresh_sell_decision')}
                                    </button>
                                </>
                            )}
                        </div>
                    </div>

                    {/* Section 4: Yield Estimate (AIBox) */}
                    <div className="farmer-card">
                        <SectionEyebrow>{t('yield_intelligence') || 'YIELD INTELLIGENCE'}</SectionEyebrow>
                        <h2 style={{ fontSize: '20px', fontWeight: 800, marginBottom: '12px' }}>{t('expected_yield')}</h2>
                        <div style={{ borderTop: '1px solid #E8E8E8', paddingTop: '20px', marginTop: '12px' }}>
                            {quantityAI.loading ? (
                                <div className="spinner" style={{ margin: '0 auto' }} />
                            ) : quantityAI.data ? (
                                <>
                                    <div style={{ fontSize: '48px', fontWeight: 900, color: 'var(--primary)', letterSpacing: '-0.05em' }}>
                                        {f.quantityConfirmed ? f.expectedQtl : quantityAI.data.estimated_quintals}q
                                    </div>
                                    <div style={{ fontSize: '14px', color: '#616161', marginBottom: '20px' }}>
                                        {f.quantityConfirmed ? t('confirmed_qtl_msg') : `Range: ${quantityAI.data.range} quintals`}
                                    </div>
                                    {!f.quantityConfirmed && (
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                            <p style={{ fontSize: '14px', fontWeight: 600, color: '#0A0A0A' }}>Is this estimate accurate?</p>
                                            <div style={{ display: 'flex', gap: '8px' }}>
                                                <button className="btn-primary" onClick={handleConfirmQuantity} style={{ flex: 1, borderRadius: '99px', fontSize: '13px' }}>
                                                    YES
                                                </button>
                                                <button className="btn-secondary" onClick={() => {
                                                    setNewYield(f.expectedQtl?.toString() || '');
                                                    setEditYield(true);
                                                }} style={{ flex: 1, borderRadius: '99px', fontSize: '13px' }}>
                                                    NO, EDIT
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                    {f.quantityConfirmed && (
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--success)', fontWeight: 700 }}>
                                            <CheckCircle2 size={18} /> {t('confirmed_qtl_msg')}
                                        </div>
                                    )}
                                </>
                            ) : (
                                <p style={{ color: '#616161' }}>Yield estimate unavailable.</p>
                            )}
                        </div>
                    </div>

                    {/* Section 5: Post-Harvest Tracker */}
                    <div className="farmer-card">
                        <SectionEyebrow>{t('harvest_progress') || 'HARVEST PROGRESS'}</SectionEyebrow>
                        <h2 style={{ fontSize: '20px', fontWeight: 800, marginBottom: '24px' }}>{t('track_your_crop')}</h2>

                        <div style={{ display: 'flex', justifyContent: 'space-between', position: 'relative', marginBottom: '40px' }}>
                            {/* Connecting Line */}
                            <div style={{ position: 'absolute', top: '12px', left: 0, right: 0, height: '2px', background: '#E8E8E8', zIndex: 0 }} />
                            <div style={{ position: 'absolute', top: '12px', left: 0, width: `${(currentStatusIdx / (STATUS_ORDER.length - 1)) * 100}%`, height: '2px', background: 'var(--primary)', zIndex: 0, transition: 'width 0.3s' }} />

                            {STATUS_ORDER.map((step, idx) => (
                                <div key={step} style={{ zIndex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px', width: '20%' }}>
                                    <div style={{
                                        width: '24px', height: '24px', borderRadius: '50%',
                                        background: idx < currentStatusIdx ? 'var(--primary)' : idx === currentStatusIdx ? 'var(--primary)' : 'white',
                                        border: idx <= currentStatusIdx ? 'none' : '2px solid #E8E8E8',
                                        color: idx <= currentStatusIdx ? 'white' : '#BDBDBD',
                                        display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '10px', fontWeight: 700
                                    }}>
                                        {idx < currentStatusIdx ? <CheckCircle2 size={14} /> : idx + 1}
                                    </div>
                                    <span style={{ fontSize: '10px', fontWeight: 800, color: idx <= currentStatusIdx ? '#0A0A0A' : '#BDBDBD', textAlign: 'center' }}>
                                        {step.toUpperCase()}
                                    </span>
                                </div>
                            ))}
                        </div>

                        {currentStatusIdx < STATUS_ORDER.length - 1 && (
                            <button className="btn-primary" onClick={handleNextStatus} style={{ borderRadius: '99px' }}>
                                {t('advance_to')} {STATUS_ORDER[currentStatusIdx + 1].toUpperCase()}
                            </button>
                        )}

                        {/* Logistics info for Transported status */}
                        {f.status === 'transported' && (
                            <div style={{ marginTop: '32px', borderTop: '1px solid #E8E8E8', paddingTop: '24px' }}>
                                <SectionEyebrow>{t('logistics_info')}</SectionEyebrow>
                                <div style={{ background: 'white', border: '1px solid #E8E8E8', borderRadius: '16px', padding: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                        <span style={{ fontSize: '13px', color: '#616161' }}>{t('vehicle_assigned')}</span>
                                        <span style={{ fontSize: '13px', fontWeight: 700 }}>TS 03 UA 4592 (Truck)</span>
                                    </div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                        <span style={{ fontSize: '13px', color: '#616161' }}>{t('driver_contact')}</span>
                                        <span style={{ fontSize: '13px', fontWeight: 700 }}>+91 98765 43210</span>
                                    </div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                        <span style={{ fontSize: '13px', color: '#616161' }}>{t('destination_mandi')}</span>
                                        <span style={{ fontSize: '13px', fontWeight: 700 }}>Enumamula Market, Warangal</span>
                                    </div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '4px', paddingTop: '12px', borderTop: '1px solid #F7F7F7' }}>
                                        <span style={{ fontSize: '13px', color: '#616161' }}>{t('route_status')}</span>
                                        <div className="badge badge-yellow" style={{ fontSize: '10px' }}>{t('in_transit').toUpperCase()}</div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Profit Tracker logic */}
                        {f.status === 'sold' && (
                            <div style={{ marginTop: '32px', borderTop: '1px solid #E8E8E8', paddingTop: '24px' }}>
                                <SectionEyebrow>{t('sale_summary')}</SectionEyebrow>
                                <div style={{ background: '#0A0A0A', color: 'white', borderRadius: '24px', padding: '24px', marginBottom: '24px' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px' }}>
                                        <div>
                                            <div style={{ fontSize: '11px', color: 'rgba(255,255,255,0.6)', fontWeight: 800 }}>{t('receipt_id').toUpperCase()}</div>
                                            <div style={{ fontSize: '16px', fontWeight: 700 }}>#HH-2026-8841</div>
                                        </div>
                                        <div style={{ textAlign: 'right' }}>
                                            <div style={{ fontSize: '11px', color: 'rgba(255,255,255,0.6)', fontWeight: 800 }}>{t('payment_status').toUpperCase()}</div>
                                            <div style={{ fontSize: '14px', fontWeight: 700, color: '#C8FF00' }}>{t('paid').toUpperCase()}</div>
                                        </div>
                                    </div>

                                    <div style={{ borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '20px', marginBottom: '20px' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                                            <span style={{ color: 'rgba(255,255,255,0.6)', fontSize: '14px' }}>{t('quantity')}</span>
                                            <span style={{ fontWeight: 700 }}>{f.expectedQtl} Qt</span>
                                        </div>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                                            <span style={{ color: 'rgba(255,255,255,0.6)', fontSize: '14px' }}>{t('actual_price_received')}</span>
                                            <span style={{ fontWeight: 700 }}>₹{f.actualPrice || 0}</span>
                                        </div>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '16px', marginTop: '16px' }}>
                                            <span style={{ color: '#C8FF00', fontSize: '16px', fontWeight: 800 }}>{t('actual_income')}</span>
                                            <span style={{ color: '#C8FF00', fontSize: '20px', fontWeight: 900 }}>₹{(f.actualPrice || 0) * (f.expectedQtl || 0)}</span>
                                        </div>
                                    </div>

                                    <button className="btn-secondary" style={{ background: 'rgba(255,255,255,0.1)', border: 'none', color: 'white', width: '100%', borderRadius: '12px' }}>
                                        {t('view_receipt').toUpperCase()}
                                    </button>
                                </div>

                                <SectionEyebrow>{t('profit_tracker')}</SectionEyebrow>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                                    <div>
                                        <label style={{ fontSize: '11px', fontWeight: 700, color: '#616161', display: 'block', marginBottom: '8px' }}>
                                            {t('actual_price_received').toUpperCase()}
                                        </label>
                                        <div style={{ display: 'flex', gap: '8px' }}>
                                            <input
                                                className="input-field"
                                                type="number"
                                                value={actualPrice}
                                                onChange={e => setActualPrice(e.target.value)}
                                                placeholder={f.actualPrice?.toString() || "2200"}
                                                style={{ borderRadius: '12px' }}
                                            />
                                            <button className="btn-primary" style={{ width: '52px', borderRadius: '12px', padding: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }} onClick={handleUpdatePrice}>
                                                <Save size={20} />
                                            </button>
                                        </div>
                                    </div>
                                    <div style={{ background: '#F7F7F7', padding: '16px', borderRadius: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                        <div style={{ fontSize: '13px', fontWeight: 700, color: '#616161' }}>{t('profit_loss_delta')}</div>
                                        <div style={{ fontSize: '24px', fontWeight: 900, color: (f.actualPrice || 0) >= dashboard.msp ? 'var(--success)' : '#C62828' }}>
                                            {(f.actualPrice || 0) >= dashboard.msp ? '+' : ''}₹{(f.actualPrice || 0) - dashboard.msp}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>

                </div>
            </main>

            <BottomNavBar />
        </div>
    );
}
