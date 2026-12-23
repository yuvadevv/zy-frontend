'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { useAuthSession } from '@/features/auth/hooks/useAuthSession';
import { workerClient } from '@/lib/api/workerClient';
import { useStudent } from '../providers/StudentProvider';

const DISMISS_KEY = 'bl_profile_prompt_dismissed_session';
// Pages where a popup would be noise (auth / onboarding flows, or the user is already filling the profile)
const SKIP_PREFIXES = ['/app/onboarding', '/app/login', '/app/otp'];

export const WELCOME_TITLE = 'Welcome to BLINTZY! 🎉';
export const WELCOME_SUBTITLE =
  'One quick step: complete your profile so we can deliver your orders to the right block. It takes less than a minute.';

/**
 * After a student signs in (Google) and lands in the app, automatically opens the profile-completion
 * popup if the SERVER says their academic profile is not complete. Re-appears on the next app launch until completed.
 * Fail-safe: if the check cannot be made (offline / server error) nothing is shown.
 */
let profileKnownIncomplete = false;
/** Called after the profile page saves, so the gate stops redirecting. */
export function markProfileGateComplete() { profileKnownIncomplete = false; }

export function ProfileCompletionGate() {
  const pathname = usePathname() || '';
  const { user, isLoading: authLoading } = useAuthSession();
  const { isAcademicModalOpen, openAcademicModal } = useStudent();
  const checkedForUser = useRef<string | null>(null);

  useEffect(() => {
    if (authLoading || !user?.id) return;
    if (SKIP_PREFIXES.some((p) => pathname.startsWith(p))) return;
    if (isAcademicModalOpen) return;
    // Already known to be incomplete: keep sending them to the profile page until they finish it
    if (profileKnownIncomplete) { openAcademicModal(); return; }
    if (checkedForUser.current === user.id) return;
    if (typeof navigator !== 'undefined' && !navigator.onLine) return;

    checkedForUser.current = user.id;
    let cancelled = false;

    (async () => {
      let needsProfile = false;
      try {
        const data = await workerClient.fetch('/api/students/me');
        const student = data?.student || data?.data?.student;
        // No student row yet (brand-new Google user) or server says the academic profile is incomplete
        needsProfile = !student || !student.academic_profile_completed;
      } catch (err: any) {
        const msg = String(err?.message || '').toLowerCase();
        needsProfile = msg.includes('not found'); // genuine "no profile yet"; any other error => stay quiet
      }
      if (cancelled || !needsProfile) return;
      profileKnownIncomplete = true;
      openAcademicModal();
    })();

    return () => {
      cancelled = true;
    };
  }, [authLoading, user?.id, pathname, isAcademicModalOpen, openAcademicModal]);

  return null;
}

export function rememberProfilePromptDismissed(userId?: string | null) {
  try {
    if (userId) sessionStorage.setItem(DISMISS_KEY, userId);
  } catch {}
}
