"use client"
import { useEffect, useState } from 'react';

type PendingBucket = {
    timer: ReturnType<typeof setTimeout>;
    callbacks: Set<() => void>;
};

const BUCKET_WINDOW_MS = 16;
const pendingBuckets = new Map<number, PendingBucket>();

const scheduleBatched = (delay: number, cb: () => void): (() => void) => {
    const safeDelay = Math.max(0, Number.isFinite(delay) ? delay : 0);
    const target = Date.now() + safeDelay;
    const bucketKey = Math.ceil(target / BUCKET_WINDOW_MS) * BUCKET_WINDOW_MS;

    let bucket = pendingBuckets.get(bucketKey);
    if (!bucket) {
        const callbacks = new Set<() => void>();
        const waitMs = Math.max(0, bucketKey - Date.now());
        const timer = setTimeout(() => {
            pendingBuckets.delete(bucketKey);
            callbacks.forEach((fn) => fn());
        }, waitMs);
        bucket = { timer, callbacks };
        pendingBuckets.set(bucketKey, bucket);
    }

    bucket.callbacks.add(cb);

    return () => {
        const current = pendingBuckets.get(bucketKey);
        if (!current) return;
        current.callbacks.delete(cb);
        if (current.callbacks.size === 0) {
            clearTimeout(current.timer);
            pendingBuckets.delete(bucketKey);
        }
    };
};

/**
 * Custom hook that sets a mounted state to true after a specified delay.
 *
 * @param {number} [delay=100] - The delay in milliseconds before setting the mounted state to true.
 * @returns {boolean} - The mounted state.
 *
 * @example
 * const isMounted = useMounted(200);
 * 
 * useEffect(() => {
 *   if (isMounted) {
 *     // Component is mounted after 200ms
 *   }
 * }, [isMounted]);
 */
const useMounted = (delay: number = 100) => {
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        return scheduleBatched(delay, () => setMounted(true));
    }, [delay]);

    return mounted;
};

export default useMounted;