"use client";
import * as React from "react";
import { QueryProvider } from "./QueryProvider";
import { ErrorBoundary } from "./ErrorBoundary";
import { AuthProvider } from "@/features/auth/providers/AuthProvider";
import { StudentProvider } from "@/features/student/providers/StudentProvider";
import { OnboardingProvider } from "@/features/student/providers/OnboardingProvider";
export function AppProvider({ children }: { children: React.ReactNode }) {
  React.useEffect(() => {
    // Skip in local dev (avoids stale caches and the dev error overlay); production still registers.
    if ('serviceWorker' in navigator && process.env.NODE_ENV === 'production') {
      navigator.serviceWorker.register('/sw.js').then(
        (registration) => {
          console.log('PWA Service Worker registered with scope: ', registration.scope);
        },
        (err) => {
          console.warn('PWA Service Worker registration failed: ', err);
        }
      );
    }
  }, []);

  return (
    <ErrorBoundary>
      <QueryProvider>
        <AuthProvider>
          <StudentProvider>
            <OnboardingProvider>
              {children}
            </OnboardingProvider>
          </StudentProvider>
        </AuthProvider>
      </QueryProvider>
    </ErrorBoundary>
  );
}