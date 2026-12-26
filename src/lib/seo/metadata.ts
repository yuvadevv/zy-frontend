import type { Metadata } from "next";

const defaultUrl = "https://www.blintzy.com";
// Note: keep this host the same one the site redirects to, so canonicals and the sitemap agree

export const siteConfig = {
  name: "BLINTZY",
  description: "BLINTZY is the campus app for Ramachandra College of Engineering (RCE), Eluru: order food from campus canteens and KREYA'27 stalls, print documents and lab manuals, get them delivered, and earn coins by referring friends.",
  url: defaultUrl,
  ogImage: `${defaultUrl}/images/og-image.jpg`, // Assuming we place a good image here
  links: {
    twitter: "https://twitter.com/blintzy", // Replace with real if exists
    linkedin: "https://www.linkedin.com/company/blintzy", // Replace with real if exists
  },
};

type ConstructMetadataProps = {
  title?: string;
  description?: string;
  image?: string;
  icons?: string;
  noIndex?: boolean;
  canonicalPath?: string;
};

export function constructMetadata({
  title = `${siteConfig.name} | Campus Food, Printing & KREYA'27`,
  description = siteConfig.description,
  image = siteConfig.ogImage,
  icons = "/icon.png",
  noIndex = false,
  canonicalPath = "",
}: ConstructMetadataProps = {}): Metadata {
  return {
    title,
    description,
    openGraph: {
      title,
      description,
      url: `${siteConfig.url}${canonicalPath}`,
      siteName: siteConfig.name,
      images: [
        {
          url: image,
          width: 1200,
          height: 630,
          alt: `${siteConfig.name} - ${title}`,
        },
      ],
      type: "website",
      locale: "en_IN",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
      creator: "@blintzy", // Only use if appropriate
    },
    icons: typeof icons === 'string' ? {
      icon: icons,
      apple: "/icon-192x192.png", 
    } : icons,
    manifest: "/manifest.json",
    appleWebApp: {
      capable: true,
      statusBarStyle: "default",
      title: siteConfig.name,
    },
    metadataBase: new URL(siteConfig.url),
    alternates: {
      canonical: `${siteConfig.url}${canonicalPath}`,
    },
    ...(noIndex && {
      robots: {
        index: false,
        follow: false,
      },
    }),
  };
}
