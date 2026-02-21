import { NextResponse } from 'next/server';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '@/lib/firebase';

function getMillis(t: unknown): number {
    if (t && typeof t === 'object' && 'toMillis' in t) return (t as { toMillis: () => number }).toMillis();
    if (t && typeof t === 'object' && 'seconds' in t) return ((t as { seconds: number }).seconds || 0) * 1000;
    return 0;
}

export async function GET() {
    try {
        const snap = await getDocs(collection(db, 'community_posts'));
        const list = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        list.sort((a: { isPinned?: boolean; createdAt?: unknown }, b: { isPinned?: boolean; createdAt?: unknown }) => {
            if (a.isPinned && !b.isPinned) return -1;
            if (!a.isPinned && b.isPinned) return 1;
            return getMillis(b.createdAt) - getMillis(a.createdAt);
        });
        return NextResponse.json(list.slice(0, 100));
    } catch (e) {
        console.error(e);
        return NextResponse.json([], { status: 200 });
    }
}
