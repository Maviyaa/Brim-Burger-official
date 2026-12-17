'use client';

import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { branchDistances, type BranchDistances } from '@/lib/branch-distance';
import styles from './location-finder.module.css';

type SearchState = {
  distances: BranchDistances | null;
  pending: boolean;
  error: string;
};
const idle: SearchState = { distances: null, pending: false, error: '' };

export function useLocationFinder() {
  const [state, setState] = useState<SearchState>(idle);
  const request = useRef(0);
  const clear = useCallback(() => {
    request.current++;
    setState(idle);
  }, []);
  useEffect(() => () => { request.current++; }, []);

  function locate(onFound?: (distances: BranchDistances) => void) {
    const current = ++request.current;
    function fail(error: string) {
      if (current === request.current) setState({ ...idle, error });
    }
    setState({ ...idle, pending: true });
    try {
      if (window.isSecureContext === false || !navigator.geolocation) {
        fail('Location is unavailable in this browser.');
        return;
      }
      navigator.geolocation.getCurrentPosition(
        ({ coords }) => {
          if (current !== request.current) return;
          const distances = branchDistances(coords.latitude, coords.longitude);
          setState({ ...idle, distances });
          onFound?.(distances);
        },
        error => fail(error.code === 1 ? 'Location access is off.'
          : error.code === 3 ? 'Location request timed out.' : 'We couldn’t get your location.'),
        { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 },
      );
    } catch {
      fail('Location is unavailable in this browser.');
    }
  }
  return { ...state, clear, locate };
}

export function LocationFinder({ finder, onFound, compact = false, nearest }: {
  finder: ReturnType<typeof useLocationFinder>;
  onFound?: (distances: BranchDistances) => void;
  compact?: boolean;
  nearest?: string;
}) {
  const hintId = useId();
  const { pending, error, distances, locate, clear } = finder;
  const label = pending ? 'Cancel search' : distances ? 'Clear location' : 'Use my location';
  return <div className={styles.finder} data-compact={compact}>
    <button type="button" className={styles.locate} aria-describedby={hintId}
      onClick={() => pending || distances ? clear() : locate(onFound)}>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        {pending || distances ? <path d="M5 5l14 14M5 19 19 5"/> : <>
          <path d="M12 1v5m0 12v5M1 12h5m12 0h5" />
          <circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="2" fill="currentColor" />
        </>}
      </svg>
      {label}
    </button>
    <span id={hintId} role="status" aria-atomic="true" className={pending || error || distances ? styles.note : 'visually-hidden'}>
      {pending ? 'Finding nearby branches…' : error
        ? `${error} ${compact ? 'Search by town or postcode.' : 'Choose a branch below.'}`
        : distances ? <>{nearest && <strong>{nearest} · </strong>}Approximate straight-line distances.</>
        : 'Find nearby branches. Your location stays on this device.'}
    </span>
  </div>;
}
