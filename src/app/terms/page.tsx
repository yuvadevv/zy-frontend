import { constructMetadata } from '@/lib/seo/metadata';
import Link from 'next/link';

export const metadata = constructMetadata({
  title: 'Terms of Service | BLINTZY',
  description: 'Terms and Conditions for using BLINTZY campus printing, food, and delivery services.',
  canonicalPath: '/terms',
});

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-[#FAFAFA] text-[#151515] py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto bg-white rounded-2xl border border-gray-200 shadow-sm p-6 sm:p-10 space-y-8">
        <div className="border-b border-gray-150 pb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <span className="inline-block text-[11px] font-black uppercase tracking-widest text-[#FF6B00] bg-orange-50 px-2.5 py-1 rounded-full border border-orange-200 mb-2">
              BLINTZY Legal
            </span>
            <h1 className="text-3xl font-black tracking-tight text-[#151515]">Terms of Service</h1>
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
            <h2 className="text-base font-black text-[#151515]">1. Acceptance of Terms</h2>
            <p>
              By accessing or using BLINTZY (&ldquo;Platform&rdquo;), including our web application, Progressive Web App (PWA),
              campus printing, academic manual ordering, campus food ordering, and campus delivery services, you agree to be
              bound by these Terms of Service. If you do not agree, please do not use the Platform.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-black text-[#151515]">2. Eligibility &amp; Student Accounts</h2>
            <p>
              BLINTZY is intended for authorized students, faculty, and campus staff. You are responsible for providing accurate
              academic details (roll number, branch, year, section) for campus delivery and for maintaining the confidentiality
              of your account credentials.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-black text-[#151515]">3. Printing &amp; Document Uploads</h2>
            <p>
              You retain ownership of all documents, PDFs, and hall tickets you upload for printing. By uploading content, you
              confirm that you have the right to print the material and that it does not violate copyright, academic integrity
              policies, or applicable laws. BLINTZY reserves the right to reject unlawful or prohibited print requests.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-black text-[#151515]">4. Campus Food &amp; Campus Delivery</h2>
            <p>
              Orders are fulfilled by partnered campus vendors and delivery representatives. Expected delivery dates and time
              windows displayed at checkout are estimates based on the active campus delivery schedule and may vary due to
              academic schedules, vendor preparation times, or campus restrictions.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-black text-[#151515]">5. Payments, Cancellations &amp; Refunds</h2>
            <p>
              All online payments are processed securely through Razorpay. Once a print job has been printed or a food order has
              entered preparation, cancellations may not be possible. Eligible refunds for failed transactions, unfulfilled
              orders, or verified service issues are processed back to the original payment method according to our refund policy.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-black text-[#151515]">6. Push Notifications &amp; Communications</h2>
            <p>
              If you opt in to push notifications, BLINTZY may send order status updates, printing/delivery alerts, and campus
              announcements to your registered device. You may disable push notifications at any time from your Profile
              Notification Settings or browser settings.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-black text-[#151515]">7. Limitation of Liability</h2>
            <p>
              To the maximum extent permitted by law, BLINTZY is provided on an &ldquo;as is&rdquo; basis and shall not be liable for
              indirect, incidental, or consequential damages arising from service interruptions, third-party vendor delays, or
              network outages.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-black text-[#151515]">8. Contact</h2>
            <p>
              For questions regarding these Terms, please contact us via the{' '}
              <Link href="/contact" className="text-[#FF6B00] font-semibold hover:underline">
                Contact page
              </Link>{' '}
              or read our{' '}
              <Link href="/privacy" className="text-[#FF6B00] font-semibold hover:underline">
                Privacy Policy
              </Link>.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
