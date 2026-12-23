// src/features/notifications/providers/NotificationProvider.tsx
'use client';
import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import { NotificationItem, NotificationCategory } from '../types';
import { notificationService } from '../services/notificationService';
import { useNotificationAnalytics } from '../hooks/useNotificationAnalytics';

interface NotificationContextProps {
  notifications: NotificationItem[];
  unreadCount: number;
  isLoading: boolean;
  isLoadingMore: boolean;
  error: Error | null;
  hasMore: boolean;
  activeCategory: NotificationCategory | 'ALL';
  setActiveCategory: (category: NotificationCategory | 'ALL') => void;
  loadMore: () => Promise<void>;
  markAsRead: (id: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  archiveNotification: (id: string) => Promise<void>;
  refresh: () => Promise<void>;
}

const NotificationContext = createContext<NotificationContextProps | undefined>(undefined);

export const NotificationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [activeCategory, setActiveCategory] = useState<NotificationCategory | 'ALL'>('ALL');

  const { trackNotificationRead } = useNotificationAnalytics();

  // Ids the user has read in this session. Merged into every fetched list so that a slower, older
  // GET response (refresh / poll / initial load still in flight) can never flip a just-read item back to UNREAD.
  const locallyReadRef = useRef<Set<string>>(new Set());
  const markAllAtRef = useRef<number>(0);
  const fetchSeqRef = useRef(0);

  const applyLocalReads = useCallback((items: NotificationItem[]): NotificationItem[] =>
    items.map(n => {
      if (n.status !== 'UNREAD') return n;
      const readLocally = locallyReadRef.current.has(n.id) ||
        (markAllAtRef.current > 0 && n.createdAt.getTime() <= markAllAtRef.current);
      return readLocally ? { ...n, status: 'READ' as const } : n;
    }), []);

  const syncUnreadCount = useCallback(async () => {
    try {
      setUnreadCount(await notificationService.getUnreadCount());
    } catch {}
  }, []);

  const sendWithRetry = async (fn: () => Promise<void>) => {
    let lastErr: unknown;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        await fn();
        return;
      } catch (e) {
        lastErr = e;
        await new Promise(r => setTimeout(r, 500 * (attempt + 1)));
      }
    }
    throw lastErr;
  };

  const fetchNotifications = useCallback(async (currentPage: number, isLoadMore = false) => {
    try {
      if (!isLoadMore) setIsLoading(true);
      else setIsLoadingMore(true);

      const seq = ++fetchSeqRef.current;
      const response = await notificationService.fetchNotifications(currentPage);
      // A newer request started after this one: drop this (older) response
      if (seq !== fetchSeqRef.current) return;

      const items = applyLocalReads(response.items);
      setHasMore(items.length > 0 && notifications.length + items.length < response.total);

      if (isLoadMore) {
        setNotifications(prev => [...prev, ...items]);
      } else {
        setNotifications(items);
      }
      setPage(currentPage);
      // The list only covers one page; ask the server for the true unread total
      syncUnreadCount();
    } catch (err: unknown) {
      if (err instanceof Error) setError(err);
    } finally {
      setIsLoading(false);
      setIsLoadingMore(false);
    }
  }, [notifications.length, applyLocalReads, syncUnreadCount]);

  useEffect(() => {
    let mounted = true;
    if (mounted) {
      setTimeout(() => {
        fetchNotifications(1);
      }, 0);
    }
    return () => { mounted = false; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    let interval: NodeJS.Timeout;
    
    const checkUnread = async () => {
      if (document.visibilityState === 'visible') {
        try {
          const count = await notificationService.getUnreadCount();
          setUnreadCount(count);
        } catch (e) {}
      }
    };

    const startPolling = () => {
      if (interval) clearInterval(interval);
      interval = setInterval(checkUnread, 60000); // 60 seconds
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        checkUnread();
        startPolling();
      } else {
        if (interval) clearInterval(interval);
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    startPolling();

    return () => {
      if (interval) clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  const loadMore = async () => {
    if (!hasMore || isLoadingMore) return;
    await fetchNotifications(page + 1, true);
  };

  const refresh = async () => {
    await fetchNotifications(1, false);
  };

  const markAsRead = async (id: string) => {
    if (locallyReadRef.current.has(id)) return; // already handled
    const wasUnread = notifications.some(n => n.id === id && n.status === 'UNREAD');
    locallyReadRef.current.add(id);
    // Optimistic update
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, status: 'READ' } : n));
    if (wasUnread) setUnreadCount(prev => Math.max(0, prev - 1));

    try {
      await sendWithRetry(() => notificationService.markAsRead(id));
      trackNotificationRead(id);
      syncUnreadCount();
    } catch (error) {
      // Server really did not save it: undo locally so the UI doesn't lie
      locallyReadRef.current.delete(id);
      await refresh();
    }
  };

  const markAllAsRead = async () => {
    const previousMarkAllAt = markAllAtRef.current;
    markAllAtRef.current = Date.now();
    setNotifications(prev => prev.map(n => n.status === 'UNREAD' ? { ...n, status: 'READ' } : n));
    setUnreadCount(0);
    try {
      await sendWithRetry(() => notificationService.markAllAsRead());
      syncUnreadCount();
    } catch (error) {
      markAllAtRef.current = previousMarkAllAt;
      await refresh();
    }
  };

  const archiveNotification = async (id: string) => {
    try {
      setNotifications(prev => prev.filter(n => n.id !== id));
      await notificationService.archiveNotification(id);
    } catch (error) {
      await refresh();
    }
  };

  const filteredNotifications = activeCategory === 'ALL' 
    ? notifications 
    : notifications.filter(n => n.category === activeCategory);

  return (
    <NotificationContext.Provider value={{
      notifications: filteredNotifications,
      unreadCount,
      isLoading,
      isLoadingMore,
      error,
      hasMore: activeCategory === 'ALL' ? hasMore : false, // Disable pagination for strict local filtering for now
      activeCategory,
      setActiveCategory,
      loadMore,
      markAsRead,
      markAllAsRead,
      archiveNotification,
      refresh
    }}>
      {children}
    </NotificationContext.Provider>
  );
};

export const useNotifications = () => {
  const context = useContext(NotificationContext);
  if (!context) throw new Error('useNotifications must be used within NotificationProvider');
  return context;
};
