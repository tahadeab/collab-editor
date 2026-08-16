import { useEffect, useState } from 'react';

const NAME_KEY = 'collab-editor-user-name';

/**
 * Identity hook.
 *
 * In Firebase mode it returns the anonymous auth uid; in local demo mode it
 * returns a stable browser-local id. In both modes the user can pick a display
 * name that is remembered in localStorage.
 */
export function useIdentity(auth, userId) {
    const [displayName, setDisplayNameState] = useState(() => {
        try {
            return localStorage.getItem(NAME_KEY) || null;
        } catch {
            return null;
        }
    });
    const [stableId, setStableId] = useState(userId);

    // Fallback id for demo mode
    useEffect(() => {
        if (!userId) {
            let localId = null;
            try {
                localId = localStorage.getItem('collab-editor-local-id');
                if (!localId) {
                    localId = 'local-' + Math.random().toString(36).slice(2, 10);
                    localStorage.setItem('collab-editor-local-id', localId);
                }
            } catch {
                localId = 'local-guest';
            }
            setStableId(localId);
        }
    }, [userId]);

    const setDisplayName = (name) => {
        const trimmed = String(name || '').trim().slice(0, 32);
        setDisplayNameState(trimmed);
        try {
            if (trimmed) {
                localStorage.setItem(NAME_KEY, trimmed);
            } else {
                localStorage.removeItem(NAME_KEY);
            }
        } catch {
            /* localStorage unavailable */
        }
    };

    const shortName =
        displayName || (stableId ? `User ${stableId.slice(-4)}` : 'Guest');
    const avatarText = shortName
        .split(' ')
        .map((w) => w[0])
        .join('')
        .slice(0, 2)
        .toUpperCase();

    return { stableId: stableId || userId, displayName, setDisplayName, shortName, avatarText };
}
