import { NextRequest, NextResponse } from 'next/server';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { readFileSync, existsSync } from 'fs';
import { join } from 'path';

const MSP_VALUES: Record<string, number> = {
    paddy: 2183, cotton: 7121, maize: 2225, turmeric: 7000, red_chilli: 5500,
};

export async function POST(req: NextRequest) {
    try {
        const { farmerUid, listingId } = await req.json();
        if (!farmerUid || !listingId) return NextResponse.json({ error: 'Missing fields' }, { status: 400 });

        let listing;

        // 1. Try Firestore
        const listingSnap = await getDoc(doc(db, 'buyer_listings', listingId));
        if (listingSnap.exists()) {
            listing = listingSnap.data();
        } else {
            // 2. Try Dummy Data
            const fallbackPath = join(process.cwd(), 'public', 'fallback-data', 'buyer_listings.json');
            if (existsSync(fallbackPath)) {
                const listings = JSON.parse(readFileSync(fallbackPath, 'utf-8'));
                listing = (listings as any[]).find(l => l.listingId === listingId);
            }
        }

        if (!listing) return NextResponse.json({ error: 'Listing not found' }, { status: 404 });

        const msp = MSP_VALUES[listing.crop] || 2183;
        if (listing.pricePerQtl < msp) {
            return NextResponse.json({
                success: false,
                reason: 'below_msp',
                message: `Coordination System: Offer ₹${listing.pricePerQtl} is below MSP ₹${msp}. Acceptance restricted.`,
            });
        }

        // Create match in Firestore (even if listing was dummy, we match it to a real farmer)
        const matchId = `match_${farmerUid}_${listingId}_${Date.now()}`;
        await setDoc(doc(db, 'matches', matchId), {
            matchId,
            farmerUid,
            buyerUid: listing.buyerUid,
            listingId,
            crop: listing.crop,
            quantityQtl: listing.quantityQtl,
            pricePerQtl: listing.pricePerQtl,
            matchedAt: serverTimestamp(),
            system: 'Coordination System Match'
        });

        // If it was a real Firestore listing, update it
        if (listingSnap.exists()) {
            await setDoc(doc(db, 'buyer_listings', listingId), { ...listing, status: 'matched' });
        }

        return NextResponse.json({ success: true, matchId });
    } catch (error) {
        console.error('Accept error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
