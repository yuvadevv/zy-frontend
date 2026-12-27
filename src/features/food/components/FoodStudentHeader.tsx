'use client';

import { useIsFaculty } from '@/features/faculty/useIsFaculty';
import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { MapPin, Bell, ShoppingBag, ChevronLeft } from 'lucide-react';
import { useStudent } from '@/features/student/providers/StudentProvider';
import { useAuthSession } from '@/features/auth/hooks/useAuthSession';
import { useNotifications } from '@/features/notifications/hooks/useNotifications';
import { useFoodCart } from '../store/useFoodCart';
import { APP_ROUTES } from '@/constants/routes';
import { CoinChip } from '@/features/coins/components/CoinChip';

// Robust cleaner to convert messy usernames like "Sai9581353999" into friendly human names like "Sai"
export const cleanStudentName = (rawName?: string | null, email?: string | null): string => {
  let name = (rawName || '').trim();

  // If no name, derive from email handle
  if (!name && email) {
    name = email.split('@')[0];
  }

  if (!name || /^(error|404|not found|undefined|null|failed)/i.test(name)) {
    return 'Student';
  }

  // Remove any numbers/digits anywhere in the student name (e.g. "Sai9581353999" -> "Sai")
  name = name.replace(/\d+/g, '').replace(/[._-]/g, ' ').trim();

  if (!name || name.length < 2) {
    return 'Student';
  }

  // Format to Title Case
  return name
    .split(/\s+/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
};

export const FoodStudentHeader: React.FC = () => {
  const router = useRouter();
  const { profile, academicRecord } = useStudent();
  const { user } = useAuthSession();
  const { unreadCount } = useNotifications();
  const { getTotalCount, openCartDrawer } = useFoodCart();

  const totalCartCount = getTotalCount();

  // Dynamic greeting based on current local hour
  const [greeting, setGreeting] = useState('Good afternoon');

  useEffect(() => {
    const hour = new Date().getHours();
    if (hour < 12) {
      setGreeting('Good morning');
    } else if (hour < 17) {
      setGreeting('Good afternoon');
    } else {
      setGreeting('Good evening');
    }
  }, []);

  // Resolve student name dynamically
  const resolveRawName = (): string => {
    const pName = profile?.full_name?.trim();
    if (pName && !/^(error|404|not found|undefined|null|failed)/i.test(pName)) {
      return pName;
    }
    const metaName = (user?.user_metadata?.full_name || user?.user_metadata?.name)?.trim();
    if (metaName && !/^(error|404|not found|undefined|null|failed)/i.test(metaName)) {
      return metaName;
    }
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('bl_session_user');
        if (stored) {
          const parsed = JSON.parse(stored);
          const sName = (parsed?.user_metadata?.full_name || parsed?.user_metadata?.name || parsed?.name)?.trim();
          if (sName && !/^(error|404|not found|undefined|null|failed)/i.test(sName)) {
            return sName;
          }
        }
      } catch {}
    }
    return '';
  };

  const rawName = resolveRawName();
  const studentName = cleanStudentName(rawName, user?.email);
  const collegeName = academicRecord?.colleges?.name || 'Ramachandra College of Engineering';

  const isFaculty = useIsFaculty();
  const displayName = studentName === 'Student' ? 'there' : studentName;

  const roundBtn = 'relative w-10 h-10 rounded-full bg-white/20 hover:bg-white/30 active:scale-95 text-white transition flex items-center justify-center shrink-0 border border-white/20';

  return (
    <header className="relative overflow-hidden -mx-3.5 -mt-2 px-4 pt-5 pb-16 rounded-b-[36px] bg-gradient-to-b from-[#FF6B00] to-[#FF8A2B] text-white select-none flex flex-col gap-5 shadow-lg shadow-orange-500/25">
      {/* soft decorative glows */}
      <div className="pointer-events-none absolute -right-12 -top-14 w-48 h-48 rounded-full bg-white/15 blur-2xl" />
      <div className="pointer-events-none absolute -left-14 bottom-2 w-40 h-40 rounded-full bg-white/10 blur-2xl" />

      {/* Row 1: back + college, bell, cart */}
      <div className="relative flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <button onClick={() => router.push(APP_ROUTES.HOME)} className={roundBtn} aria-label="Back to BLINTZY Home">
            <ChevronLeft className="w-5 h-5 stroke-[2.4]" />
          </button>
          <div className="min-w-0 flex items-center gap-1.5 text-white" title={collegeName}>
            <MapPin className="w-4 h-4 shrink-0" />
            <div className="min-w-0 leading-tight">
              <p className="text-[10px] font-semibold text-white/80 leading-none">Pickup from</p>
              <p className="text-[12.5px] font-extrabold truncate max-w-[170px] sm:max-w-[240px]">{collegeName}</p>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          <button onClick={() => router.push('/app/notifications')} className={roundBtn} aria-label="Notifications">
            <Bell className="w-5 h-5 stroke-[2]" />
            {unreadCount > 0 && <span className="absolute top-2 right-2.5 w-2 h-2 rounded-full bg-white ring-2 ring-[#FF6B00]" />}
          </button>
          <CoinChip />
          <button onClick={() => router.push(APP_ROUTES.FOOD.CART)} className={roundBtn} aria-label="Open Food Cart">
            <ShoppingBag className="w-5 h-5 stroke-[2]" />
            {totalCartCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-white text-[#FF6B00] text-[10px] font-black flex items-center justify-center ring-2 ring-[#FF6B00]">
                {totalCartCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Row 2: greeting */}
      <div className="relative flex items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[12px] font-semibold text-white/85">{greeting}{isFaculty && <span className="ml-2 rounded-full bg-white/25 px-2 py-0.5 text-[9.5px] font-black uppercase tracking-wider">Faculty</span>}</p>
          <h2 className="text-[26px] leading-tight font-black tracking-tight truncate">Hi, {displayName} 👋</h2>
          <p className="text-[12.5px] font-medium text-white/90 mt-0.5">{isFaculty ? 'Order from your desk. Your attender collects it.' : 'What would you like to eat today?'}</p>
        </div>
        <span className="shrink-0 mb-1 inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full bg-white text-emerald-700 shadow-sm">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />Open
        </span>
      </div>
    </header>
  );
};
