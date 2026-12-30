"use client";

import React, { useEffect, useState, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Download,
  Share,
  PlusSquare,
  Smartphone,
  CheckCircle2,
  ExternalLink,
  RotateCw,
  Sparkles,
  ArrowRight,
  Monitor,
  Loader2,
  Info,
  Bell,
} from "lucide-react";
import { APP_ROUTES } from "@/constants/routes";

type InstallState =
  | "checking" // Initial evaluation window while waiting for browser beforeinstallprompt
  | "ready" // beforeinstallprompt captured, ready for one-tap install
  | "prompt_active" // Native browser prompt dialog is currently visible to user
  | "accepted_pending" // User tapped "Install" on native prompt, awaiting appinstalled confirmation
  | "accepted_unconfirmed" // Prompt was accepted, but appinstalled didn't fire within timeout
  | "installed" // Verified installed via appinstalled event in this session
  | "already_installed" // Verified opened inside standalone display-mode on mount or previously installed
  | "dismissed" // User dismissed/cancelled the native prompt
  | "ios_guide" // iOS device detected (Safari / iOS Add to Home Screen)
  | "manual_guide"; // Non-iOS browser where beforeinstallprompt was not dispatched

interface PlatformInfo {
  isIOS: boolean;
  isAndroid: boolean;
  isDesktop: boolean;
  isChrome: boolean;
  isSafari: boolean;
  isEdge: boolean;
  isInApp: boolean;
  isStandalone: boolean;
}

// An install that "finishes" instantly is not believable (and on many Android skins the icon only appears several
// seconds after the browser reports success). Show real staged progress for at least this long before claiming success.
const MIN_INSTALL_DISPLAY_MS = 7500;
const INSTALL_STAGES = [
  "Preparing BLINTZY",
  "Installing the app",
  "Adding to your home screen",
  "Almost ready",
];

const WORKER_URL = process.env.NEXT_PUBLIC_WORKER_URL || "http://127.0.0.1:8787";
const DEFAULT_SOCIALS = { instagram: "https://www.instagram.com/theblintzy", linkedin: "https://www.linkedin.com/company/blintzy/" };

