import { constructMetadata } from '@/lib/seo/metadata';
import Link from 'next/link';

export const metadata = constructMetadata({
  title: 'Privacy Policy | BLINTZY',
  description: 'Privacy Policy explaining how BLINTZY collects, uses, and protects student and order data.',
  canonicalPath: '/privacy',
});

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-[#FAFAFA] text-[#151515] py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto bg-white rounded-2xl border border-gray-200 shadow-sm p-6 sm:p-10 space-y-8">
        <div className="border-b border-gray-150 pb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <span className="inline-block text-[11px] font-black uppercase tracking-widest text-[#FF6B00] bg-orange-50 px-2.5 py-1 rounded-full border border-orange-200 mb-2">
              BLINTZY Legal
            </span>
            <h1 className="text-3xl font-black tracking-tight text-[#151515]">Privacy Policy</h1>
            <p className="text-xs text-gray-500 mt-1">Last updated: December 1, 2026</p>
          </div>
          <Link
            href="/"
            className="text-xs font-bold text-[#FF6B00] hover:underline self-start sm:self-center"
          >
            ← Back to BLINTZY
          </Link>
        </div>

        <div className="space-y-6 text-sm leading-relaxed text-gray-700">
          <section className="space-y-2">
            <h2 className="text-base font-black text-[#151515]">1. Information We Collect</h2>
            <p>
              To provide campus printing, food ordering, and campus delivery, BLINTZY collects:
            </p>
            <ul className="list-disc pl-5 space-y-1">
              <li><strong>Account &amp; Academic Details:</strong> Name, email, phone number, roll number, branch, academic year, and section.</li>
              <li><strong>Order &amp; Uploaded Files:</strong> Print documents, PDFs, hall tickets, food order items, and delivery preferences.</li>
              <li><strong>Payment Metadata:</strong> Transaction references and payment status via Razorpay (we do not store full card or UPI PINs).</li>
              <li><strong>Device &amp; Notification Tokens:</strong> Firebase Cloud Messaging (FCM) registration tokens when you opt in to push notifications.</li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-black text-[#151515]">2. How We Use Your Information</h2>
            <p>We use your information strictly to:</p>
            <ul className="list-disc pl-5 space-y-1">
              <li>Process, print, prepare, and deliver your campus orders to the correct block or pickup point.</li>
              <li>Send real-time order updates, delivery schedules, and campus announcements (if opted in).</li>
              <li>Prevent fraud, enforce student account isolation, and provide customer support.</li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-black text-[#151515]">3. Document &amp; Data Security</h2>
            <p>
              Uploaded print files and student records are stored using secure cloud infrastructure (Cloudflare D1 and R2) with
              authenticated access controls. Only authorized vendors and administrators fulfilling your order can access the
              required fulfillment details.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-black text-[#151515]">4. Third-Party Services</h2>
            <p>
              We rely on trusted infrastructure providers to operate BLINTZY, including Razorpay for payments, Supabase for
              authentication, Cloudflare for database/storage, and Google Firebase Cloud Messaging for push notifications. Each
              provider processes data solely as needed to deliver their service.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-black text-[#151515]">5. Your Choices &amp; Controls</h2>
            <p>
              You can update your delivery profile at any time, opt out of push notifications in Profile → Notifications, or
              request account support through our{' '}
              <Link href="/contact" className="text-[#FF6B00] font-semibold hover:underline">
                Contact page
              </Link>.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-black text-[#151515]">6. Related Policies</h2>
            <p>
              Please also review our{' '}
              <Link href="/terms" className="text-[#FF6B00] font-semibold hover:underline">
                Terms of Service
              </Link>.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
