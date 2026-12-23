'use client';
import { useSyncExternalStore, useCallback } from 'react';

const KEY = 'bl_food_favorites';
const listeners = new Set<() => void>();
let cache: string[] | null = null;

function read(): string[] {
  if (cache) return cache;
  try { cache = JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { cache = []; }
  return cache!;
}
function write(next: string[]) {
  cache = next;
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* storage full/blocked */ }
  listeners.forEach((l) => l());
}
const subscribe = (cb: () => void) => { listeners.add(cb); return () => { listeners.delete(cb); }; };
const EMPTY: string[] = [];

/** Dishes the student has hearted (kept on this device). */
export function useFoodLikes() {
  const likes = useSyncExternalStore(subscribe, read, () => EMPTY);
  const isLiked = useCallback((id: string) => likes.includes(id), [likes]);
  const toggle = useCallback((id: string) => {
    const cur = read();
    write(cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]);
  }, []);
  return { likes, isLiked, toggle };
}
