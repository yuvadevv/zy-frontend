import * as React from "react";

/**
 * App opening screen. Pure CSS on purpose: it is part of the server HTML, so it paints the moment the page arrives,
 * before any JavaScript is downloaded. Brand colours only: orange, black, white.
 * (The installed app's own launch screen uses the same orange via manifest.json background_color.)
 */
export function SplashScreen() {
  return (
    <div
      role="status"
      aria-label="Loading BLINTZY"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-[#FF6B00] text-white"
    >
      <style>{`
        @keyframes bl-pop{0%{transform:scale(.7);opacity:0}60%{transform:scale(1.06);opacity:1}100%{transform:scale(1)}}
        @keyframes bl-rise{0%{transform:translateY(10px);opacity:0}100%{transform:none;opacity:1}}
        @keyframes bl-bar{0%{transform:translateX(-100%)}100%{transform:translateX(260%)}}
        @keyframes bl-float{0%,100%{transform:translateY(0)}50%{transform:translateY(-8px)}}
        @media (prefers-reduced-motion:reduce){.bl-a{animation:none!important}}
      `}</style>

      <span aria-hidden className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-white/10" />
      <span aria-hidden className="pointer-events-none absolute -bottom-32 -left-20 h-80 w-80 rounded-full bg-black/10" />

      <div className="bl-a relative flex h-24 w-24 items-center justify-center rounded-[28px] bg-white shadow-2xl shadow-black/20" style={{ animation: "bl-pop .6s ease-out both, bl-float 2.4s ease-in-out .7s infinite" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/icon-192x192.png" alt="" width={72} height={72} className="h-[72px] w-[72px] rounded-2xl" />
      </div>

      <h1 className="bl-a mt-6 text-[34px] font-black tracking-[0.12em]" style={{ animation: "bl-rise .5s ease-out .15s both" }}>BLINTZY</h1>
      <p className="bl-a mt-1.5 text-[13px] font-semibold text-white/90" style={{ animation: "bl-rise .5s ease-out .3s both" }}>Campus Food &amp; Printing. Zero Queue.</p>

      <div className="relative mt-10 h-1 w-28 overflow-hidden rounded-full bg-black/15">
        <span className="bl-a absolute inset-y-0 left-0 w-1/3 rounded-full bg-white" style={{ animation: "bl-bar 1.1s ease-in-out infinite" }} />
      </div>
    </div>
  );
}
