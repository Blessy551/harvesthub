'use client';

import { Suspense, useState, useEffect, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { RecaptchaVerifier, signInWithPhoneNumber, ConfirmationResult } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';
import { useT } from '@/contexts/LangContext';

const ERROR_MESSAGES: Record<string, string> = {
    'auth/unauthorized-domain': 'This device is not authorised. Please use the official app.',
    'auth/invalid-phone-number': 'దయచేసి సరైన 10-అంకెల మొబైల్ నంబర్ నమోదు చేయండి. (Please enter a valid 10-digit mobile number.)',
    'auth/too-many-requests': 'చాలా ప్రయత్నాలు జరిగాయి. కొన్ని నిమిషాల తర్వాత మళ్ళీ ప్రయత్నించండి. (Too many attempts. Please wait.)',
    'auth/code-expired': 'OTP గడువు ముగిసింది. కొత్త OTP కోసం అభ్యర్థించండి. (OTP expired. Request new one.)',
    'auth/invalid-verification-code': 'తప్పు OTP. దయచేసి మళ్ళీ తనిఖీ చేయండి. (Wrong OTP. Please check again.)',
    'auth/quota-exceeded': 'SMS service temporarily unavailable. Please try again later.',
    'auth/missing-phone-number': 'Phone number is required.',
    'auth/captcha-check-failed': 'reCAPTCHA check failed. Please refresh and try again.',
    'auth/app-not-authorized': 'This app is not authorized. Please contact support.',
    'auth/network-request-failed': 'Network error. Please check your connection.',
    'auth/billing-not-enabled': 'SMS quota reached. Please try again later.',
};

function AuthPageContent() {
    const router = useRouter();
    const { t, lang } = useT();
    const searchParams = useSearchParams();
    const role = searchParams.get('role') || 'farmer';

    const [phone, setPhone] = useState('');
    const [otp, setOtp] = useState('');
    const [step, setStep] = useState<'phone' | 'otp'>('phone');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [confirmationResult, setConfirmationResult] = useState<ConfirmationResult | null>(null);
    const recaptchaRef = useRef<RecaptchaVerifier | null>(null);

    const setupRecaptcha = () => {
        if (recaptchaRef.current) {
            try { recaptchaRef.current.clear(); } catch { }
            recaptchaRef.current = null;
        }
        const container = document.getElementById('recaptcha-container');
        if (container) container.innerHTML = '';

        recaptchaRef.current = new RecaptchaVerifier(auth, 'recaptcha-container', {
            size: 'invisible',
            callback: () => { },
            'expired-callback': () => {
                setError('reCAPTCHA expired. Please try again.');
                setupRecaptcha();
            },
        });
    };

    useEffect(() => {
        const timer = setTimeout(() => {
            setupRecaptcha();
        }, 300);
        return () => {
            clearTimeout(timer);
            if (recaptchaRef.current) {
                try { recaptchaRef.current.clear(); } catch { }
            }
        };
    }, []);

    const handleSendOTP = async () => {
        setError('');
        const cleaned = phone.replace(/\D/g, '');
        if (cleaned.length !== 10) {
            setError(ERROR_MESSAGES['auth/invalid-phone-number']);
            return;
        }
        setLoading(true);
        try {
            const fullPhone = `+91${cleaned}`;
            if (!recaptchaRef.current) {
                setupRecaptcha();
                await new Promise(resolve => setTimeout(resolve, 500));
            }

            const verifier = recaptchaRef.current!;
            const result = await signInWithPhoneNumber(auth, fullPhone, verifier);
            setConfirmationResult(result);
            setStep('otp');
        } catch (err: any) {
            const code = err.code || '';
            setError(ERROR_MESSAGES[code] || `Failed to send OTP. (${code || 'unknown'})`);
            setupRecaptcha();
        } finally {
            setLoading(false);
        }
    };

    const handleVerifyOTP = async () => {
        setError('');
        if (otp.length !== 6) {
            setError(t('enter_otp'));
            return;
        }
        setLoading(true);

        try {
            const result = await confirmationResult!.confirm(otp);
            const uid = result.user.uid;

            const userDoc = await getDoc(doc(db, 'users', uid));
            if (userDoc.exists()) {
                const userData = userDoc.data();
                router.push(userData.role === 'buyer' ? '/buyer/dashboard' : '/dashboard');
            } else {
                router.push(`/onboarding?role=${role}`);
            }
        } catch (err: any) {
            const code = err.code || '';
            setError(ERROR_MESSAGES[code] || `Verification failed. (${code})`);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={{
            minHeight: '100vh',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            padding: '48px 16px',
            background: 'var(--background)'
        }}>
            <div id="recaptcha-container" style={{ display: 'none' }} />

            <div style={{ marginBottom: '40px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontWeight: 900, fontSize: '24px', color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>HarvestHub</span>
            </div>

            <div className="farmer-card" style={{ width: '100%', maxWidth: '380px' }}>
                <div className="card-title">{step === 'phone' ? t('phone_number') : t('enter_otp')}</div>

                {step === 'phone' ? (
                    <>
                        <p style={{ fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '24px' }}>
                            {lang === 'te' ? 'దయచేసి మీ 10 అంకెల మొబైల్ నంబర్‌ను నమోదు చేయండి' : lang === 'hi' ? 'कृपया अपना 10 अंकों का मोबाइल नंबर दर्ज करें' : 'Please enter your 10-digit mobile number'}
                        </p>

                        <div style={{ marginBottom: '20px' }}>
                            <div style={{ display: 'flex', border: '1px solid var(--border)', borderRadius: 'var(--radius-btn)', overflow: 'hidden' }}>
                                <span style={{ padding: '14px 12px', background: 'var(--divider)', color: 'var(--text-secondary)', fontWeight: 700 }}>+91</span>
                                <input
                                    className="input-field"
                                    style={{ border: 'none', borderRadius: 0 }}
                                    type="tel"
                                    value={phone}
                                    onChange={e => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                                    placeholder="9876543210"
                                    onKeyDown={e => e.key === 'Enter' && handleSendOTP()}
                                />
                            </div>
                        </div>

                        {error && (
                            <div className="badge badge-danger" style={{ width: '100%', padding: '12px', marginBottom: '16px' }}>
                                ⚠️ {error}
                            </div>
                        )}

                        <button className="btn-primary" onClick={handleSendOTP} disabled={loading}>
                            {loading ? <div className="spinner" style={{ borderTopColor: 'white' }} /> : t('send_otp')}
                        </button>
                    </>
                ) : (
                    <>
                        <p style={{ fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '24px' }}>
                            {t('enter_otp')} sent to +91 {phone}
                        </p>

                        <input
                            className="input-field"
                            style={{ fontSize: '24px', letterSpacing: '8px', textAlign: 'center', marginBottom: '20px' }}
                            type="tel"
                            maxLength={6}
                            value={otp}
                            onChange={e => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                            placeholder="••••••"
                            onKeyDown={e => e.key === 'Enter' && handleVerifyOTP()}
                        />

                        {error && (
                            <div className="badge badge-danger" style={{ width: '100%', padding: '12px', marginBottom: '16px' }}>
                                ⚠️ {error}
                            </div>
                        )}

                        <button className="btn-primary" onClick={handleVerifyOTP} disabled={loading}>
                            {loading ? <div className="spinner" style={{ borderTopColor: 'white' }} /> : t('verify')}
                        </button>

                        <button
                            onClick={() => { setStep('phone'); setError(''); setOtp(''); }}
                            style={{ background: 'none', border: 'none', color: 'var(--primary)', fontWeight: 600, marginTop: '16px', cursor: 'pointer', width: '100%' }}
                        >
                            ← {lang === 'te' ? 'నంబర్‌ను మార్చండి' : lang === 'hi' ? 'नंबर बदलें' : 'Change number'}
                        </button>
                    </>
                )}
            </div>


        </div>
    );
}

export default function AuthPage() {
    return (
        <Suspense fallback={<div style={{ display: 'flex', minHeight: '100vh', alignItems: 'center', justifyContent: 'center' }}><div className="spinner" /></div>}>
            <AuthPageContent />
        </Suspense>
    );
}
