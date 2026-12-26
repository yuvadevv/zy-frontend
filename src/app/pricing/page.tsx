import { constructMetadata } from '@/lib/seo/metadata';
export const metadata = constructMetadata({ title: 'Pricing | BLINTZY', canonicalPath: '/pricing', noIndex: true });
export default function PricingPage() { return (<div className="flex min-h-screen flex-col items-center justify-center p-24 bg-background text-foreground"><h1 className="text-4xl font-bold mb-4">Pricing</h1><p className="text-muted-foreground text-lg">Placeholder for the pricing page.</p></div>); }
