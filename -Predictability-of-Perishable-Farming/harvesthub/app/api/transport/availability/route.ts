import { NextResponse } from 'next/server';
import { collection, getDocs, query, orderBy } from 'firebase/firestore';
import { db } from '@/lib/firebase';

export async function GET() {
    try {
        const q = query(collection(db, 'transport_availability'), orderBy('mandal'));
        const snap = await getDocs(q);
        const list = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        return NextResponse.json(list);
    } catch (e) {
        console.error(e);
        return NextResponse.json([], { status: 200 });
    }
}
