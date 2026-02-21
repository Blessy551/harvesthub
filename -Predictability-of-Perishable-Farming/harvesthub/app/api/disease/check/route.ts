import { NextRequest, NextResponse } from 'next/server';

/**
 * P1: Crop disease detection — placeholder API
 * In production, would call Gemini vision or dedicated ML model with crop image.
 */
export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const { crop, symptom } = body;
        const cropStr = String(crop || 'unknown');
        const symptomStr = String(symptom || '');

        // Placeholder: return mock analysis
        const result = {
            crop: cropStr,
            detected: symptomStr ? 'likely' : 'unknown',
            confidence: symptomStr ? 0.7 : 0,
            suggestion_telugu: 'మరింత సమాచారం అందుబాటులో ఉంది.',
            suggestion_english: 'Upload a clear photo of the affected crop for better analysis. This is a placeholder — full disease detection coming soon.',
            possible_diseases: symptomStr ? ['Leaf blight (placeholder)', 'Need expert review'] : [],
        };
        return NextResponse.json(result);
    } catch (e) {
        console.error(e);
        return NextResponse.json({ error: 'Disease check failed' }, { status: 500 });
    }
}
