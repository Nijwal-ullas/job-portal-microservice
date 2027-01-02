import { Link } from 'react-router-dom';
import { ArrowLeft, ShieldCheck } from 'lucide-react';

const TermsOfService = () => {
  return (
    <div className="min-h-screen bg-[#080f1e] px-4 py-12 text-slate-300">
      <div className="mx-auto max-w-4xl">
        <Link
          to="/register"
          className="mb-8 inline-flex items-center gap-2 text-sm text-blue-400 hover:text-blue-300"
        >
          <ArrowLeft size={16} />
          Back to registration
        </Link>

        <div className="rounded-2xl border border-slate-800 bg-[#111b30] p-6 sm:p-10">
          <div className="mb-6 flex items-center gap-3">
            <div className="rounded-xl bg-blue-500/10 p-3">
              <ShieldCheck size={25} className="text-blue-400" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-blue-400">
                Job Portal
              </p>
              <h1 className="text-3xl font-bold text-white">Terms of Service</h1>
            </div>
          </div>

          <p className="mb-8 text-sm text-slate-400">Last updated: December 15, 2026</p>

          <div className="space-y-7 text-sm leading-7">
            <section>
              <h2 className="mb-2 text-lg font-semibold text-white">1. Acceptance of Terms</h2>
              <p>
                By creating an account or using this Job Portal, you agree to these Terms of
                Service. If you do not agree with these terms, please do not use the platform.
              </p>
            </section>

            <section>
              <h2 className="mb-2 text-lg font-semibold text-white">2. About the Platform</h2>
              <p>
                The Job Portal provides a platform where job seekers can discover employment
                opportunities and recruiters can publish job openings and manage applications.
              </p>
            </section>

            <section>
              <h2 className="mb-2 text-lg font-semibold text-white">3. User Accounts</h2>
              <ul className="list-disc space-y-2 pl-6">
                <li>You must provide accurate and complete registration information.</li>
                <li>You are responsible for keeping your login credentials secure.</li>
                <li>You must not impersonate another person or create fraudulent accounts.</li>
                <li>
                  You should notify the platform administrator if you suspect unauthorized access to
                  your account.
                </li>
              </ul>
            </section>

            <section>
              <h2 className="mb-2 text-lg font-semibold text-white">
                4. Candidate Responsibilities
              </h2>
              <ul className="list-disc space-y-2 pl-6">
                <li>Provide truthful information in your profile and applications.</li>
                <li>Upload resumes and documents that you have the right to share.</li>
                <li>Do not submit misleading or fraudulent job applications.</li>
                <li>Use the platform only for legitimate employment-related purposes.</li>
              </ul>
            </section>

            <section>
              <h2 className="mb-2 text-lg font-semibold text-white">
                5. Recruiter Responsibilities
              </h2>
              <ul className="list-disc space-y-2 pl-6">
                <li>Provide accurate company and recruiter information.</li>
                <li>Publish genuine and relevant employment opportunities.</li>
                <li>Do not publish misleading, discriminatory, or fraudulent job listings.</li>
                <li>
                  Handle candidate information responsibly and only for legitimate recruitment
                  purposes.
                </li>
              </ul>
            </section>

            <section>
              <h2 className="mb-2 text-lg font-semibold text-white">6. Prohibited Activities</h2>
              <p>Users must not:</p>
              <ul className="list-disc space-y-2 pl-6">
                <li>Use the platform for illegal activities.</li>
                <li>Upload malicious software or harmful content.</li>
                <li>Attempt unauthorized access to platform accounts or systems.</li>
                <li>Misuse, scrape, or distribute other users' personal information.</li>
                <li>Publish fake jobs or fraudulent recruitment requests.</li>
              </ul>
            </section>

            <section>
              <h2 className="mb-2 text-lg font-semibold text-white">
                7. Account Suspension and Termination
              </h2>
              <p>
                We may restrict, suspend, or terminate accounts that violate these terms, misuse the
                platform, or create risks for other users. Where appropriate, users may contact the
                platform administrator to request a review.
              </p>
            </section>

            <section>
              <h2 className="mb-2 text-lg font-semibold text-white">8. Platform Availability</h2>
              <p>
                We aim to keep the platform available and reliable. However, uninterrupted access is
                not guaranteed. Maintenance, technical issues, or security incidents may temporarily
                affect availability.
              </p>
            </section>

            <section>
              <h2 className="mb-2 text-lg font-semibold text-white">9. Changes to These Terms</h2>
              <p>
                These terms may be updated when platform features, operations, or applicable
                requirements change. Updated terms will be published on this page with a revised
                date.
              </p>
            </section>

            <section>
              <h2 className="mb-2 text-lg font-semibold text-white">10. Contact</h2>
              <p>
                For questions about these terms, contact the Job Portal administration team through
                the platform's designated support channel.
              </p>
            </section>
          </div>

          <div className="mt-10 border-t border-slate-800 pt-6">
            <Link
              to="/register"
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-500"
            >
              Back to registration
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TermsOfService;
