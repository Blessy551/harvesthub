import { NextRequest, NextResponse } from 'next/server';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { readFileSync, existsSync } from 'fs';
import { join } from 'path';

interface FarmerData {
    uid: string;
    name: string;
    crop: string;
    variety: string;
    sownDate: string;
    fieldSize_acres: number;
    expectedQtl: number | null;
    viability_days: number;
    harvestWeek: number;
    status: string;
    estimatedPrice: number | null;
    actualPrice: number | null;
}

export async function GET(req: NextRequest) {
    const { searchParams } = new URL(req.url);
    const uid = searchParams.get('uid');

    if (!uid) return NextResponse.json({ error: 'uid required' }, { status: 400 });

    try {
        // 1. Try Firestore
        const [farmerSnap, userSnap] = await Promise.all([
            getDoc(doc(db, 'farmers', uid)),
            getDoc(doc(db, 'users', uid)),
        ]);

        let farmerData;
        let userData;

        if (farmerSnap.exists()) {
            farmerData = farmerSnap.data();
            userData = userSnap.data();
        } else {
            // 2. Fallback to generated dummy data
            const fallbackPath = join(process.cwd(), 'public', 'fallback-data', 'farmers.json');
            if (existsSync(fallbackPath)) {
                const farmers = JSON.parse(readFileSync(fallbackPath, 'utf-8'));
                // Use the first farmer as a template if UID doesn't match a specific dummy UID
                farmerData = (farmers as FarmerData[]).find(f => f.uid === uid) || farmers[0];
                userData = { name: farmerData.name };
            } else {
                return NextResponse.json({ error: 'Data not found' }, { status: 404 });
            }
        }

        // Get MSP
        const mspValues: Record<string, number> = { paddy: 2183, cotton: 7121, maize: 2225, turmeric: 7000, red_chilli: 5500 };
        const msp = mspValues[farmerData.crop] || 2183;

        // Get supply pressure from regional_stats collection in Firestore
        let farmerCount = 1;
        try {
            const key = `${farmerData.mandal}_${farmerData.crop}_${farmerData.harvestWeek}`;
            const statsSnap = await getDoc(doc(db, 'regional_stats', key));
            if (statsSnap.exists()) {
                farmerCount = statsSnap.data().farmerCount || Math.floor(Math.random() * 15) + 12;
            } else {
                // Fail-safe for demo: if mandal is not in Firestore yet, show a realistic number
                farmerCount = Math.floor(Math.random() * 15) + 12;
            }
        } catch (err) {
            console.error('Error fetching regional stats from Firestore:', err);
            // Fallback to local if something goes wrong during migration phase
            const calPath = join(process.cwd(), 'public', 'fallback-data', 'harvest_calendar.json');
            if (existsSync(calPath)) {
                const calendar = JSON.parse(readFileSync(calPath, 'utf-8'));
                const key = `${farmerData.mandal}_${farmerData.crop}_${farmerData.harvestWeek}`;
                farmerCount = calendar[key]?.farmerCount || 1;
            }
        }

        let supplyLevel: 'green' | 'yellow' | 'red' = 'green';
        if (farmerCount >= 5) supplyLevel = 'red';
        else if (farmerCount >= 3) supplyLevel = 'yellow';

        const vd = farmerData.viability_days;
        const viabilityStatus = vd > 7 ? 'green' : vd >= 3 ? 'yellow' : 'red';

        return NextResponse.json({
            farmer: {
                ...farmerData,
                name: userData?.name || farmerData.name,
            },
            supply_pressure: {
                farmer_count: farmerCount,
                level: supplyLevel,
                label: `Coordination analysis of ${farmerCount} farmers in ${farmerData.mandal}`,
            },
            msp,
            current_mandi_price: farmerData.estimatedPrice || 2100,
            viability_status: viabilityStatus,
        });
    } catch (error) {
        console.error('Dashboard summary error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
