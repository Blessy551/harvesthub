import { NextRequest, NextResponse } from 'next/server';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const { authorUid, authorName, isFpoLeader, content, isPinned } = body;
        if (!authorUid || content == null || content === '') {
            return NextResponse.json(
                { success: false, message: 'Missing authorUid or content' },
                { status: 400 }
            );
        }
        const postId = `post_${Date.now()}_${authorUid.slice(0, 8)}`;
        await setDoc(doc(db, 'community_posts', postId), {
            postId,
            authorUid,
            authorName: authorName || 'Farmer',
            isFpoLeader: !!isFpoLeader,
            content: String(content).trim(),
            isPinned: !!isPinned,
            createdAt: serverTimestamp(),
        });
        return NextResponse.json({ success: true, postId });
    } catch (e) {
        console.error(e);
        return NextResponse.json({ success: false, message: 'Failed to post' }, { status: 500 });
    }
}
