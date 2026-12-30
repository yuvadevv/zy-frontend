import type { Metadata } from 'next';
import { GuestShell } from '@/features/kreya-guest/components/GuestShell';

export const metadata: Metadata = {
  title: "KREYA'27 food stalls · BLINTZY",
  description: "Scan, browse the KREYA'27 food stalls and order. No app needed.",
  robots: { index: false, follow: false },
};

export default function GuestKreyaLayout({ children }: { children: React.ReactNode }) {
  return <GuestShell>{children}</GuestShell>;
}
