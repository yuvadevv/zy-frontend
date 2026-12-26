import { constructMetadata } from '@/lib/seo/metadata';
export const metadata = constructMetadata({ title: 'Features | BLINTZY', canonicalPath: '/features', noIndex: true });
export default function FeaturesPage() { return (<div className="flex min-h-screen flex-col items-center justify-center p-24 bg-background text-foreground"><h1 className="text-4xl font-bold mb-4">Features</h1><p className="text-muted-foreground text-lg">Placeholder for the features page.</p></div>); }
