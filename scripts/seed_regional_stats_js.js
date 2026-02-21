const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');

// Load environment variables from .env.local
dotenv.config({ path: path.join(process.cwd(), '.env.local') });

const { initializeApp } = require('firebase/app');
const { getFirestore, doc, writeBatch } = require('firebase/firestore');

const firebaseConfig = {
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

async function seed() {
    const filePath = path.join(process.cwd(), 'public', 'fallback-data', 'harvest_calendar.json');
    if (!fs.existsSync(filePath)) {
        console.error('Source file not found:', filePath);
        process.exit(1);
    }

    const data = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
    let currentBatch = writeBatch(db);
    let count = 0;
    for (const [key, value] of Object.entries(data)) {
        const docRef = doc(db, 'regional_stats', key);
        const [mandal, crop, week] = key.split('_');

        currentBatch.set(docRef, {
            mandal,
            crop,
            harvestWeek: parseInt(week),
            farmerCount: value.farmerCount,
            lastUpdated: new Date().toISOString()
        });
        count++;

        if (count % 400 === 0) {
            await currentBatch.commit();
            console.log(`Committed ${count} records...`);
            currentBatch = writeBatch(db);
        }
    }

    if (count % 400 !== 0) {
        await currentBatch.commit();
    }
    console.log(`Successfully migrated ${count} records to Firestore.`);
    process.exit(0);
}

seed().catch(err => {
    console.error('Seed failed:', err);
    process.exit(1);
});
