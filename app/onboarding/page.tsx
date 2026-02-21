'use client';

import { Suspense, useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { doc, setDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuth } from '@/contexts/AuthContext';
import { useT } from '@/contexts/LangContext';
import VoiceInputButton from '@/components/VoiceInputButton';
import { User, MapPin, Sprout, Ruler, Globe, Save, Calendar, ShieldCheck } from 'lucide-react';

const TELANGANA_DATA: Record<string, string[]> = {
    'Warangal': ['Warangal Urban', 'Warangal Rural', 'Hanamkonda', 'Kazipet', 'Geesugonda'],
    'Karimnagar': ['Karimnagar', 'Choppadandi', 'Gangadhara', 'Manakondur', 'Veenavanka'],
    'Nizamabad': ['Nizamabad North', 'Nizamabad South', 'Armoor', 'Bodhan', 'Dichpally'],
    'Nalgonda': ['Nalgonda', 'Miryalaguda', 'Devarakonda', 'Suryapet', 'Kodad'],
    'Khammam': ['Khammam', 'Wyra', 'Sathupalli', 'Madhira', 'Kallur']
};

const CROPS = [
    { id: 'paddy', name: 'Paddy' },
    { id: 'cotton', name: 'Cotton' },
    { id: 'maize', name: 'Maize' },
    { id: 'turmeric', name: 'Turmeric' },
    { id: 'red_chilli', name: 'Red Chilli' }
];

function OnboardingContent() {
    const { user, loading: authLoading } = useAuth();
    const { t, lang } = useT();
    const router = useRouter();
    const searchParams = useSearchParams();
    const role = (searchParams.get('role') || 'farmer') as 'farmer' | 'buyer';

    const [name, setName] = useState('');
    const [district, setDistrict] = useState('Warangal');
    const [mandal, setMandal] = useState('');
    const [selectedCrops, setSelectedCrops] = useState<string[]>(['paddy']);
    const [variety, setVariety] = useState('');
    const [sownDate, setSownDate] = useState('');
    const [fieldSize, setFieldSize] = useState('');
    const [soilType, setSoilType] = useState('black_cotton');
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (!authLoading && !user) router.push('/');
    }, [user, authLoading, router]);

    // Set first mandal when district changes
    useEffect(() => {
        setMandal(TELANGANA_DATA[district][0]);
    }, [district]);

    const toggleCrop = (id: string) => {
        setSelectedCrops([id]);
    };

    const handleComplete = async () => {
        if (!user) return;
        if (!name || (role === 'farmer' && (!mandal || selectedCrops.length === 0 || !sownDate || !fieldSize))) {
            alert('Please fill all required fields.');
            return;
        }

        setLoading(true);
        try {
            await setDoc(doc(db, 'users', user.uid), {
                uid: user.uid,
                phone: user.phoneNumber,
                name,
                role,
                district,
                mandal,
                language: lang,
                onboarded: true,
                createdAt: new Date().toISOString(),
            });

            if (role === 'farmer') {
                const crop = selectedCrops[0]; // Primary crop for the main dashboard view
                const viability_map: Record<string, number> = { paddy: 14, cotton: 21, maize: 10, turmeric: 30, red_chilli: 7 };

                await setDoc(doc(db, 'farmers', user.uid), {
                    uid: user.uid,
                    name,
                    district,
                    mandal,
                    crop,
                    crops: selectedCrops,
                    variety,
                    sownDate,
                    fieldSize_acres: Number(fieldSize),
                    soilType,
                    status: 'growing',
                    harvestWeek: 1,
                    viability_days: viability_map[crop] || 14,
                    lastUpdated: new Date().toISOString(),
                    quantityConfirmed: false,
                    expectedQtl: Math.round(Number(fieldSize) * 18),
                    estimatedPrice: null,
                    actualPrice: null
                });
            }

            router.push(role === 'buyer' ? '/buyer/dashboard' : '/dashboard');
        } catch (err) {
            console.error(err);
            alert('Failed to save profile. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    if (authLoading) return <div className="spinner" />;

    return (
        <div style={{ minHeight: '100vh', background: 'var(--background)', display: 'flex', flexDirection: 'column' }}>
            <header style={{ height: '64px', background: 'white', borderBottom: '1px solid var(--divider)', display: 'flex', alignItems: 'center' }}>
                <div className="container" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <ShieldCheck size={24} color="var(--primary)" />
                    <span style={{ fontWeight: 800, fontSize: '20px', color: 'var(--primary)' }}>Official Registration</span>
                </div>
            </header>

            <main className="container" style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '60px 24px' }}>
                <div className="farmer-card" style={{ width: '100%', maxWidth: '800px', padding: '40px' }}>
                    <div className="grid md-grid-cols-2" style={{ gap: '40px' }}>

                        {/* Summary side */}
                        <div style={{ paddingRight: '20px', borderRight: '1px solid var(--divider)' }}>
                            <h1 style={{ fontSize: '32px', fontWeight: 900, marginBottom: '16px' }}>Ready to Scale?</h1>
                            <p style={{ color: 'var(--text-secondary)', lineHeight: '1.6', marginBottom: '32px' }}>
                                You are joining the **Fairness Match Engine**. Your data allows us to coordinate harvests across Telangana to prevent oversupply and maximize your revenue.
                            </p>
                            <div style={{ background: 'var(--primary-light)', padding: '20px', borderRadius: '8px' }}>
                                <div style={{ fontSize: '13px', fontWeight: 800, color: 'var(--primary)', marginBottom: '8px' }}>SYSTEM REQUIREMENT</div>
                                <div style={{ fontSize: '14px', color: 'var(--primary-dark)' }}>Please use official government IDs for the name field to ensure verified transactions.</div>
                            </div>
                        </div>

                        {/* Form side */}
                        <div>
                            <div style={{ marginBottom: '24px' }}>
                                <label style={{ display: 'block', marginBottom: '8px' }}>{t('name').toUpperCase()}</label>
                                <div style={{ display: 'flex', gap: '8px' }}>
                                    <input className="input-field" value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Ramesh Kumar" />
                                    <VoiceInputButton onResult={setName} lang={lang} />
                                </div>
                            </div>

                            <div className="grid grid-cols-2" style={{ gap: '16px', marginBottom: '24px' }}>
                                <div>
                                    <label style={{ display: 'block', marginBottom: '8px' }}>{t('district').toUpperCase()}</label>
                                    <select className="input-field" value={district} onChange={e => setDistrict(e.target.value)}>
                                        {Object.keys(TELANGANA_DATA).map(d => <option key={d} value={d}>{d}</option>)}
                                    </select>
                                </div>
                                <div>
                                    <label style={{ display: 'block', marginBottom: '8px' }}>{t('mandal').toUpperCase()}</label>
                                    <select className="input-field" value={mandal} onChange={e => setMandal(e.target.value)}>
                                        {TELANGANA_DATA[district].map(m => <option key={m} value={m}>{m}</option>)}
                                    </select>
                                </div>
                            </div>

                            {role === 'farmer' && (
                                <>
                                    <div style={{ marginBottom: '24px' }}>
                                        <label style={{ display: 'block', marginBottom: '12px' }}>{t('crop_type').toUpperCase()} (SELECT YOUR PRIMARY CROP)</label>
                                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                                            {CROPS.map(c => (
                                                <button
                                                    key={c.id}
                                                    onClick={() => toggleCrop(c.id)}
                                                    style={{
                                                        padding: '8px 16px', borderRadius: '20px', border: '1px solid',
                                                        borderColor: selectedCrops.includes(c.id) ? 'var(--primary)' : 'var(--border)',
                                                        background: selectedCrops.includes(c.id) ? 'var(--primary-light)' : 'white',
                                                        color: selectedCrops.includes(c.id) ? 'var(--primary)' : 'var(--text-secondary)',
                                                        fontSize: '14px', fontWeight: 700, cursor: 'pointer', height: '44px'
                                                    }}
                                                >
                                                    {c.name}
                                                </button>
                                            ))}
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-2" style={{ gap: '16px', marginBottom: '24px' }}>
                                        <div>
                                            <label style={{ display: 'block', marginBottom: '8px' }}>{t('soil_type').toUpperCase()}</label>
                                            <select className="input-field" value={soilType} onChange={e => setSoilType(e.target.value)}>
                                                <option value="black_cotton">Black Cotton</option>
                                                <option value="red_loam">Red Loam</option>
                                            </select>
                                        </div>
                                        <div>
                                            <label style={{ display: 'block', marginBottom: '8px' }}>{t('variety').toUpperCase()}</label>
                                            <div style={{ display: 'flex', gap: '8px' }}>
                                                <input className="input-field" value={variety} onChange={e => setVariety(e.target.value)} placeholder="e.g. Sona Masuri" />
                                                <VoiceInputButton onResult={setVariety} lang={lang} />
                                            </div>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-2" style={{ gap: '16px', marginBottom: '24px' }}>
                                        <div>
                                            <label style={{ display: 'block', marginBottom: '8px' }}>{t('field_size').toUpperCase()}</label>
                                            <div style={{ display: 'flex', gap: '8px' }}>
                                                <input className="input-field" type="number" value={fieldSize} onChange={e => setFieldSize(e.target.value)} placeholder="1.5" />
                                                <VoiceInputButton onResult={setFieldSize} lang={lang} />
                                            </div>
                                        </div>
                                        <div>
                                            <label style={{ display: 'block', marginBottom: '8px' }}>{t('sown_date').toUpperCase()}</label>
                                            <input className="input-field" type="date" value={sownDate} onChange={e => setSownDate(e.target.value)} />
                                        </div>
                                    </div>
                                </>
                            )}

                            <button className="btn-primary" onClick={handleComplete} disabled={loading} style={{ height: '52px' }}>
                                {loading ? 'Saving Profile...' : 'Complete Onboarding'}
                            </button>
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
}

export default function OnboardingPage() {
    return (
        <Suspense fallback={<div className="spinner" />}>
            <OnboardingContent />
        </Suspense>
    );
}
