import { db } from '../lib/firebase';
import { doc, setDoc, writeBatch } from 'firebase/firestore';
import * as fs from 'fs';
import * as path from 'path';

async function seedRegionalStats() {
    const filePath = path.join(process.cwd(), 'public', 'fallback-data', 'harvest_calendar.json');
    if (!fs.existsSync(filePath)) {
        console.error('Source file not found:', filePath);
        return;
    }

    const data = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
    const batch = writeBatch(db);
    let count = 0;

    console.log('Starting migration to Firestore...');

    for (const [key, value] of Object.entries(data)) {
        const docRef = doc(db, 'regional_stats', key);
        // Key format: Mandal_Crop_Week (e.g., Warangal_paddy_2)
        const [mandal, crop, week] = key.split('_');

        batch.set(docRef, {
            mandal,
            crop,
            harvestWeek: parseInt(week),
            farmerCount: (value as any).farmerCount,
            lastUpdated: new Date().toISOString()
        });
        count++;

        // Firestore batch limit is 500
        if (count % 400 === 0) {
            await batch.commit();
            console.log(`Committed ${count} records...`);
        }
    }

    await batch.commit();
    console.log(`Successfully migrated ${count} records to Firestore collection 'regional_stats'.`);
}

seedRegionalStats().catch(console.error);
