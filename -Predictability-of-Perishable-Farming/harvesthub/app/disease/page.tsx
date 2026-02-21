'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import BottomNavBar from '@/components/BottomNavBar';

const CROP_NAMES: Record<string, string> = {
    paddy: 'Paddy', cotton: 'Cotton', maize: 'Maize', turmeric: 'Turmeric', red_chilli: 'Red Chilli',
};

export default function DiseasePage() {
    const { user, loading: authLoading } = useAuth();
    const router = useRouter();
    const [crop, setCrop] = useState('paddy');
    const [symptom, setSymptom] = useState('');
    const [result, setResult] = useState<Record<string, unknown> | null>(null);
    const [loading, setLoading] = useState(false);

    if (!authLoading && !user) {
        router.push('/auth');
        return null;
    }

    const handleCheck = async () => {
        setLoading(true);
        setResult(null);
        try {
            const res = await fetch('/api/disease/check', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ crop, symptom: symptom.trim() }),
            });
            const data = await res.json();
            setResult(data);
        } catch {
            setResult({ error: 'Check failed' });
        } finally {
            setLoading(false);
        }
    };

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
                <p style={{ fontWeight: 700, fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.1em', color: '#2E7D32', marginBottom: '4px' }}>CROP DISEASE DETECTION</p>
                <h1 style={{ fontWeight: 900, fontSize: '28px', color: '#0A0A0A', letterSpacing: '-0.03em', marginBottom: '24px' }}>Check Disease</h1>

                <div style={{ background: 'white', borderRadius: '16px', padding: '20px', marginBottom: '20px', border: '1px solid #E8E8E8' }}>
                    <label style={{ fontWeight: 700, fontSize: '11px', color: '#616161', display: 'block', marginBottom: '8px' }}>CROP</label>
                    <select value={crop} onChange={e => setCrop(e.target.value)} style={{ width: '100%', padding: '12px 16px', borderRadius: '12px', border: '1px solid #E8E8E8', fontSize: '15px' }}>
                        {Object.entries(CROP_NAMES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                    </select>

                    <label style={{ fontWeight: 700, fontSize: '11px', color: '#616161', display: 'block', marginTop: '16px', marginBottom: '8px' }}>SYMPTOMS (optional)</label>
                    <textarea
                        value={symptom}
                        onChange={e => setSymptom(e.target.value)}
                        placeholder="e.g. Yellow spots on leaves, wilting..."
                        rows={3}
                        style={{ width: '100%', padding: '12px 16px', borderRadius: '12px', border: '1px solid #E8E8E8', fontSize: '15px', boxSizing: 'border-box' }}
                    />

                    <button
                        onClick={handleCheck}
                        disabled={loading}
                        style={{
                            width: '100%', marginTop: '16px', padding: '14px', background: loading ? '#BDBDBD' : '#2E7D32',
                            color: 'white', fontWeight: 700, fontSize: '15px', border: 'none', borderRadius: '9999px',
                            cursor: loading ? 'not-allowed' : 'pointer',
                        }}
                    >
                        {loading ? 'Analyzing...' : 'Check Disease'}
                    </button>
                </div>

                {result && (
                    <div style={{ background: 'white', borderRadius: '16px', padding: '20px', border: '1px solid #E8E8E8' }}>
                        <p style={{ fontWeight: 700, fontSize: '12px', color: '#2E7D32', marginBottom: '12px' }}>RESULT</p>
                        <p style={{ fontSize: '14px', color: '#1B1B1B', lineHeight: 1.6 }}>
                            {result.suggestion_english as string}
                        </p>
                        {Array.isArray(result.possible_diseases) && result.possible_diseases.length > 0 && (
                            <div style={{ marginTop: '12px' }}>
                                <p style={{ fontWeight: 700, fontSize: '12px', color: '#616161', marginBottom: '4px' }}>Possible issues</p>
                                <ul style={{ margin: 0, paddingLeft: '20px', color: '#616161', fontSize: '14px' }}>
                                    {(result.possible_diseases as string[]).map((d, i) => <li key={i}>{d}</li>)}
                                </ul>
                            </div>
                        )}
                    </div>
                )}

                <a href="/dashboard" style={{ textDecoration: 'none', display: 'block', marginTop: '20px' }}>
                    <button style={{
                        width: '100%', padding: '14px', background: 'white', border: '1px solid #E8E8E8',
                        borderRadius: '9999px', fontWeight: 700, fontSize: '15px', color: '#1B1B1B', cursor: 'pointer',
                    }}>
                        ← Back to Dashboard
                    </button>
                </a>
            </div>
            <BottomNavBar />
        </div>
    );
}
