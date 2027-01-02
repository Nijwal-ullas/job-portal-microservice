import { Link } from 'react-router-dom';
import { ArrowLeft, LockKeyhole } from 'lucide-react';

const PrivacyPolicy = () => {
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
              <LockKeyhole size={25} className="text-blue-400" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-blue-400">
                Job Portal
              </p>
              <h1 className="text-3xl font-bold text-white">Privacy Policy</h1>
            </div>
          </div>

          <p className="mb-8 text-sm text-slate-400">Last updated: December 15, 2026</p>

          <div className="space-y-7 text-sm leading-7">
            <section>
              <h2 className="mb-2 text-lg font-semibold text-white">1. Introduction</h2>
              <p>
                Your privacy is important to us. This Privacy Policy explains how the Job Portal
                collects, uses, stores, and protects personal information when you use our platform.
              </p>
            </section>

            <section>
              <h2 className="mb-2 text-lg font-semibold text-white">2. Information We Collect</h2>
              <p>Depending on how you use the platform, information may include:</p>
              <ul className="list-disc space-y-2 pl-6">
                <li>Name, email address, and account credentials.</li>
                <li>Candidate profile information, skills, education, and experience.</li>
                <li>Recruiter information, company details, and contact information.</li>
                <li>Resumes, application details, and cover letters submitted by candidates.</li>
                <li>Job listings and recruitment-related information.</li>
                <li>Technical information needed to operate and secure the platform.</li>
              </ul>
            </section>

            <section>
              <h2 className="mb-2 text-lg font-semibold text-white">3. How We Use Information</h2>
              <p>Information may be used to:</p>
              <ul className="list-disc space-y-2 pl-6">
                <li>Create and manage user accounts.</li>
                <li>Authenticate users and protect account security.</li>
                <li>Allow candidates to search and apply for jobs.</li>
                <li>Allow recruiters to publish jobs and review applications.</li>
                <li>Allow administrators to manage platform operations and account approvals.</li>
                <li>Improve platform functionality and troubleshoot technical issues.</li>
              </ul>
            </section>

            <section>
              <h2 className="mb-2 text-lg font-semibold text-white">4. Sharing of Information</h2>
              <p>
                Information may be visible to other users when necessary for platform functionality.
                For example, recruiters may access relevant candidate profile and application
                information when reviewing applications. Administrators may access information
                required to manage and secure the platform.
              </p>
              <p className="mt-3">
                We do not promise that profile information or application documents will be visible
                only to their owner. Users should avoid uploading information they do not wish to
                share for recruitment purposes.
              </p>
            </section>

            <section>
              <h2 className="mb-2 text-lg font-semibold text-white">
                5. Data Storage and Security
              </h2>
              <p>
                We use technical and organizational measures intended to protect personal
                information against unauthorized access, loss, misuse, or alteration. No
                internet-based system can guarantee absolute security.
              </p>
            </section>

            <section>
              <h2 className="mb-2 text-lg font-semibold text-white">
                6. Cookies and Authentication
              </h2>
              <p>
                The platform may use browser storage and cookies to maintain authentication, support
                login sessions, and protect user accounts. Some authentication cookies may be
                HTTP-only and cannot be accessed directly by JavaScript.
              </p>
            </section>

            <section>
              <h2 className="mb-2 text-lg font-semibold text-white">7. Data Retention</h2>
              <p>
                Personal information may be retained for as long as needed to provide the platform's
                services, maintain account records, meet applicable legal obligations, and resolve
                disputes. Retention periods should depend on the type of information and its
                purpose.
              </p>
            </section>

            <section>
              <h2 className="mb-2 text-lg font-semibold text-white">8. Your Privacy Choices</h2>
              <p>
                Subject to applicable law, users may request access to, correction of, or deletion
                of their personal information. Some information may need to be retained for
                legitimate operational or legal reasons.
              </p>
            </section>

            <section>
              <h2 className="mb-2 text-lg font-semibold text-white">9. Third-Party Services</h2>
              <p>
                The platform may use third-party hosting, infrastructure, or other services to
                operate. Those services may process information on our behalf under their applicable
                terms and privacy practices.
              </p>
            </section>

            <section>
              <h2 className="mb-2 text-lg font-semibold text-white">10. Changes to This Policy</h2>
              <p>
                We may update this Privacy Policy as our platform and data practices evolve. Any
                updated version will be published on this page with a revised date.
              </p>
            </section>

            <section>
              <h2 className="mb-2 text-lg font-semibold text-white">11. Contact Us</h2>
              <p>
                If you have questions or requests relating to your personal information, contact the
                Job Portal administration team through the platform's designated support channel.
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

export default PrivacyPolicy;
