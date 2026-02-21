'use client';

import { useState, useEffect } from 'react';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import app from '@/lib/firebase';

const VAPID_KEY = typeof window !== 'undefined' ? process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY : '';

interface Props {
    uid: string;
    onStatus?: (status: 'subscribed' | 'denied' | 'unsupported' | null) => void;
}

export default function PushNotificationSubscribe({ uid, onStatus }: Props) {
    const [status, setStatus] = useState<'idle' | 'subscribed' | 'denied' | 'unsupported' | null>(null);
    const [subscribing, setSubscribing] = useState(false);

    useEffect(() => {
        if (!VAPID_KEY || !uid) {
            setStatus('unsupported');
            onStatus?.('unsupported');
            return;
        }
        import('firebase/messaging').then(({ getMessaging, getToken, isSupported }) => {
            isSupported().then((supported) => {
                if (!supported) {
                    setStatus('unsupported');
                    onStatus?.('unsupported');
                    return;
                }
                try {
                    const messaging = getMessaging(app);
                    getToken(messaging, { vapidKey: VAPID_KEY })
                        .then((token) => {
                            if (token) {
                                setStatus('subscribed');
                                onStatus?.('subscribed');
                            } else setStatus('idle');
                        })
                        .catch(() => setStatus('idle'));
                } catch {
                    setStatus('unsupported');
                }
            }).catch(() => setStatus('unsupported'));
        }).catch(() => setStatus('unsupported'));
    }, [uid, onStatus]);

    const handleSubscribe = async () => {
        if (!VAPID_KEY || !uid || status === 'subscribed') return;
        setSubscribing(true);
        try {
            const { getMessaging, getToken } = await import('firebase/messaging');
            const messaging = getMessaging(app);
            const token = await getToken(messaging, { vapidKey: VAPID_KEY });
            if (token) {
                await updateDoc(doc(db, 'users', uid), { fcmToken: token });
                setStatus('subscribed');
                onStatus?.('subscribed');
            } else {
                setStatus('denied');
                onStatus?.('denied');
            }
        } catch {
            setStatus('denied');
            onStatus?.('denied');
        } finally {
            setSubscribing(false);
        }
    };

    if (status === 'unsupported' || status === 'subscribed') return null;

    return (
        <div style={{ marginTop: '16px' }}>
            <p style={{ fontWeight: 700, fontSize: '11px', color: '#2E7D32', marginBottom: '8px' }}>PUSH NOTIFICATIONS</p>
            <button
                onClick={handleSubscribe}
                disabled={subscribing}
                style={{
                    width: '100%', padding: '14px', background: subscribing ? '#BDBDBD' : '#2E7D32',
                    color: 'white', fontWeight: 700, fontSize: '15px', border: 'none', borderRadius: '9999px',
                    cursor: subscribing ? 'not-allowed' : 'pointer',
                }}
            >
                {subscribing ? 'Subscribing...' : 'Enable Notifications'}
            </button>
            {status === 'denied' && (
                <p style={{ fontSize: '12px', color: '#616161', marginTop: '8px' }}>Notifications were blocked. Enable in browser settings.</p>
            )}
        </div>
    );
}
