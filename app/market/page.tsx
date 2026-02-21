'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { useT } from '@/contexts/LangContext';
import BottomNavBar from '@/components/BottomNavBar';
import {
    ChevronRight,
    Save
} from 'lucide-react';
import {
    Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement,
    Title, Tooltip, Legend, Filler,
} from 'chart.js';
import { Line } from 'react-chartjs-2';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, Filler);

const CROPS = [
    { id: 'paddy', name: 'Paddy / వరి', msp: 2183 },
    { id: 'cotton', name: 'Cotton / పత్తి', msp: 7121 },
    { id: 'maize', name: 'Maize / మొక్కజొన్న', msp: 2225 },
    { id: 'turmeric', name: 'Turmeric / పసుపు', msp: 7000 },
    { id: 'red_chilli', name: 'Red Chilli / మిర్చి', msp: 5500 },
];

export default function MarketPage() {
    const { user, loading: authLoading } = useAuth();
    const router = useRouter();
    const { t } = useT();
    const [selectedCrop, setSelectedCrop] = useState(CROPS[0]);
    const [marketData, setMarketData] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [days, setDays] = useState(30);

    useEffect(() => {
        if (!authLoading && !user) router.push('/');
    }, [user, authLoading, router]);

    const fetchMarket = useCallback(async () => {
        setLoading(true);
        try {
            const res = await fetch(`/api/market/prices?crop=${selectedCrop.id}&days=${days}`);
            const data = await res.json();
            setMarketData(data);
        } catch { }
        setLoading(false);
    }, [selectedCrop, days]);

    useEffect(() => {
        fetchMarket();
    }, [fetchMarket]);

    const chartData = {
        labels: marketData?.prices.map((p: any) => p.date) || [],
        datasets: [
            {
                label: 'Market Price (₹)',
                data: marketData?.prices.map((p: any) => p.price) || [],
                borderColor: '#1A5276',
                backgroundColor: 'rgba(26, 82, 118, 0.1)',
                fill: true,
                tension: 0.3,
                pointRadius: 0,
            },
            {
                label: 'Government MSP (₹)',
                data: Array(marketData?.prices.length || 0).fill(selectedCrop.msp),
                borderColor: '#922B21',
                borderDash: [5, 5],
                borderWidth: 2,
                pointRadius: 0,
                fill: false,
            },
            {
                label: 'System Range',
                data: marketData?.prices.map((p: any) => p.price) || [],
                borderColor: 'transparent',
                backgroundColor: (context: any) => {
                    const chart = context.chart;
                    const { ctx, chartArea } = chart;
                    if (!chartArea) return null;
                    const mspY = chart.scales.y.getPixelForValue(selectedCrop.msp);
                    const gradient = ctx.createLinearGradient(0, chartArea.top, 0, chartArea.bottom);
                    gradient.addColorStop(0, 'rgba(200, 255, 0, 0.1)'); // Lime above
                    gradient.addColorStop(mspY / chartArea.bottom, 'rgba(200, 255, 0, 0.1)');
                    gradient.addColorStop(mspY / chartArea.bottom, 'rgba(255, 0, 0, 0.05)'); // Light red below
                    gradient.addColorStop(1, 'rgba(255, 0, 0, 0.05)');
                    return gradient;
                },
                fill: 'origin',
                pointRadius: 0,
            }
        ],
    };

    const options = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: { position: 'top' as const, align: 'end' as const, labels: { boxWidth: 10, font: { weight: 'bold' as const } } },
            tooltip: { mode: 'index' as const, intersect: false }
        },
        scales: {
            x: { grid: { display: false }, ticks: { color: 'var(--text-disabled)', font: { size: 10, weight: 'bold' as const } } },
            y: { grid: { color: 'var(--divider)' }, ticks: { color: 'var(--text-disabled)', font: { size: 10, weight: 'bold' as const } } },
        },
    };

    if (authLoading) return <div className="spinner" />;

    return (
        <div style={{ minHeight: '100vh', background: 'var(--background)' }}>
            <header style={{ height: '64px', background: 'white', borderBottom: '1px solid #E8E8E8', display: 'flex', alignItems: 'center', position: 'sticky', top: 0, zIndex: 100 }}>
                <div className="container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div style={{ fontSize: '20px', fontWeight: 900, color: '#0A0A0A', letterSpacing: '-0.02em' }}>
                        {t('market_trends').toUpperCase()}
                    </div>
                </div>
            </header>

            <main className="container" style={{ paddingTop: '32px', paddingBottom: '100px' }}>

                <div className="grid md-grid-cols-3">

                    {/* Left: Crop Selector */}
                    <div className="grid grid-cols-1" style={{ height: 'fit-content' }}>
                        <div className="farmer-card">
                            <div className="card-title">{t('select_commodity')}</div>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                {CROPS.map(c => (
                                    <button
                                        key={c.id}
                                        onClick={() => setSelectedCrop(c)}
                                        style={{
                                            padding: '16px', borderRadius: '6px', border: '1px solid',
                                            borderColor: selectedCrop.id === c.id ? 'var(--primary)' : 'var(--divider)',
                                            background: selectedCrop.id === c.id ? 'var(--primary-light)' : 'white',
                                            color: selectedCrop.id === c.id ? 'var(--primary)' : 'var(--text-primary)',
                                            fontWeight: 800, textAlign: 'left', cursor: 'pointer', display: 'flex', justifyContent: 'space-between'
                                        }}
                                    >
                                        {c.name}
                                        {selectedCrop.id === c.id && <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--primary)', alignSelf: 'center' }} />}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Supply Heatmap Component */}
                        <div className="farmer-card" style={{ marginTop: '24px' }}>
                            <div className="card-title">{t('supply_heatmap')}</div>
                            <div style={{ border: '1px solid var(--divider)', borderRadius: '8px', overflow: 'hidden' }}>
                                {(marketData?.heatmap || [
                                    { dist: 'Warangal', val: 85, level: 'High' },
                                    { dist: 'Karimnagar', val: 45, level: 'Medium' },
                                    { dist: 'Nizamabad', val: 20, level: 'Low' },
                                    { dist: 'Nalgonda', val: 15, level: 'Low' },
                                    { dist: 'Khammam', val: 60, level: 'Medium' }
                                ]).map((h: any) => (
                                    <div key={h.dist} style={{ display: 'flex', alignItems: 'center', padding: '12px', borderBottom: '1px solid var(--divider)', background: h.val > 70 ? 'var(--danger-light)' : h.val > 40 ? 'var(--warning-light)' : 'var(--success-light)' }}>
                                        <div style={{ flex: 1, fontWeight: 700, fontSize: '14px' }}>{h.dist}</div>
                                        <div style={{ fontSize: '12px', fontWeight: 800, color: h.val > 70 ? 'var(--danger)' : h.val > 40 ? 'var(--warning-dark)' : 'var(--success-dark)' }}>
                                            {h.val}% {t('full')}
                                        </div>
                                    </div>
                                ))}
                            </div>
                            <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '12px', textAlign: 'center' }}>
                                {t('heatmap_coordination_msg')}
                            </div>
                        </div>
                    </div>

                    {/* Middle & Right: Chart & Stats */}
                    <div style={{ gridColumn: 'span 2' }} className="grid grid-cols-1">

                        {/* Summary Bar */}
                        <div className="farmer-card" style={{ padding: '24px' }}>
                            <div className="grid grid-cols-3" style={{ textAlign: 'center' }}>
                                <div>
                                    <div style={{ fontSize: '11px', fontWeight: 800, color: 'var(--text-secondary)' }}>LAST PRICE</div>
                                    <div style={{ fontSize: '24px', fontWeight: 900 }}>₹{marketData?.current_price || '—'}</div>
                                    <div style={{ fontSize: '12px', color: 'var(--success)', fontWeight: 700 }}>+₹12 (0.4%)</div>
                                </div>
                                <div style={{ borderLeft: '1px solid var(--divider)', borderRight: '1px solid var(--divider)' }}>
                                    <div style={{ fontSize: '11px', fontWeight: 800, color: 'var(--text-secondary)' }}>GOVT MSP</div>
                                    <div style={{ fontSize: '24px', fontWeight: 900, color: 'var(--danger)' }}>₹{selectedCrop.msp}</div>
                                    <div style={{ fontSize: '12px', color: 'var(--text-disabled)', fontWeight: 700 }}>2024-25 SEASON</div>
                                </div>
                                <div>
                                    <div style={{ fontSize: '11px', fontWeight: 800, color: 'var(--text-secondary)' }}>VOLUME</div>
                                    <div style={{ fontSize: '24px', fontWeight: 900 }}>12.4K <span style={{ fontSize: '14px' }}>Qt</span></div>
                                    <div style={{ fontSize: '12px', color: 'var(--text-disabled)', fontWeight: 700 }}>WARANGAL APMC</div>
                                </div>
                            </div>
                        </div>

                        {/* Chart */}
                        <div className="farmer-card">
                            <div className="card-title" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <div>{selectedCrop.name} {t('price_trend')} ({days} {t('days')})</div>
                                <div style={{ display: 'flex', background: 'var(--background)', padding: '4px', borderRadius: '8px', gap: '4px' }}>
                                    {[7, 30].map(d => (
                                        <button
                                            key={d}
                                            onClick={() => setDays(d)}
                                            style={{
                                                padding: '6px 12px', borderRadius: '6px', border: 'none',
                                                background: days === d ? 'var(--primary)' : 'transparent',
                                                color: days === d ? 'white' : 'var(--text-secondary)',
                                                fontSize: '12px', fontWeight: 800, cursor: 'pointer'
                                            }}
                                        >
                                            {d}{t('d')}
                                        </button>
                                    ))}
                                </div>
                            </div>
                            <div style={{ height: '400px', width: '100%', padding: '10px 0' }}>
                                {loading ? <div className="spinner" style={{ margin: '150px auto' }} /> : <Line data={chartData} options={options} />}
                            </div>
                            <div style={{ display: 'flex', gap: '24px', marginTop: '16px', padding: '16px', background: 'var(--background)', borderRadius: '6px' }}>
                                <div style={{ fontSize: '13px' }}>
                                    <span style={{ fontWeight: 800, color: 'var(--primary)', textTransform: 'uppercase', fontSize: '11px', marginRight: '8px' }}>MANDI</span>
                                    <strong>Warangal</strong>
                                </div>
                                <div style={{ fontSize: '13px' }}>
                                    <span style={{ fontWeight: 800, color: 'var(--primary)', textTransform: 'uppercase', fontSize: '11px', marginRight: '8px' }}>UPDATED</span>
                                    <strong>{new Date().toLocaleDateString()}</strong>
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', marginLeft: 'auto' }}>
                                    <div style={{ width: '12px', height: '12px', background: '#922B21', borderRadius: '2px' }} />
                                    <span>MSP Level</span>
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
