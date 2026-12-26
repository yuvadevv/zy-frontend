import type { Metadata } from "next";
import { constructMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = constructMetadata({
  title: "Install BLINTZY App | Campus Food, Printing & KREYA'27",
  description:
    "Install BLINTZY on your Android, iOS, or desktop device for fast access to campus food ordering, KREYA'27 stalls, printing, academic manuals and hall tickets.",
  canonicalPath: "/install",
});

export default function InstallLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
