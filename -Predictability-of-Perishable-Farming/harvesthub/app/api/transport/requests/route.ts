import { NextRequest, NextResponse } from 'next/server';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { db } from '@/lib/firebase';

export async function GET(req: NextRequest) {
    try {
        const mandal = req.nextUrl.searchParams.get('mandal');
        let q = query(
            collection(db, 'transport_requests'),
            where('status', '==', 'pending')
        );
        if (mandal) {
            q = query(
                collection(db, 'transport_requests'),
                where('status', '==', 'pending'),
                where('mandal', '==', mandal)
            );
        }
        const snap = await getDocs(q);
        const list = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        return NextResponse.json(list);
    } catch (e) {
        console.error(e);
        return NextResponse.json([], { status: 200 });
    }
}
