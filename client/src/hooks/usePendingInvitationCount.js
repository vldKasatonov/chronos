import { useEffect, useState } from 'react';
import { countPending, fetchInvitations, INVITATIONS_CHANGED } from '../api/invitations';

const POLL_INTERVAL_MS = 30000;

export default function usePendingInvitationCount() {
    const [count, setCount] = useState(0);

    useEffect(() => {
        let active = true;
        const refresh = async () => {
            if (document.visibilityState === 'hidden') return;
            try {
                const invitations = await fetchInvitations({ silent: true });
                if (active) setCount(countPending(invitations));
            } catch {
            }
        };
        refresh();
        const interval = window.setInterval(refresh, POLL_INTERVAL_MS);
        window.addEventListener(INVITATIONS_CHANGED, refresh);
        document.addEventListener('visibilitychange', refresh);
        return () => {
            active = false;
            window.clearInterval(interval);
            window.removeEventListener(INVITATIONS_CHANGED, refresh);
            document.removeEventListener('visibilitychange', refresh);
        };
    }, []);

    return count;
}
