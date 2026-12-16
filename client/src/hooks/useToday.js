import { useEffect, useState } from 'react';

export function useToday() {
    const [today, setToday] = useState(() => new Date());

    useEffect(() => {
        const nextMidnight = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
        const timeout = window.setTimeout(() => setToday(new Date()), nextMidnight - Date.now() + 1000);
        return () => window.clearTimeout(timeout);
    }, [today]);

    return today;
}
