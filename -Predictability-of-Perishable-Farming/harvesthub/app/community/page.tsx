'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { collection, onSnapshot, query, orderBy, doc, getDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuth } from '@/contexts/AuthContext';
import { useT } from '@/contexts/LangContext';
import VoiceInputButton from '@/components/VoiceInputButton';
import BottomNavBar from '@/components/BottomNavBar';

interface CommunityPost {
    id: string;
    postId?: string;
    authorUid: string;
    authorName: string;
    isFpoLeader?: boolean;
    content: string;
    isPinned?: boolean;
    createdAt?: { toMillis?: () => number; seconds?: number };
}

function getMillis(t: unknown): number {
    if (t && typeof t === 'object' && 'toMillis' in t) return ((t as { toMillis: () => number }).toMillis?.()) ?? 0;
    if (t && typeof t === 'object' && 'seconds' in t) return ((t as { seconds: number }).seconds || 0) * 1000;
    return 0;
}

function formatTime(ms: number): string {
    const d = new Date(ms);
    const now = Date.now();
    const diff = now - ms;
    if (diff < 60000) return 'Just now';
    if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
    return d.toLocaleDateString();
}

export default function CommunityPage() {
    const { user, loading: authLoading } = useAuth();
    const router = useRouter();
    const { t, lang } = useT();
    const [posts, setPosts] = useState<CommunityPost[]>([]);
    const [userName, setUserName] = useState('');
    const [isFpoLeader, setIsFpoLeader] = useState(false);
    const [content, setContent] = useState('');
    const [posting, setPosting] = useState(false);
    const [toast, setToast] = useState('');

    useEffect(() => {
        if (!authLoading && !user) router.push('/auth');
    }, [user, authLoading, router]);

    useEffect(() => {
        if (!user) return;
        getDoc(doc(db, 'users', user.uid)).then(snap => {
            if (snap.exists()) {
                const u = snap.data();
                setUserName(u.name || '');
                setIsFpoLeader(!!u.isFpoLeader);
            }
        }).catch(() => {});
    }, [user]);

    const loadPosts = useCallback((snap: { docs: { id: string; data: () => Record<string, unknown> }[] }) => {
        const list = snap.docs.map(d => ({ id: d.id, ...d.data() } as CommunityPost));
        list.sort((a, b) => {
            if (a.isPinned && !b.isPinned) return -1;
            if (!a.isPinned && b.isPinned) return 1;
            return getMillis(b.createdAt) - getMillis(a.createdAt);
        });
        setPosts(list);
    }, []);

    useEffect(() => {
        const q = query(collection(db, 'community_posts'));
        const unsub = onSnapshot(q, loadPosts, err => {
            console.error(err);
            setToast('Connection issue. Feed may be outdated.');
        });
        return () => unsub();
    }, [loadPosts]);

    const handlePost = async () => {
        if (!user || !content.trim()) return;
        setPosting(true);
        try {
            const res = await fetch('/api/community/post', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    authorUid: user.uid,
                    authorName: userName,
                    isFpoLeader,
                    content: content.trim(),
                    isPinned: false,
                }),
            });
            const data = await res.json();
            if (data.success) {
                setContent('');
                setToast('Post published ✓');
            } else {
                setToast(data.message || 'Could not post.');
            }
        } catch {
            setToast('Connection issue. Please try again.');
        } finally {
            setPosting(false);
        }
    };

    const handleVoiceResult = (text: string) => {
        setContent(prev => prev ? `${prev} ${text}` : text);
    };

    if (authLoading) {
        return (
            <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#F7F7F7' }}>
                <div style={{ width: '32px', height: '32px', border: '3px solid #E8E8E8', borderTopColor: '#2E7D32', borderRadius: '50%', animation: 'spin 0.7s linear infinite' }} />
                <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
            </div>
        );
    }

    return (
        <div style={{ minHeight: '100vh', background: '#F7F7F7', fontFamily: 'system-ui, sans-serif', paddingBottom: '80px' }}>
            <div style={{ padding: '24px 16px', maxWidth: '480px', margin: '0 auto' }}>
                <p style={{ fontWeight: 700, fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.1em', color: '#2E7D32', marginBottom: '4px' }}>COMMUNITY UPDATES</p>
                <h1 style={{ fontWeight: 900, fontSize: '28px', color: '#0A0A0A', letterSpacing: '-0.03em', marginBottom: '20px' }}>Farmer Feed</h1>

                <div style={{ background: 'white', borderRadius: '16px', border: '1px solid #E8E8E8', padding: '16px', marginBottom: '24px' }}>
                    <p style={{ fontWeight: 700, fontSize: '12px', color: '#2E7D32', marginBottom: '8px' }}>Share an update</p>
                    <div style={{ position: 'relative', marginBottom: '12px' }}>
                        <textarea
                            value={content}
                            onChange={e => setContent(e.target.value)}
                            placeholder="Type or speak your update..."
                            rows={3}
                            style={{
                                width: '100%', padding: '14px 50px 14px 16px', borderRadius: '12px', border: '1px solid #E8E8E8',
                                fontSize: '15px', color: '#1B1B1B', resize: 'vertical', minHeight: '80px', boxSizing: 'border-box',
                            }}
                        />
                        <div style={{ position: 'absolute', top: '12px', right: '12px' }}>
                            <VoiceInputButton onResult={handleVoiceResult} lang={lang} size={40} />
                        </div>
                    </div>
                    <button
                        onClick={handlePost}
                        disabled={posting || !content.trim()}
                        style={{
                            width: '100%', padding: '14px 28px', background: posting || !content.trim() ? '#BDBDBD' : '#2E7D32',
                            color: 'white', fontWeight: 700, fontSize: '15px', border: 'none', borderRadius: '9999px',
                            cursor: posting || !content.trim() ? 'not-allowed' : 'pointer',
                        }}
                    >
                        {posting ? 'Posting...' : 'Post Update'}
                    </button>
                </div>

                <div style={{ marginBottom: '12px' }}>
                    <p style={{ fontWeight: 700, fontSize: '12px', color: '#616161', marginBottom: '8px' }}>Recent posts</p>
                </div>

                {posts.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '48px 24px', background: 'white', borderRadius: '16px', border: '1px solid #E8E8E8' }}>
                        <div style={{ fontSize: '48px', marginBottom: '16px' }}>🌾</div>
                        <p style={{ color: '#616161', fontSize: '15px' }}>No posts yet. Be the first to share!</p>
                    </div>
                ) : (
                    posts.map(post => (
                        <div
                            key={post.id}
                            style={{
                                background: 'white', borderRadius: '16px', border: '1px solid #E8E8E8', padding: '20px',
                                marginBottom: '12px', borderLeft: post.isPinned ? '4px solid #2E7D32' : undefined,
                            }}
                        >
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px', flexWrap: 'wrap' }}>
                                <span style={{ fontWeight: 700, fontSize: '15px', color: '#1B1B1B' }}>{post.authorName}</span>
                                {post.isFpoLeader && (
                                    <span style={{ background: '#2E7D32', color: 'white', borderRadius: '9999px', padding: '2px 8px', fontWeight: 700, fontSize: '10px', textTransform: 'uppercase' }}>
                                        FPO Leader
                                    </span>
                                )}
                                {post.isPinned && (
                                    <span style={{ background: '#C8FF00', color: '#0A0A0A', borderRadius: '9999px', padding: '2px 8px', fontWeight: 700, fontSize: '10px', textTransform: 'uppercase' }}>
                                        Pinned
                                    </span>
                                )}
                                <span style={{ fontSize: '12px', color: '#616161', marginLeft: 'auto' }}>
                                    {formatTime(getMillis(post.createdAt))}
                                </span>
                            </div>
                            <p style={{ fontSize: '15px', color: '#1B1B1B', lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>{post.content}</p>
                        </div>
                    ))
                )}

                {toast && (
                    <div style={{ position: 'fixed', bottom: '80px', left: '16px', right: '16px', background: '#1B1B1B', color: 'white', padding: '14px 20px', borderRadius: '16px', fontSize: '14px', zIndex: 50, maxWidth: '448px', margin: '0 auto' }}>
                        {toast}
                    </div>
                )}
            </div>
            <BottomNavBar />
        </div>
    );
}
