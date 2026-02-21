import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';

interface HarvestRecommendation {
    recommended_window: string | null;
    emergency_sell: boolean;
    reasoning_telugu: string;
    reasoning_english: string;
    price_estimate: string | null;
}

const MOCK_HARVEST_EMERGENCY: HarvestRecommendation = {
    recommended_window: null,
    emergency_sell: true,
    reasoning_telugu: 'మీ పంట వెంటనే కోయాలి! ఆలస్యం చేస్తే పూర్తి నష్టం జరుగుతుంది. ఇప్పుడే కోత చేయండి.',
    reasoning_english: 'Your crop must be harvested now. Waiting risks complete loss.',
    price_estimate: null,
};

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const { viability_days, sownDate, crop } = body;
        const mockGemini = process.env.MOCK_GEMINI !== 'false';

        if (mockGemini) {
            if (viability_days < 3) return NextResponse.json(MOCK_HARVEST_EMERGENCY);

            // Dynamic date calculation
            const baseDate = sownDate ? new Date(sownDate) : new Date();
            const harvestDate = new Date(baseDate);
            harvestDate.setDate(harvestDate.getDate() + 110); // Typical growth cycle

            // Adjust based on today if the sown date was very far in the past
            if (harvestDate < new Date()) {
                harvestDate.setTime(new Date().getTime() + (7 * 24 * 60 * 60 * 1000));
            }

            const month = harvestDate.toLocaleString('default', { month: 'short' });
            const dayStart = harvestDate.getDate();
            const dayEnd = dayStart + 7;
            const weekNum = Math.ceil(dayStart / 7);
            const windowString = `Week ${weekNum} (${month} ${dayStart}-${dayEnd})`;

            // Analytical reasoning based on body input
            const farmerCount = body.farmer_count || 1;
            const saturation = farmerCount > 20 ? 'High' : farmerCount > 10 ? 'Moderate' : 'Low';

            const reasoningEn = `Regional analysis shows ${saturation} market saturation in your mandal with ${farmerCount} farmers targeting this window. ${saturation === 'High' ? 'Prices may fluctuate; overlapping harvests detected.' : 'Stable market conditions with clear weather for the next 7 days.'}`;
            const reasoningTe = `${body.mandal || 'మీ ప్రాంతం'}లో ${farmerCount} మంది రైతులు ఈ వారంలో కోత చేస్తున్నారు. ${saturation === 'High' ? 'మార్కెట్ రద్దీ ఎక్కువగా ఉండవచ్చు.' : 'ప్రస్తుతానికి వాతావరణం అనుకూలంగా ఉంది.'}`;

            return NextResponse.json({
                recommended_window: windowString,
                emergency_sell: false,
                reasoning_telugu: reasoningTe,
                reasoning_english: reasoningEn,
                price_estimate: `₹${Math.floor(2100 + Math.random() * 200)}–${Math.floor(2400 + Math.random() * 200)}/quintal`
            });
        }

        const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);
        const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

        const prompt = `You are an agricultural advisor for Telangana farmers.
Analyze the following regional coordination and farm data to recommend an optimal harvest window:
${JSON.stringify(body, null, 2)}

In your reasoning, specifically mention:
1. "Weather Outlook": Use the provided regional weather data.
2. "Supply Coordination": Mention how many other farmers in the same mandal are harvesting.
3. "Price Stability": Estimate impact vs MSP.

Return ONLY a JSON object. No markdown.
Schema:
{
  "recommended_window": "Week X (Date Range)",
  "emergency_sell": boolean,
  "reasoning_telugu": "string",
  "reasoning_english": "string",
  "price_estimate": "₹X - ₹Y / quintal"
}

If viability_days < 3, set emergency_sell: true and recommended_window: null.`;

        const result = await model.generateContent(prompt);
        const text = result.response.text().trim();
        const jsonMatch = text.match(/\{[\s\S]*\}/);
        if (!jsonMatch) throw new Error('Invalid response from Gemini');
        return NextResponse.json(JSON.parse(jsonMatch[0]));

    } catch (error) {
        console.error('Harvest API error:', error);
        return NextResponse.json({
            recommended_window: 'This week',
            emergency_sell: false,
            reasoning_telugu: 'సమాచారం అందుబాటులో లేదు. మంచి వాతావరణంలో కోత చేయండి.',
            reasoning_english: 'Recommendation temporarily unavailable. Harvest when weather is clear.',
            price_estimate: null,
        });
    }
}
