import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';

interface SellFactor {
    factor: string;
    status: string;
    impact: string;
}

interface SellRecommendation {
    decision: string;
    wait_days: number | null;
    factor_breakdown: SellFactor[];
    reasoning_telugu: string;
    reasoning_english: string;
}

const MOCK_SELL: SellRecommendation = {
    decision: 'Sell Now',
    wait_days: null,
    factor_breakdown: [
        { factor: 'Crop Viability', status: '10 days — OK', impact: 'positive' },
        { factor: 'Weather', status: 'Clear for 3 days', impact: 'positive' },
        { factor: 'Price vs MSP', status: 'Above MSP — GOOD', impact: 'positive' },
        { factor: 'Supply Pressure', status: 'Low', impact: 'positive' },
        { factor: 'Storage', status: '70% full — OK', impact: 'neutral' },
        { factor: 'Transport', status: 'High availability', impact: 'positive' },
        { factor: 'Buyer Demand', status: 'Matched offer available', impact: 'positive' },
    ],
    reasoning_telugu: 'వాతావరణం అనుకూలంగా ఉంది. ప్రస్తుత మార్కెట్ విశ్లేషణ ప్రకారం, ఇప్పుడే విక్రయించడం లాభదాయకం.',
    reasoning_english: 'Strategic analysis indicates clear weather and optimal buyer demand. Selling now avoids potential price drops from regional supply surges.',
};

const MOCK_SELL_EMERGENCY: SellRecommendation = {
    decision: 'Emergency: Sell Immediately',
    wait_days: null,
    factor_breakdown: [
        { factor: 'Crop Viability', status: '2 days — CRITICAL', impact: 'sell immediately' },
        { factor: 'Weather', status: 'Rain expected', impact: 'harvest now' },
        { factor: 'Price vs MSP', status: 'Any price — accept', impact: 'avoid total loss' },
        { factor: 'Supply Pressure', status: 'Emergency override', impact: 'sell immediately' },
        { factor: 'Storage', status: 'No time to store', impact: 'sell immediately' },
        { factor: 'Transport', status: 'Arrange urgently', impact: 'sell immediately' },
        { factor: 'Buyer Demand', status: 'Take any offer', impact: 'sell immediately' },
    ],
    reasoning_telugu: 'మీ పంట 2 రోజుల్లో పాడవుతుంది! వెంటనే అమ్మండి. ఆలస్యం చేస్తే పూర్తి నష్టం జరుగుతుంది.',
    reasoning_english: 'EMERGENCY: Your crop will spoil in 2 days. Sell immediately at any available price to avoid total loss.',
};

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const { viability_days } = body;
        const mockGemini = process.env.MOCK_GEMINI !== 'false';

        if (mockGemini) {
            if (viability_days < 3) return NextResponse.json(MOCK_SELL_EMERGENCY);
            return NextResponse.json(MOCK_SELL);
        }

        const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);
        const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

        const prompt = `You are a strategic sell/wait advisor for Telangana farmers.
Analyze these factors to provide a coordination-aware recommendation:
${JSON.stringify(body, null, 2)}

In your reasoning, explain:
1. "Market Saturation": How many other farmers are selling this week.
2. "Viability vs Price": Whether waiting is worth the risk of spoilage.
3. "Logistics": Impact of transport and storage capacity.

Return ONLY a JSON object.
Schema:
{
  "decision": "Sell Now" | "Wait X days" | "Emergency: Sell Immediately",
  "wait_days": number | null,
  "factor_breakdown": [
    { "factor": string, "status": string, "impact": "positive" | "warning" | "danger" }
  ],
  "reasoning_telugu": "string",
  "reasoning_english": "string"
}
If viability_days < 3, decision MUST be "Emergency: Sell Immediately".`;

        const result = await model.generateContent(prompt);
        const text = result.response.text().trim();
        const jsonMatch = text.match(/\{[\s\S]*\}/);
        if (!jsonMatch) throw new Error('Invalid response');
        return NextResponse.json(JSON.parse(jsonMatch[0]));

    } catch (error) {
        console.error('Sell API error:', error);
        return NextResponse.json(MOCK_SELL);
    }
}
