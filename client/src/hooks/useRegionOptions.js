import { useEffect, useState } from 'react';
import { FALLBACK_REGIONS, fetchRegions, withRegion } from '../api/regions';

export default function useRegionOptions(selectedRegion) {
    const [options, setOptions] = useState(FALLBACK_REGIONS);

    useEffect(() => {
        let active = true;
        fetchRegions().then((regions) => {
            if (active) setOptions(regions);
        });
        return () => {
            active = false;
        };
    }, []);

    return withRegion(options, selectedRegion);
}
