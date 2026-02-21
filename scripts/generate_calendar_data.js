const fs = require('fs');
const path = require('path');

const MANDALS_DATA = {
    'Warangal': ['Warangal Urban', 'Warangal Rural', 'Hanamkonda', 'Kazipet', 'Geesugonda'],
    'Karimnagar': ['Karimnagar', 'Choppadandi', 'Gangadhara', 'Manakondur', 'Veenavanka'],
    'Nizamabad': ['Nizamabad North', 'Nizamabad South', 'Armoor', 'Bodhan', 'Dichpally'],
    'Nalgonda': ['Nalgonda', 'Miryalaguda', 'Devarakonda', 'Suryapet', 'Kodad'],
    'Khammam': ['Khammam', 'Wyra', 'Sathupalli', 'Madhira', 'Kallur']
};

const crops = ['paddy', 'cotton', 'maize', 'turmeric', 'red_chilli'];
const data = {};

Object.keys(MANDALS_DATA).forEach(district => {
    MANDALS_DATA[district].forEach(mandal => {
        crops.forEach(crop => {
            for (let week = 1; week <= 4; week++) {
                const key = `${mandal}_${crop}_${week}`;
                data[key] = { farmerCount: Math.floor(Math.random() * 40) + 12 };
            }
        });
    });
});

const outputPath = path.join(process.cwd(), 'public', 'fallback-data', 'harvest_calendar.json');
fs.writeFileSync(outputPath, JSON.stringify(data, null, 2));
console.log(`Generated ${Object.keys(data).length} records in ${outputPath}`);
