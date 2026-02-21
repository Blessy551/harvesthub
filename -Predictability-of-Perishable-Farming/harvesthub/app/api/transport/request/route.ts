import { NextRequest, NextResponse } from 'next/server';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const { farmerUid, farmerName, mandal, district, crop, quantityQtl } = body;
        if (!farmerUid || !mandal || !district || !crop) {
            return NextResponse.json(
                { success: false, message: 'Missing farmerUid, mandal, district, or crop' },
                { status: 400 }
            );
        }
        const requestId = `tr_${Date.now()}_${farmerUid.slice(0, 8)}`;
        await setDoc(doc(db, 'transport_requests', requestId), {
            requestId,
            farmerUid,
            farmerName: farmerName || 'Farmer',
            mandal,
            district,
            crop,
            quantityQtl: Number(quantityQtl) || 0,
            status: 'pending',
            requestedAt: serverTimestamp(),
        });
        return NextResponse.json({ success: true, requestId });
    } catch (e) {
        console.error(e);
        return NextResponse.json({ success: false, message: 'Failed to register transport request' }, { status: 500 });
    }
}
