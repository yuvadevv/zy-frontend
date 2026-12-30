'use client';

import { Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { ProfileCompletionForm } from '@/features/student/components/ProfileCompletionForm';
import { markProfileGateComplete } from '@/features/student/components/ProfileCompletionGate';
import { askForNotifications } from '@/components/notifications/NotificationPermissionPopup';
import { useStudent } from '@/features/student/providers/StudentProvider';

function safeNext(raw: string | null) {
  // only allow in-app paths (never an external URL)
  return raw && raw.startsWith('/app') && !raw.startsWith('/app/onboarding') ? raw : '/app/home';
}

function OnboardingInner() {
  const router = useRouter();
  const params = useSearchParams();
  const { refreshProfile } = useStudent();
  const next = safeNext(params.get('next'));

  return (
    <ProfileCompletionForm
      nextPath="/app/home"
      onSaved={async () => {
        try { document.cookie = 'bl_profile_completed=true; path=/; max-age=2592000; SameSite=Lax'; } catch {}
        markProfileGateComplete();
        router.replace(next);
        void refreshProfile(); // in the background: do not keep the student waiting on a second round trip
        // profile done: ask to allow notifications (the popup mounts once the app shell is back)
        setTimeout(askForNotifications, 1200);
      }}
    />
  );
}

export default function OnboardingPage() {
  return (
    <Suspense fallback={<div className="h-[100dvh] flex items-center justify-center"><Loader2 className="w-8 h-8 animate-spin text-[#FF6B00]" /></div>}>
      <OnboardingInner />
    </Suspense>
  );
}
