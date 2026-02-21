const fs = require('fs');
const path = require('path');

const MANDALS = ['Warangal', 'Hanamkonda', 'Kazipet', 'Parkal', 'Mulugu', 'Jangaon', 'Mahabubabad'];
const CROPS = [
    { value: 'paddy', label: 'Paddy', basePrice: 2183, variety: ['Sona Masuri', 'BPT 5204', 'MTU 1010'] },
    { value: 'cotton', label: 'Cotton', basePrice: 7121, variety: ['Long Staple', 'Medium Staple'] },
    { value: 'maize', label: 'Maize', basePrice: 2225, variety: ['Hybrid', 'Local'] },
    { value: 'turmeric', label: 'Turmeric', basePrice: 7000, variety: ['Salem', 'Nizamabad Local'] },
    { value: 'red_chilli', label: 'Red Chilli', basePrice: 5500, variety: ['Teja', 'Guntur Sannam'] },
];

const generateFarmers = (count) => {
    const farmers = [];
    for (let i = 1; i <= count; i++) {
        const crop = CROPS[Math.floor(Math.random() * CROPS.length)];
        const fieldSize = (0.5 + Math.random() * 10).toFixed(1);
        const expectedQtl = Math.floor(fieldSize * (15 + Math.random() * 10));

        farmers.push({
            uid: `farmer_${i.toString().padStart(4, '0')}`,
            name: `Farmer ${i}`,
            district: 'Warangal',
            mandal: MANDALS[Math.floor(Math.random() * MANDALS.length)],
            crop: crop.value,
            variety: crop.variety[Math.floor(Math.random() * crop.variety.length)],
            sownDate: new Date(Date.now() - (30 + Math.floor(Math.random() * 90)) * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
            fieldSize_acres: parseFloat(fieldSize),
            expectedQtl: expectedQtl,
            status: ['growing', 'harvested', 'stored', 'transported', 'sold'][Math.floor(Math.random() * 5)],
            harvestWeek: Math.floor(Math.random() * 4) + 1,
            viability_days: Math.floor(Math.random() * 90),
            estimatedPrice: crop.basePrice + (Math.floor(Math.random() * 400) - 200),
            lastUpdated: new Date().toISOString()
        });
    }
    return farmers;
};

const generateBuyerListings = (count) => {
    const listings = [];
    for (let i = 1; i <= count; i++) {
        const crop = CROPS[Math.floor(Math.random() * CROPS.length)];
        const isBelowMSP = Math.random() < 0.2; // 20% below MSP for realism
        const price = isBelowMSP ? crop.basePrice - 100 - Math.floor(Math.random() * 300) : crop.basePrice + Math.floor(Math.random() * 500);

        listings.push({
            listingId: `listing_${i.toString().padStart(4, '0')}`,
            buyerUid: `buyer_${Math.floor(Math.random() * 50)}`,
            crop: crop.value,
            variety: crop.variety[Math.floor(Math.random() * crop.variety.length)],
            quantityQtl: Math.floor(10 + Math.random() * 500),
            targetDate: new Date(Date.now() + (Math.floor(Math.random() * 30)) * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
            pricePerQtl: price,
            district: 'Warangal',
            status: 'open',
            isBelowMSP: price < crop.basePrice
        });
    }
    return listings;
};

const generateMandiPrices = (days) => {
    const data = {};
    const today = new Date();

    CROPS.forEach(crop => {
        const prices = [];
        let currentPrice = crop.basePrice + (Math.random() * 200 - 100);

        for (let i = 0; i < days; i++) {
            const date = new Date(today);
            date.setDate(date.getDate() - (days - i));

            // Random walk
            currentPrice += (Math.random() * 40 - 20);
            prices.push({
                date: date.toISOString().split('T')[0],
                price: Math.floor(currentPrice)
            });
        }

        data[crop.value] = {
            apmc: 'Warangal',
            prices: prices
        };
    });
    return data;
};

// Main Execution
const farmers = generateFarmers(600);
const listings = generateBuyerListings(500);
const mandiPrices = generateMandiPrices(180);

const outputDir = path.join(__dirname, '..', 'public', 'fallback-data');
if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
}

fs.writeFileSync(path.join(outputDir, 'farmers.json'), JSON.stringify(farmers, null, 2));
fs.writeFileSync(path.join(outputDir, 'buyer_listings.json'), JSON.stringify(listings, null, 2));
fs.writeFileSync(path.join(outputDir, 'mandi-prices.json'), JSON.stringify(mandiPrices, null, 2));

// Generate calendar aggregated data
const calendar = {};
farmers.forEach(f => {
    const key = `${f.mandal}_${f.crop}_${f.harvestWeek}`;
    if (!calendar[key]) calendar[key] = { farmerCount: 0 };
    calendar[key].farmerCount++;
});
fs.writeFileSync(path.join(outputDir, 'harvest_calendar.json'), JSON.stringify(calendar, null, 2));

console.log('Successfully generated 1100+ records in public/fallback-data/');