function InstagramIcon({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}
function LinkedinIcon({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9.75h4V21H3zM9.5 9.75h3.8v1.6h.06c.53-1 1.82-2.05 3.75-2.05 4 0 4.74 2.63 4.74 6.05V21h-4v-4.95c0-1.18-.02-2.7-1.65-2.7-1.65 0-1.9 1.29-1.9 2.62V21h-4z" />
    </svg>
  );
}

/** Small phone-screen drawings so iPhone users can see exactly what to tap. */
function IosStepArt({ step }: { step: number }) {
  const orange = "#FF6B00";
  return (
    <svg viewBox="0 0 240 150" className="w-full h-auto rounded-xl border border-gray-200 bg-white" role="img" aria-label={`iPhone step ${step + 1} illustration`}>
      {step === 0 && (
        <>
          <rect x="70" y="8" width="100" height="134" rx="14" fill="#f3f4f6" stroke="#d1d5db" />
          <rect x="78" y="18" width="84" height="88" rx="6" fill="#fff" stroke="#e5e7eb" />
          <rect x="86" y="28" width="68" height="8" rx="3" fill="#fed7aa" />
          <rect x="86" y="42" width="50" height="6" rx="3" fill="#e5e7eb" />
          <rect x="86" y="54" width="60" height="6" rx="3" fill="#e5e7eb" />
          <rect x="74" y="112" width="92" height="24" rx="8" fill="#e5e7eb" />
          <circle cx="90" cy="124" r="4" fill="#9ca3af" /><circle cx="106" cy="124" r="4" fill="#9ca3af" />
          <circle cx="144" cy="124" r="4" fill="#9ca3af" /><circle cx="158" cy="124" r="4" fill="#9ca3af" />
          <circle cx="125" cy="124" r="13" fill="none" stroke={orange} strokeWidth="3" />
          <path d="M125 131v-12m0 0-4 4m4-4 4 4M120 122h-3v8h16v-8h-3" fill="none" stroke={orange} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
      {step === 1 && (
        <>
          <rect x="70" y="8" width="100" height="134" rx="14" fill="#f3f4f6" stroke="#d1d5db" />
          <rect x="76" y="40" width="88" height="96" rx="10" fill="#fff" stroke="#e5e7eb" />
          {[52, 68, 84, 100].map((y) => (<g key={y}><rect x="84" y={y} width="72" height="10" rx="3" fill="#e5e7eb" /></g>))}
          <path d="M120 128v-22m0 0-6 6m6-6 6 6" fill="none" stroke={orange} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <text x="120" y="32" textAnchor="middle" fontSize="9" fill="#6b7280">Swipe up in the menu</text>
        </>
      )}
      {step === 2 && (
        <>
          <rect x="70" y="8" width="100" height="134" rx="14" fill="#f3f4f6" stroke="#d1d5db" />
          <rect x="76" y="28" width="88" height="108" rx="10" fill="#fff" stroke="#e5e7eb" />
          <rect x="84" y="38" width="72" height="12" rx="3" fill="#e5e7eb" />
          <rect x="84" y="56" width="72" height="12" rx="3" fill="#e5e7eb" />
          <rect x="82" y="76" width="76" height="20" rx="5" fill="#fff7ed" stroke={orange} strokeWidth="2" />
          <text x="90" y="90" fontSize="8.5" fontWeight="700" fill="#111827">Add to Home Screen</text>
          <rect x="143" y="80" width="10" height="10" rx="2" fill="none" stroke={orange} strokeWidth="1.8" />
          <path d="M148 82v6M145 85h6" stroke={orange} strokeWidth="1.8" strokeLinecap="round" />
          <rect x="84" y="102" width="72" height="12" rx="3" fill="#e5e7eb" />
        </>
      )}
      {step === 3 && (
        <>
          <rect x="70" y="8" width="100" height="134" rx="14" fill="#f3f4f6" stroke="#d1d5db" />
          <rect x="76" y="18" width="88" height="118" rx="10" fill="#fff" stroke="#e5e7eb" />
          <text x="84" y="34" fontSize="8" fill="#6b7280">Cancel</text>
          <rect x="142" y="25" width="18" height="12" rx="6" fill={orange} />
          <text x="151" y="34" textAnchor="middle" fontSize="8" fontWeight="700" fill="#fff">Add</text>
          <rect x="84" y="50" width="26" height="26" rx="7" fill={orange} />
          <text x="97" y="67" textAnchor="middle" fontSize="7" fontWeight="800" fill="#fff">BLINTZY</text>
          <text x="116" y="62" fontSize="8" fontWeight="700" fill="#111827">BLINTZY</text>
          <text x="116" y="72" fontSize="6" fill="#9ca3af">app.blintzy.com</text>
          <circle cx="151" cy="30" r="12" fill="none" stroke={orange} strokeWidth="2.5" />
        </>
      )}
    </svg>
  );
}

export default function InstallPage() {
  const [social, setSocial] = useState<{ instagram: string; linkedin: string }>(DEFAULT_SOCIALS);
  const [manualHint, setManualHint] = useState(false);
  useEffect(() => {
    let off = false;
    fetch(`${WORKER_URL}/api/platform/status`)
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        const l = j?.data?.social_links;
        if (off || !l) return;
        const ok = (u: string | undefined, host: string) => { try { const x = new URL(String(u)); return x.protocol === "https:" && x.hostname.includes(host) ? x.origin + x.pathname : null; } catch { return null; } };
        setSocial({ instagram: ok(l.instagram, "instagram.com") || DEFAULT_SOCIALS.instagram, linkedin: ok(l.linkedin, "linkedin.com") || DEFAULT_SOCIALS.linkedin });
      })
      .catch(() => {});
    return () => { off = true; };
  }, []);

  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [installState, setInstallState] = useState<InstallState>("checking");
  const [platform, setPlatform] = useState<PlatformInfo>({
    isIOS: false,
    isAndroid: false,
    isDesktop: false,
    isChrome: false,
    isSafari: false,
    isEdge: false,
    isInApp: false,
    isStandalone: false,
  });

  const checkingTimerRef = useRef<NodeJS.Timeout | null>(null);
  const pendingTimerRef = useRef<NodeJS.Timeout | null>(null);
  const finishTimerRef = useRef<NodeJS.Timeout | null>(null);
  const installStartedAtRef = useRef<number | null>(null);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [iosAdded, setIosAdded] = useState(false);

  // Drives the staged progress UI while the install is running
  useEffect(() => {
    if (installState !== "accepted_pending") return;
    const tick = setInterval(() => {
      if (installStartedAtRef.current) setElapsedMs(Date.now() - installStartedAtRef.current);
    }, 250);
    return () => clearInterval(tick);
  }, [installState]);

  // Only move to the "installed" screen once the minimum progress time has passed
  const finishInstallWhenReady = () => {
    const startedAt = installStartedAtRef.current ?? Date.now();
    installStartedAtRef.current = startedAt;
    const remaining = Math.max(0, MIN_INSTALL_DISPLAY_MS - (Date.now() - startedAt));
    if (finishTimerRef.current) clearTimeout(finishTimerRef.current);
    finishTimerRef.current = setTimeout(() => setInstallState("installed"), remaining);
  };

  useEffect(() => {
    // 1. Detect platform characteristics
    const ua = typeof window !== "undefined" ? window.navigator.userAgent || "" : "";
    const previewIOS = process.env.NODE_ENV !== "production" && new URLSearchParams(window.location.search).get("platform") === "ios";
    const isIOSDevice =
      previewIOS ||
      /iPad|iPhone|iPod/.test(ua) ||
      (ua.includes("Mac") && typeof navigator !== "undefined" && navigator.maxTouchPoints > 1);
    const isAndroidDevice = /Android/i.test(ua);
    const isEdgeBrowser = /Edg\//i.test(ua);
    const isChromeBrowser = /Chrome|CriOS/i.test(ua) && !isEdgeBrowser;
    const isSafariBrowser = /Safari/i.test(ua) && !isChromeBrowser && !isEdgeBrowser;
    // On iPhone, real browsers always say "Safari" in their identity; the mini browsers inside WhatsApp, Instagram, Gmail etc. do not
    const isInAppBrowser = /FBAN|FBAV|FB_IAB|Instagram|Line\/|WhatsApp|Snapchat|Twitter|LinkedIn|GSA\/|MicroMessenger|Telegram/i.test(ua) || (isIOSDevice && !/Safari/i.test(ua));

    const isStandaloneMode =
      typeof window !== "undefined" &&
      (window.matchMedia("(display-mode: standalone)").matches ||
        window.matchMedia("(display-mode: fullscreen)").matches ||
        window.matchMedia("(display-mode: minimal-ui)").matches ||
        (window.navigator as any).standalone === true ||
        (typeof document !== "undefined" && document.referrer.includes("android-app://")));

    const currentPlatform: PlatformInfo = {
      isIOS: isIOSDevice,
      isAndroid: isAndroidDevice,
      isDesktop: !isIOSDevice && !isAndroidDevice,
      isChrome: isChromeBrowser,
      isSafari: isSafariBrowser,
      isEdge: isEdgeBrowser,
      isInApp: isInAppBrowser,
      isStandalone: isStandaloneMode,
    };
    setPlatform(currentPlatform);

    // 2. If already running in standalone mode, mark as already installed immediately
    if (isStandaloneMode) {
      setInstallState("already_installed");
      return;
    }

    // 3. Check if getInstalledRelatedApps confirms prior installation (Chromium 84+)
    if (typeof navigator !== "undefined" && "getInstalledRelatedApps" in navigator) {
      (navigator as any)
        .getInstalledRelatedApps()
        .then((apps: any[]) => {
          if (Array.isArray(apps) && apps.length > 0) {
            setInstallState("already_installed");
          }
        })
        .catch(() => {});
    }

    const wasPreviouslyInstalled =
      typeof window !== "undefined" &&
      window.localStorage.getItem("blintzy_installed") === "true";

    // 4. Listen for dynamic display-mode transitions
    const mql = window.matchMedia("(display-mode: standalone)");
    const handleDisplayChange = (e: MediaQueryListEvent) => {
      if (e.matches) {
        setInstallState("installed");
      }
    };
    mql.addEventListener("change", handleDisplayChange);

    // 5. Handle iOS device detection
    if (isIOSDevice) {
      setInstallState("ios_guide");
      return;
    }

    // 6. Listen for Chromium beforeinstallprompt
    const handleBeforeInstallPrompt = (e: Event) => {
      // Prevent browser default mini-infobar on mobile
      e.preventDefault();
      // Stash the event so user can trigger it on demand
      setDeferredPrompt(e);

      // Clear any waiting timer since the prompt is ready
      if (checkingTimerRef.current) {
        clearTimeout(checkingTimerRef.current);
        checkingTimerRef.current = null;
      }

      // Elevate state to ready if currently checking, manual_guide or dismissed
      setInstallState((prev) => {
        if (prev === "checking" || prev === "manual_guide" || prev === "dismissed") {
          return "ready";
        }
        return prev;
      });
    };

    // 7. Listen for appinstalled confirmation
    const handleAppInstalled = () => {
      if (pendingTimerRef.current) {
        clearTimeout(pendingTimerRef.current);
        pendingTimerRef.current = null;
      }
      try {
        localStorage.setItem("blintzy_installed", "true");
      } catch (e) {}
      setDeferredPrompt(null);
      // Browser says it's installed — keep showing real progress until the icon has had time to land
      setInstallState((prev) => (prev === "installed" ? prev : "accepted_pending"));
      finishInstallWhenReady();
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);

    // 8. Non-blocking evaluation window (3.2 seconds):
    // If beforeinstallprompt hasn't fired after this time, don't leave users in an infinite spinner.
    // If user previously completed install, transition to already_installed; otherwise show manual steps.
    checkingTimerRef.current = setTimeout(() => {
      setInstallState((prev) => {
        if (prev === "checking") {
          if (wasPreviouslyInstalled) {
            return "already_installed";
          }
          return "manual_guide";
        }
        return prev;
      });
    }, 3200);

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
      window.removeEventListener("appinstalled", handleAppInstalled);
      mql.removeEventListener("change", handleDisplayChange);
      if (checkingTimerRef.current) clearTimeout(checkingTimerRef.current);
      if (pendingTimerRef.current) clearTimeout(pendingTimerRef.current);
      if (finishTimerRef.current) clearTimeout(finishTimerRef.current);
    };
  }, []);

  // Trigger native installation prompt when ready
  const handleInstallClick = async () => {
    if (!deferredPrompt) return;

    setInstallState("prompt_active");
    try {
      await deferredPrompt.prompt();
      const choiceResult = await deferredPrompt.userChoice;

      if (choiceResult && choiceResult.outcome === "accepted") {
        // NOTE: do not persist "installed" yet — only the browser's appinstalled event confirms it
        setDeferredPrompt(null);
        installStartedAtRef.current = Date.now();
        setElapsedMs(0);
        setInstallState("accepted_pending");

        // The browser's native installation process is now running.
        // We listen for the genuine 'appinstalled' event.
        // If the browser accepts but appinstalled does not fire within 6 seconds,
        // transition to accepted_unconfirmed to inform the user to check their home screen.
        pendingTimerRef.current = setTimeout(() => {
          setInstallState((prev) => {
            if (prev === "accepted_pending") {
              return "accepted_unconfirmed";
            }
            return prev;
          });
        }, 15000);
      } else {
        // User dismissed the native dialog
        setDeferredPrompt(null);
        setInstallState("dismissed");
      }
    } catch (err) {
      console.error("Install prompt error:", err);
      setDeferredPrompt(null);
      setInstallState("manual_guide");
    }
  };

  // Allow users to re-check if they feel their browser is ready
  const handleCheckAgain = () => {
    if (deferredPrompt) {
      setInstallState("ready");
      return;
    }
    setInstallState("checking");
    if (checkingTimerRef.current) clearTimeout(checkingTimerRef.current);
    checkingTimerRef.current = setTimeout(() => {
      setInstallState((prev) => (prev === "checking" ? "manual_guide" : prev));
    }, 3200);
  };

  return (
    <main className="min-h-screen bg-background flex flex-col items-center justify-between p-4 sm:p-6 text-center select-none">
      {/* Top spacing & container */}
      <div className="w-full max-w-md mx-auto flex flex-col items-center pt-4 sm:pt-8 pb-10">
        
        {/* BLINTZY Logo */}
        <div className="w-24 h-24 sm:w-28 sm:h-28 bg-white rounded-3xl shadow-md flex items-center justify-center mb-6 border border-border/80 p-3 relative overflow-hidden transition-transform duration-300 hover:scale-105">
          <Image
            src="/icon-192x192.png"
            alt="BLINTZY Logo"
            width={112}
            height={112}
            priority
            className="w-full h-full object-contain rounded-2xl"
          />
        </div>

        {/* Dynamic Headings and Supporting Text */}
        {installState === "accepted_pending" ? (
          <>
            <h1 className="text-2xl sm:text-3xl font-black text-foreground mb-2 tracking-tight">
              Installing BLINTZY…
            </h1>
            <p className="text-muted-foreground mb-8 text-sm sm:text-base font-medium max-w-xs">
              Please keep this page open. It only takes a few seconds.
            </p>
          </>
        ) : installState === "accepted_unconfirmed" ? (
          <>
            <h1 className="text-2xl sm:text-3xl font-black text-foreground mb-2 tracking-tight">
              One last step 📲
            </h1>
            <p className="text-muted-foreground mb-8 text-sm sm:text-base font-medium max-w-xs">
              Please check your home screen near your apps, and check your notifications to find BLINTZY.
            </p>
          </>
        ) : installState === "installed" || installState === "already_installed" ? (
          <>
            <h1 className="text-2xl sm:text-3xl font-black text-foreground mb-2 tracking-tight">
              {installState === "installed" ? "BLINTZY is installed! 🎉" : "BLINTZY is already installed ✅"}
            </h1>
            <p className="text-muted-foreground mb-8 text-sm sm:text-base font-medium max-w-xs">
              Check your <strong>home screen, near your apps</strong> (or your app drawer) and open BLINTZY from there.
            </p>
          </>
        ) : (
          <>
            <h1 className="text-2xl sm:text-3xl font-black text-foreground mb-2 tracking-tight">
              Install BLINTZY
            </h1>
            <p className="text-muted-foreground mb-8 text-sm sm:text-base font-medium max-w-xs">
              Your campus print partner, right from your Home Screen.
            </p>
          </>
        )}

        {/* Dynamic State Cards & Actions */}
        <div className="w-full">
          
          {/* STATE: Installed / Already Installed */}
          {(installState === "installed" || installState === "already_installed") && (
            <div className="bg-white border border-border/80 rounded-3xl p-6 sm:p-7 flex flex-col items-center shadow-sm w-full text-center">
              <div className="w-14 h-14 rounded-2xl bg-orange-50 border border-orange-100 flex items-center justify-center text-[#FF6B00] mb-4">
                <CheckCircle2 className="w-8 h-8 text-[#FF6B00]" strokeWidth={2.5} />
              </div>
              <h2 className="text-xl font-bold text-gray-900 mb-1">
                {installState === "installed" ? "Installation complete" : "Already installed"}
              </h2>
              <p className="text-gray-600 text-xs sm:text-sm font-medium mb-5 max-w-xs leading-relaxed">
                {installState === "installed"
                  ? "BLINTZY has been added. Check your home screen near your other apps — the icon can take a few seconds to appear."
                  : "You can open BLINTZY straight from your home screen or app drawer."}
              </p>

              <div className="w-full bg-gray-50/90 border border-gray-200/80 rounded-2xl p-4 text-left text-xs sm:text-sm space-y-3.5 mb-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">What to do next</p>
                {[
                  { n: 1, title: "Open BLINTZY", body: "Tap the orange BLINTZY icon on your home screen or in your app drawer." },
                  { n: 2, title: "Continue with Google", body: "Sign in with your Google account — no password needed." },
                  { n: 3, title: "Complete your profile", body: "Add your roll number and class details so orders reach you." },
                ].map((step) => (
                  <div key={step.n} className="flex items-start gap-3">
                    <div className="w-6 h-6 rounded-full bg-[#FF6B00] text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                      {step.n}
                    </div>
                    <span className="leading-relaxed text-gray-900">
                      <strong className="font-semibold text-gray-950 block">{step.title}</strong>
                      <span className="text-gray-600">{step.body}</span>
                    </span>
                  </div>
                ))}
              </div>

              <div className="w-full flex items-start gap-2.5 p-3 bg-orange-50/70 border border-orange-200/60 rounded-xl text-left">
                <Bell className="w-4 h-4 text-[#FF6B00] shrink-0 mt-0.5" />
                <p className="text-xs text-gray-800 font-medium leading-relaxed">
                  Can&apos;t see it yet? Wait a few seconds, then check your app drawer and notification panel.
                </p>
              </div>

              <button
                onClick={() => setInstallState("manual_guide")}
                className="mt-4 text-[11px] sm:text-xs font-semibold text-gray-400 hover:text-gray-700 underline underline-offset-4 cursor-pointer transition-colors"
              >
                Not seeing BLINTZY? View manual install steps
              </button>
            </div>
          )}

          {/* STATE: Accepted Pending — real staged progress (never claims success early) */}
          {installState === "accepted_pending" && (() => {
            const pct = Math.min(95, Math.round((elapsedMs / MIN_INSTALL_DISPLAY_MS) * 100));
            const stage = Math.min(INSTALL_STAGES.length - 1, Math.floor((elapsedMs / MIN_INSTALL_DISPLAY_MS) * INSTALL_STAGES.length));
            return (
              <div className="bg-card border border-border rounded-2xl p-6 flex flex-col items-center shadow-sm w-full" role="status" aria-live="polite">
                <div className="w-12 h-12 rounded-2xl bg-orange-50 border border-orange-100 flex items-center justify-center mb-4">
                  <Loader2 className="w-6 h-6 animate-spin text-primary" />
                </div>

                <div className="w-full bg-orange-100/70 h-2 rounded-full overflow-hidden my-2">
                  <div className="h-full bg-primary rounded-full transition-all duration-300 ease-out" style={{ width: `${Math.max(pct, 6)}%` }} />
                </div>
                <p className="text-[11px] font-semibold text-muted-foreground self-end mb-4">{Math.max(pct, 6)}%</p>

                <ul className="w-full space-y-2.5 text-left">
                  {INSTALL_STAGES.map((label, i) => (
                    <li key={label} className={`flex items-center gap-2.5 text-sm font-medium ${i <= stage ? "text-foreground" : "text-muted-foreground/60"}`}>
                      {i < stage ? (
                        <CheckCircle2 className="w-4 h-4 text-[#FF6B00] shrink-0" />
                      ) : i === stage ? (
                        <Loader2 className="w-4 h-4 animate-spin text-primary shrink-0" />
                      ) : (
                        <span className="w-4 h-4 rounded-full border border-border shrink-0" />
                      )}
                      <span>{label}</span>
                    </li>
                  ))}
                </ul>

                <p className="text-xs text-muted-foreground text-center mt-5 max-w-xs">
                  Don&apos;t close this page. We&apos;ll tell you as soon as BLINTZY is ready on your home screen.
                </p>
              </div>
            );
          })()}

          {/* STATE: Accepted Unconfirmed (Prompt accepted, but browser event didn't confirm) */}
          {installState === "accepted_unconfirmed" && (
            <div className="bg-card border border-border rounded-2xl p-6 flex flex-col items-center shadow-sm text-center">
              <div className="w-12 h-12 rounded-2xl bg-orange-50 border border-orange-100 flex items-center justify-center text-primary mb-3">
                <Smartphone className="w-6 h-6" />
              </div>
              <h2 className="text-base font-bold text-foreground mb-1">
                Check Your Home Screen &amp; Notifications
              </h2>
              <p className="text-xs sm:text-sm text-muted-foreground mb-6 max-w-xs">
                Installation may take a moment. Please check your home screen near your apps and check your notifications for BLINTZY.
              </p>

              <div className="w-full space-y-3">
                <Link
                  href={APP_ROUTES.HOME}
                  id="continue-browser-unconfirmed"
                  className="w-full bg-primary text-primary-foreground font-bold py-3.5 px-4 rounded-xl shadow-md shadow-primary/20 flex items-center justify-center gap-2 text-sm uppercase tracking-wide transition-all active:scale-[0.98]"
                >
                  <span>Continue in Browser</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <p className="text-[11px] text-muted-foreground">
                  Opens the web version in your current browser tab.
                </p>
              </div>
            </div>
          )}

          {/* STATE: Ready to Install (beforeinstallprompt captured) */}
          {installState === "ready" && (
            <div className="flex flex-col items-center w-full">
              <button
                id="install-primary-button"
                onClick={handleInstallClick}
                className="w-full bg-primary hover:bg-[#E56000] text-primary-foreground font-extrabold py-4 px-6 rounded-2xl shadow-lg shadow-primary/25 flex items-center justify-center gap-2.5 text-base uppercase tracking-wider transition-all duration-200 active:scale-[0.98] cursor-pointer"
              >
                <Download className="w-5 h-5 stroke-[2.5]" />
                <span>Install BLINTZY</span>
              </button>
              <p className="text-[11px] font-medium text-muted-foreground mt-3">
                Fast one-tap access • Zero storage hassle • Works offline
              </p>
            </div>
          )}

          {/* STATE: Checking Availability (Initial evaluation window) */}
          {installState === "checking" && (
            <div className="bg-card border border-border/80 rounded-2xl p-5 flex flex-col items-center shadow-xs">
              <div className="flex items-center gap-3 mb-2">
                <Loader2 className="w-4 h-4 animate-spin text-primary" />
                <span className="text-sm font-semibold text-foreground">
                  Checking installation readiness...
                </span>
              </div>
              <p className="text-xs text-muted-foreground text-center">
                Preparing one-tap install for your browser.
              </p>
            </div>
          )}

          {/* STATE: Prompt Active (User is currently seeing browser native prompt) */}
          {installState === "prompt_active" && (
            <div className="bg-card border border-border rounded-2xl p-5 flex flex-col items-center shadow-xs">
              <Loader2 className="w-6 h-6 animate-spin text-primary mb-2" />
              <p className="text-sm font-semibold text-foreground">
                Confirming with your browser...
              </p>
              <p className="text-xs text-muted-foreground mt-1 text-center">
                Please respond to the install prompt on your screen.
              </p>
            </div>
          )}

          {/* STATE: Prompt Dismissed */}
          {installState === "dismissed" && (
            <div className="bg-card border border-border rounded-2xl p-6 flex flex-col items-center shadow-xs text-center">
              <div className="w-10 h-10 rounded-xl bg-secondary flex items-center justify-center text-muted-foreground mb-3">
                <Info className="w-5 h-5" />
              </div>
              <h2 className="text-sm font-bold text-foreground mb-1">
                Installation Paused
              </h2>
              <p className="text-xs text-muted-foreground mb-5 max-w-xs">
                You closed the prompt without installing. You can try again or continue using BLINTZY directly in your browser.
              </p>
              <div className="flex items-center gap-3 w-full">
                <button
                  id="check-again-button"
                  onClick={handleCheckAgain}
                  className="flex-1 bg-secondary hover:bg-secondary/80 text-foreground font-semibold py-2.5 px-3 rounded-xl text-xs flex items-center justify-center gap-1.5 transition-colors"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                  <span>Try Again</span>
                </button>
                <Link
                  href={APP_ROUTES.HOME}
                  id="continue-browser-dismissed"
                  className="flex-1 bg-primary text-primary-foreground font-semibold py-2.5 px-3 rounded-xl text-xs flex items-center justify-center gap-1 shadow-xs"
                >
                  <span>Use Browser</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          )}

          {/* STATE: iOS Safari Guide */}
          {installState === "ios_guide" && (
            <div className="bg-card border border-border rounded-2xl p-5 sm:p-6 text-left shadow-sm">
              {iosAdded ? (
                <div className="flex flex-col items-center text-center">
                  <div className="w-14 h-14 rounded-2xl bg-orange-50 border border-orange-100 flex items-center justify-center mb-4">
                    <CheckCircle2 className="w-8 h-8 text-[#FF6B00]" strokeWidth={2.5} />
                  </div>
                  <h2 className="text-lg font-bold text-foreground mb-1">Great! Now open BLINTZY</h2>
                  <p className="text-sm text-muted-foreground mb-5 max-w-xs">
                    Go to your iPhone <strong>Home Screen</strong> and tap the orange <strong>BLINTZY</strong> icon.
                  </p>
                  <ol className="w-full space-y-3 text-sm text-left bg-gray-50 border border-gray-200/80 rounded-2xl p-4">
                    <li className="flex gap-3"><span className="w-6 h-6 rounded-full bg-[#FF6B00] text-white text-xs font-bold flex items-center justify-center shrink-0">1</span><span><strong>Continue with Google</strong> to sign in</span></li>
                    <li className="flex gap-3"><span className="w-6 h-6 rounded-full bg-[#FF6B00] text-white text-xs font-bold flex items-center justify-center shrink-0">2</span><span><strong>Complete your profile</strong> (roll number &amp; class)</span></li>
                  </ol>
                  <button onClick={() => setIosAdded(false)} className="mt-4 text-xs font-semibold text-muted-foreground underline underline-offset-4">
                    Back to the steps
                  </button>
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-2 mb-1">
                    <Smartphone className="w-5 h-5 text-primary" />
                    <h2 className="text-base font-bold text-foreground">Install on iPhone / iPad</h2>
                  </div>
                  <p className="text-xs text-muted-foreground mb-4">
                    Apple doesn&apos;t allow a one-tap install button, so follow these 4 quick steps (about 15 seconds). It must be done in <strong>Safari</strong>.
                  </p>

                  {(platform.isInApp || !platform.isSafari) && (
                    <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 mb-4 text-xs text-amber-900 font-medium">
                      <strong>Use Safari:</strong> this works best in <strong>Safari</strong>.{" "}
                      {platform.isInApp
                        ? "Tap the ••• menu and choose “Open in Safari”, or use the buttons below."
                        : "If you don’t see “Add to Home Screen”, copy this link and open it in Safari."}
                      <div className="mt-2 grid grid-cols-2 gap-2">
                        <a href={typeof window !== "undefined" ? window.location.href.replace(/^https?:\/\//, "x-safari-https://") : "#"} className="rounded-lg bg-[#FF6B00] py-2 text-center text-xs font-black text-white">Open in Safari</a>
                        <button type="button" onClick={() => { try { navigator.clipboard.writeText(window.location.href); } catch {} }} className="rounded-lg border border-amber-300 bg-white py-2 text-xs font-black text-amber-900">Copy link</button>
                      </div>
                    </div>
                  )}

                  <ol className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-sm font-medium text-foreground">
                    {[
                      { icon: <Share className="w-5 h-5 text-primary" />, title: "Tap the Share button", body: "Square with an up arrow, in Safari’s bottom bar." },
                      { icon: <ArrowRight className="w-5 h-5 text-primary rotate-90" />, title: "Scroll down the menu", body: "Swipe up inside the Share sheet." },
                      { icon: <PlusSquare className="w-5 h-5 text-primary" />, title: "Tap “Add to Home Screen”", body: "Look for the + in a square." },
                      { icon: <Sparkles className="w-5 h-5 text-primary" />, title: "Tap “Add”", body: "Top-right. BLINTZY appears on your Home Screen." },
                    ].map((step, i) => (
                      <li key={step.title} className={`flex flex-col rounded-2xl p-2.5 border-2 ${i === 0 ? "bg-orange-50 border-[#FF6B00] shadow-md shadow-orange-200/60" : "bg-gray-50 border-gray-200/70"}`}>
                        {i === 0 && <span className="self-start mb-1.5 text-[9px] font-black uppercase tracking-wider bg-[#FF6B00] text-white rounded-full px-2 py-0.5">Start here</span>}
                        <IosStepArt step={i} />
                        <div className="flex items-start gap-2 mt-2">
                          <span className="w-6 h-6 rounded-full bg-[#FF6B00] text-white text-xs font-black flex items-center justify-center shrink-0">{i + 1}</span>
                          <div className="min-w-0">
                            <span className="font-extrabold text-foreground text-[13px] leading-tight block">{step.title}</span>
                            <span className="text-muted-foreground text-[11px] leading-snug block mt-1">{step.body}</span>
                          </div>
                        </div>
                      </li>
                    ))}
                  </ol>

                  <button
                    onClick={() => setIosAdded(true)}
                    className="mt-5 w-full bg-primary text-primary-foreground font-bold py-3.5 px-4 rounded-xl shadow-md shadow-primary/20 text-sm active:scale-[0.98] transition-all"
                  >
                    I&apos;ve added it — what next?
                  </button>
                </>
              )}
            </div>
          )}

          {/* STATE: Manual Installation Guide (Fallback for unsupported/delayed beforeinstallprompt) */}
          {installState === "manual_guide" && (
            <div className="bg-card border border-border rounded-2xl p-6 text-left shadow-sm">
              
              <button
                id="install-primary-button"
                onClick={() => { if (deferredPrompt) handleInstallClick(); else { setManualHint(true); handleCheckAgain(); } }}
                className="w-full mb-4 bg-primary hover:bg-[#E56000] text-primary-foreground font-extrabold py-4 px-6 rounded-2xl shadow-lg shadow-primary/25 flex items-center justify-center gap-2.5 text-base uppercase tracking-wider transition-all active:scale-[0.98] cursor-pointer"
              >
                <Download className="w-5 h-5 stroke-[2.5]" />
                <span>Install BLINTZY</span>
              </button>
              {manualHint && (
                <p className="mb-4 text-xs font-semibold text-amber-900 bg-amber-50 border border-amber-200 rounded-xl p-3">
                  Your browser doesn&apos;t show the one-tap prompt right now. Follow the 3 short steps below — it takes 10 seconds.
                </p>
              )}

              <div className="flex items-center gap-2 mb-3">
                {platform.isDesktop ? (
                  <Monitor className="w-5 h-5 text-primary" />
                ) : (
                  <Smartphone className="w-5 h-5 text-primary" />
                )}
                <h2 className="text-base font-bold text-foreground">
                  Manual Installation Steps
                </h2>
              </div>

              {platform.isInApp ? (
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 mb-4 text-xs text-amber-900 font-medium">
                  In-app browsers don&apos;t support direct installs. Tap the menu (<strong>⋮</strong> or <strong>⋯</strong>) and choose <strong>Open in Chrome / Safari</strong>.
                </div>
              ) : platform.isDesktop ? (
                <div className="space-y-3 text-xs sm:text-sm text-foreground">
                  <p className="text-muted-foreground">
                    To install BLINTZY on desktop Chrome or Edge:
                  </p>
                  <ol className="list-decimal list-inside space-y-2 text-xs font-medium">
                    <li>Look for the <strong>Install icon</strong> in your browser&apos;s address bar.</li>
                    <li>Or click the <strong>three dots (⋮)</strong> menu in the top right.</li>
                    <li>Select <strong>Install BLINTZY</strong> and confirm.</li>
                  </ol>
                </div>
              ) : (
                <div className="space-y-3 text-xs sm:text-sm text-foreground">
                  <p className="text-muted-foreground">
                    To install BLINTZY on your Android device:
                  </p>
                  <ol className="grid grid-cols-3 gap-2 text-xs font-medium">
                    {[
                      ["Tap the three dots", "⋮ in your browser’s top-right corner."],
                      ["Choose Install app", "Or “Add to Home screen”."],
                      ["Confirm", "BLINTZY lands on your phone."],
                    ].map(([t, d], i) => (
                      <li key={t} className={`rounded-2xl p-2.5 border-2 ${i === 0 ? "bg-orange-50 border-[#FF6B00]" : "bg-gray-50 border-gray-200/70"}`}>
                        {i === 0 && <span className="inline-block mb-1 text-[9px] font-black uppercase tracking-wider bg-[#FF6B00] text-white rounded-full px-2 py-0.5">Start here</span>}
                        <span className="w-6 h-6 mb-1.5 rounded-full bg-[#FF6B00] text-white text-xs font-black flex items-center justify-center">{i + 1}</span>
                        <span className="font-extrabold block leading-tight">{t}</span>
                        <span className="text-muted-foreground text-[11px] block mt-1 leading-snug">{d}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              )}

              {/* Prominent notification if already installed */}
              <div className="bg-orange-50/90 border border-orange-200/90 rounded-2xl p-4 mt-5 mb-0 text-left shadow-xs">
                <div className="flex items-center gap-2 text-primary font-bold text-xs sm:text-sm mb-1.5">
                  <Smartphone className="w-4 h-4 text-primary shrink-0" />
                  <span>Already installed BLINTZY?</span>
                </div>
                <p className="text-xs text-foreground/90 font-medium leading-relaxed">
                  Please check your <strong>home screen near your apps</strong> or in your app drawer, and check your <strong>notifications</strong>.
                </p>
                <div className="mt-3 flex items-center gap-2.5">
                  <button
                    onClick={() => setInstallState("already_installed")}
                    className="text-xs font-bold text-primary underline underline-offset-2 hover:text-orange-700 cursor-pointer"
                  >
                    View installed confirmation →
                  </button>
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-border flex items-center justify-between">
                <button
                  id="check-again-manual-button"
                  onClick={handleCheckAgain}
                  className="text-xs font-semibold text-primary hover:underline flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                  <span>Check availability again</span>
                </button>

                <Link
                  href={APP_ROUTES.HOME}
                  id="continue-browser-manual-link"
                  className="text-xs font-bold text-muted-foreground hover:text-foreground"
                >
                  Continue in browser →
                </Link>
              </div>
            </div>
          )}

        </div>

        {installState !== "installed" && installState !== "already_installed" && (
          <section aria-label="Follow BLINTZY" className="mt-6 w-full">
            <p className="text-[11px] uppercase tracking-wider font-extrabold text-muted-foreground">Stay connected</p>
            <h2 className="text-lg font-black text-foreground mt-0.5 mb-3">Follow BLINTZY</h2>
            <div className="grid grid-cols-1 gap-3">
              <a href={social.instagram} target="_blank" rel="noopener noreferrer" id="follow-instagram"
                className="group relative overflow-hidden flex items-center gap-4 rounded-3xl p-5 text-left text-white shadow-lg shadow-pink-500/20 bg-gradient-to-br from-[#F58529] via-[#DD2A7B] to-[#8134AF] transition-transform active:scale-[0.98] hover:-translate-y-0.5">
                <span className="w-14 h-14 shrink-0 rounded-2xl bg-white/20 backdrop-blur flex items-center justify-center"><InstagramIcon className="w-8 h-8" /></span>
                <span className="min-w-0 flex-1">
                  <span className="block text-lg font-extrabold leading-tight">Instagram</span>
                  <span className="block text-xs font-medium text-white/85">@theblintzy · updates &amp; offers</span>
                </span>
                <ArrowRight className="w-5 h-5 shrink-0 transition-transform group-hover:translate-x-1" />
              </a>
              <a href={social.linkedin} target="_blank" rel="noopener noreferrer" id="follow-linkedin"
                className="group relative overflow-hidden flex items-center gap-4 rounded-3xl p-5 text-left text-white shadow-lg shadow-blue-600/20 bg-gradient-to-br from-[#0A66C2] to-[#004182] transition-transform active:scale-[0.98] hover:-translate-y-0.5">
                <span className="w-14 h-14 shrink-0 rounded-2xl bg-white/20 backdrop-blur flex items-center justify-center"><LinkedinIcon className="w-7 h-7" /></span>
                <span className="min-w-0 flex-1">
                  <span className="block text-lg font-extrabold leading-tight">LinkedIn</span>
                  <span className="block text-xs font-medium text-white/85">BLINTZY · our story &amp; team</span>
                </span>
                <ArrowRight className="w-5 h-5 shrink-0 transition-transform group-hover:translate-x-1" />
              </a>
            </div>
          </section>
        )}

        {/* Student-Focused Benefits Section */}
        {installState !== "installed" && installState !== "already_installed" && (
        <section
          aria-labelledby="student-benefits-title"
          className="mt-8 w-full pt-8 border-t border-border/80"
        >
          <div className="text-center mb-5">
            <h2 id="student-benefits-title" className="text-[11px] uppercase tracking-wider font-extrabold text-muted-foreground">
              Explore BLINTZY
            </h2>
            <p className="text-sm font-bold text-foreground mt-0.5">
              One campus. A smarter way to get things done.
            </p>
          </div>

          {/* 3 Concise Benefit Cards */}
          <div className="grid grid-cols-3 gap-2.5 sm:gap-3 w-full">
            <div className="bg-card border border-border/70 rounded-2xl p-3 flex flex-col items-center text-center shadow-xs">
              <span className="text-xl mb-1.5" role="img" aria-label="Manuals">
                📄
              </span>
              <span className="text-xs font-bold text-foreground leading-tight">
                Manuals &amp; Hall Tickets
              </span>
              <span className="text-[10px] text-muted-foreground mt-1 leading-tight">
                Instant syllabus &amp; admit cards
              </span>
            </div>

            <div className="bg-card border border-border/70 rounded-2xl p-3 flex flex-col items-center text-center shadow-xs">
              <span className="text-xl mb-1.5" role="img" aria-label="Printing">
                ⚡
              </span>
              <span className="text-xs font-bold text-foreground leading-tight">
                Simpler Campus Printing
              </span>
              <span className="text-[10px] text-muted-foreground mt-1 leading-tight">
                Order ahead &amp; collect
              </span>
            </div>

            <div className="bg-card border border-border/70 rounded-2xl p-3 flex flex-col items-center text-center shadow-xs">
              <span className="text-xl mb-1.5" role="img" aria-label="RCE">
                🧡
              </span>
              <span className="text-xs font-bold text-foreground leading-tight">
                Built for RCE Students
              </span>
              <span className="text-[10px] text-muted-foreground mt-1 leading-tight">
                Tailored for your campus
              </span>
            </div>
          </div>

          <p className="text-center text-xs text-muted-foreground mt-4 font-medium">
            Your BLINTZY campus journey starts here.
          </p>

          {/* Subtle Ambassador Link (Accurate, Restrained, No Unrealistic Promises) */}
          <div className="mt-5 pt-4 border-t border-border/60 text-center">
            <p className="text-xs text-muted-foreground">
              Interested in campus leadership?{" "}
              <Link
                href={APP_ROUTES.AMBASSADOR}
                id="ambassador-link"
                className="text-primary font-bold hover:underline underline-offset-2 inline-flex items-center gap-1"
              >
                <span>Campus Ambassador Programme</span>
                <ExternalLink className="w-3 h-3" />
              </Link>
            </p>
            <p className="text-[11px] text-muted-foreground/70 mt-1">
              Top contenders from the verified campus leaderboard are selected as ambassadors.
            </p>
          </div>
        </section>
        )}

        {/* Global Fallback Route: Continue to Browser Version */}
        {installState !== "installed" && installState !== "already_installed" && (
          <div className="mt-8">
            <Link
              href={APP_ROUTES.HOME}
              id="continue-browser-footer"
              className="text-xs sm:text-sm font-bold text-muted-foreground hover:text-foreground underline decoration-muted-foreground/30 underline-offset-4 transition-colors"
            >
              Continue to browser version
            </Link>
          </div>
        )}

      </div>
    </main>
  );
}
