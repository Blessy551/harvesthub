'use client';

import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    Title,
    Tooltip,
    Legend,
    Filler
} from 'chart.js';
import { Line } from 'react-chartjs-2';

ChartJS.register(
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    Title,
    Tooltip,
    Legend,
    Filler
);

export default function WeatherChart() {
    const options = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: { display: false },
            tooltip: {
                backgroundColor: '#0A0A0A',
                titleFont: { size: 12, weight: 800 },
                bodyFont: { size: 12, weight: 600 },
                padding: 12,
                cornerRadius: 12,
                displayColors: false,
            }
        },
        scales: {
            x: {
                grid: { display: false },
                ticks: { font: { size: 10, weight: 700 }, color: '#616161' }
            },
            y: {
                display: false,
                suggestedMin: 20,
                suggestedMax: 40
            }
        }
    };

    const data = {
        labels: ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'],
        datasets: [
            {
                fill: true,
                label: 'Temp (°C)',
                data: [32, 31, 29, 28, 26, 30, 31],
                borderColor: '#C8FF00',
                backgroundColor: 'rgba(200, 255, 0, 0.1)',
                tension: 0.4,
                pointRadius: 0,
                borderWidth: 3,
            },
        ],
    };

    return (
        <div style={{ height: '120px', width: '100%', marginTop: '16px' }}>
            <Line options={options as any} data={data} />
        </div>
    );
}
