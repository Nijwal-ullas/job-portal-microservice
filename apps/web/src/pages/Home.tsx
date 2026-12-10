import {
  Search,
  MapPin,
  Bell,
  BriefcaseBusiness,
  FileText,
  BrainCircuit,
  ShieldCheck,
  ArrowRight,
  Sparkles,
  Users,
  Building2,
  ChevronRight,
  Clock3,
  Wallet,
  UserRound,
  Menu,
} from 'lucide-react';

const features = [
  {
    icon: BrainCircuit,
    title: 'Long-Enough State Machine',
    description:
      'AI-driven workflows that guide candidates through structured recruitment stages and intelligent evaluation.',
    color: 'blue',
  },
  {
    icon: FileText,
    title: 'Instant ATS Score',
    description:
      'Evaluate resumes using intelligent matching and provide relevant insights into candidate suitability.',
    color: 'green',
  },
  {
    icon: Users,
    title: 'Talent & Offer History',
    description:
      'Maintain recruitment history, candidate profiles, interview records and hiring decisions.',
    color: 'purple',
  },
  {
    icon: ShieldCheck,
    title: 'Verified Recruiters',
    description:
      'A trusted recruitment ecosystem with verified recruiters and transparent hiring processes.',
    color: 'orange',
  },
];

const jobs = [
  {
    category: 'TECHNOLOGY & SOFTWARE',
    title: 'Frontend React / TypeScript Engineer',
    company: 'Modern Development Pvt Ltd',
    description:
      'Build responsive applications using React, TypeScript and modern frontend technologies.',
    location: 'Kochi, Kerala',
    experience: '2–4 Years',
    salary: '₹4–8 LPA',
    type: 'Full Time',
    color: 'blue',
  },
  {
    category: 'ENGINEERING & IT OPERATIONS',
    title: 'Senior Full Stack Node / Cloud Developer',
    company: 'NextGen Technologies',
    description:
      'Develop scalable backend systems and cloud-based applications for modern businesses.',
    location: 'Remote',
    experience: '3–5 Years',
    salary: '₹8–12 LPA',
    type: 'Permanent',
    color: 'purple',
  },
  {
    category: 'PROJECT MANAGEMENT',
    title: 'Civil Project Engineer & Site Coordinator',
    company: 'BuildTech Engineering',
    description:
      'Coordinate construction projects, manage site operations and ensure quality standards.',
    location: 'Kannur, Kerala',
    experience: '1–3 Years',
    salary: '₹3–6 LPA',
    type: 'Permanent',
    color: 'blue',
  },
  {
    category: 'ENGINEERING & CLOUD',
    title: 'Senior DevOps & Cloud Platform Specialist',
    company: 'CloudSphere Solutions',
    description:
      'Manage cloud infrastructure, automate deployments and improve system reliability.',
    location: 'Bangalore, India',
    experience: '3–6 Years',
    salary: '₹10–16 LPA',
    type: 'Full Time',
    color: 'purple',
  },
];

const aiRoles = [
  {
    icon: UserRound,
    title: 'For Candidates',
    description:
      'AI-powered resume analysis, intelligent job matching and structured interviews help candidates discover the right opportunities.',
  },
  {
    icon: Building2,
    title: 'For Recruiters',
    description:
      'Find qualified talent, evaluate applicants with ATS scoring and manage the entire recruitment process efficiently.',
  },
  {
    icon: ShieldCheck,
    title: 'For Admins',
    description:
      'Manage platform users, verify recruiters, monitor activities and maintain a trusted recruitment ecosystem.',
  },
];

function Home() {
  return (
    <div className="min-h-screen bg-[#f7f9fc] text-slate-800">
      <header className="sticky top-0 z-50 border-b border-slate-100 bg-white">
        <nav className="mx-auto flex h-[68px] max-w-7xl items-center justify-between px-5 lg:px-10">
          <a href="#" className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white">
              <BriefcaseBusiness size={19} />
            </div>

            <div>
              <h1 className="text-lg font-extrabold tracking-tight text-slate-900">
                SkillConnect <span className="text-blue-600">AI</span>
              </h1>
              <p className="-mt-1 text-[9px] tracking-widest text-slate-400">
                SMART RECRUITMENT PLATFORM
              </p>
            </div>
          </a>

          <div className="hidden items-center gap-8 text-xs font-semibold text-slate-600 md:flex">
            <a href="#vacancies" className="hover:text-blue-600">
              Jobs & Careers
            </a>
            <a href="#vacancies" className="hover:text-blue-600">
              My Applications
            </a>
            <a href="#features" className="hover:text-blue-600">
              Resume ATS Profile
            </a>
          </div>

          <div className="flex items-center gap-3">
            <button
              aria-label="Notifications"
              className="relative rounded-lg p-2 text-slate-500 hover:bg-slate-100"
            >
              <Bell size={17} />
              <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-blue-500" />
            </button>

            <button
              aria-label="Messages"
              className="relative rounded-lg p-2 text-slate-500 hover:bg-slate-100"
            >
              <FileText size={17} />
            </button>

            <button className="hidden items-center gap-2 rounded-full border border-slate-200 p-1 pr-3 sm:flex">
              <div className="flex h-7 w-7 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-blue-700">
                U
              </div>
              <span className="text-xs font-semibold">User</span>
            </button>

            <button aria-label="Open menu" className="rounded-lg p-2 md:hidden">
              <Menu size={21} />
            </button>
          </div>
        </nav>
      </header>

      <section className="relative overflow-hidden bg-[#0b1228] px-5 py-20 text-center text-white md:py-24">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(37,99,235,0.35),_transparent_65%)]" />

        <div className="relative mx-auto max-w-5xl">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-blue-400/20 bg-blue-500/10 px-4 py-2 text-[10px] font-medium text-blue-200">
            <Sparkles size={13} />
            Powered by LangGraph & Intelligent AI Workflows
          </div>

          <h2 className="mx-auto max-w-4xl text-4xl font-extrabold leading-tight tracking-tight md:text-6xl">
            Intelligent Recruitment &
            <span className="block bg-gradient-to-r from-blue-400 to-indigo-400 bg-clip-text text-transparent">
              LangGraph AI Interviews
            </span>
          </h2>

          <p className="mx-auto mt-6 max-w-2xl text-sm leading-7 text-slate-300">
            Elevate your career with adaptive AI interview preparation, intelligent ATS resume
            scoring, and smarter recruitment workflows powered by advanced AI.
          </p>

          <form
            action="#vacancies"
            className="mx-auto mt-9 flex max-w-3xl flex-col gap-2 rounded-xl border border-slate-600/60 bg-[#1a2540] p-2 shadow-2xl md:flex-row md:items-center"
          >
            <div className="flex flex-1 items-center gap-3 px-3">
              <Search size={17} className="shrink-0 text-slate-400" />
              <input
                name="keyword"
                placeholder="Job title, skills or keywords"
                className="w-full bg-transparent py-3 text-xs text-white outline-none placeholder:text-slate-400"
              />
            </div>

            <div className="hidden h-8 w-px bg-slate-600 md:block" />

            <div className="flex flex-1 items-center gap-3 px-3">
              <MapPin size={17} className="shrink-0 text-slate-400" />
              <input
                name="location"
                placeholder="City or location"
                className="w-full bg-transparent py-3 text-xs text-white outline-none placeholder:text-slate-400"
              />
            </div>

            <button
              type="submit"
              className="flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-6 py-3 text-xs font-bold text-white transition hover:bg-blue-500"
            >
              Search Jobs <ArrowRight size={14} />
            </button>
          </form>

          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <a
              href="#features"
              className="rounded-full border border-slate-600 bg-slate-800/70 px-4 py-2 text-[10px] font-medium text-slate-200 hover:border-blue-400"
            >
              ✨ LangGraph AI Interviews
            </a>
            <a
              href="#features"
              className="rounded-full border border-slate-600 bg-slate-800/70 px-4 py-2 text-[10px] font-medium text-slate-200 hover:border-blue-400"
            >
              Explore AI Resume Scoring
            </a>
            <a
              href="#vacancies"
              className="rounded-full border border-slate-600 bg-slate-800/70 px-4 py-2 text-[10px] font-medium text-slate-200 hover:border-blue-400"
            >
              For Candidates & Recruiters
            </a>
          </div>
        </div>
      </section>

      <section id="features" className="px-5 py-16">
        <div className="mx-auto max-w-5xl">
          <div className="mb-9 text-center">
            <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.25em] text-blue-600">
              Platform Capabilities
            </p>

            <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 md:text-3xl">
              Engineered for High-Velocity Modern Hiring
            </h2>

            <p className="mt-3 text-xs text-slate-500">
              Combining intelligent recruitment workflows with AI technology.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((feature) => {
              const Icon = feature.icon;

              const colorClasses: Record<string, string> = {
                blue: 'bg-blue-50 text-blue-600',
                green: 'bg-emerald-50 text-emerald-600',
                purple: 'bg-purple-50 text-purple-600',
                orange: 'bg-orange-50 text-orange-600',
              };

              return (
                <div
                  key={feature.title}
                  className="rounded-xl border border-slate-200 bg-white p-5 transition hover:-translate-y-1 hover:shadow-lg"
                >
                  <div
                    className={`mb-5 flex h-10 w-10 items-center justify-center rounded-xl ${colorClasses[feature.color]}`}
                  >
                    <Icon size={20} />
                  </div>

                  <h3 className="text-sm font-bold text-slate-900">{feature.title}</h3>

                  <p className="mt-3 text-xs leading-6 text-slate-500">{feature.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section id="vacancies" className="px-5 pb-16">
        <div className="mx-auto max-w-5xl">
          <div className="mb-7 flex items-end justify-between">
            <div>
              <p className="mb-2 text-[10px] font-bold uppercase tracking-widest text-blue-600">
                Opportunities
              </p>
              <h2 className="text-2xl font-extrabold text-slate-900">Featured Active Vacancies</h2>
              <p className="mt-2 text-xs text-slate-500">
                Discover opportunities that match your skills and experience.
              </p>
            </div>

            <a
              href="#vacancies"
              className="hidden items-center gap-1 text-xs font-bold text-blue-600 sm:flex"
            >
              View All Vacancies <ChevronRight size={15} />
            </a>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {jobs.map((job) => (
              <article
                key={job.title}
                className="rounded-xl border border-slate-200 bg-white p-5 transition hover:border-blue-300 hover:shadow-lg"
              >
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-[9px] font-bold tracking-wider text-blue-600">
                    {job.category}
                  </span>

                  <span className="rounded-full bg-emerald-50 px-3 py-1 text-[9px] font-semibold text-emerald-600">
                    {job.type}
                  </span>
                </div>

                <h3 className="text-base font-bold text-slate-900">{job.title}</h3>

                <p className="mt-1 text-xs font-medium text-slate-500">{job.company}</p>

                <p className="mt-3 text-xs leading-5 text-slate-500">{job.description}</p>

                <div className="mt-4 flex flex-wrap gap-2">
                  <span className="flex items-center gap-1 rounded-md bg-slate-100 px-2 py-1.5 text-[10px] text-slate-600">
                    <MapPin size={11} /> {job.location}
                  </span>

                  <span className="flex items-center gap-1 rounded-md bg-slate-100 px-2 py-1.5 text-[10px] text-slate-600">
                    <Clock3 size={11} /> {job.experience}
                  </span>

                  <span className="flex items-center gap-1 rounded-md bg-slate-100 px-2 py-1.5 text-[10px] text-slate-600">
                    <Wallet size={11} /> {job.salary}
                  </span>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                  <span className="text-sm font-extrabold text-slate-800">{job.salary}</span>

                  <a
                    href="#"
                    className="flex items-center gap-1 rounded-lg bg-blue-600 px-4 py-2 text-[10px] font-bold text-white transition hover:bg-blue-700"
                  >
                    View Job <ArrowRight size={12} />
                  </a>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="px-5 pb-16">
        <div className="mx-auto max-w-5xl rounded-2xl bg-[#101a32] px-6 py-12 text-white md:px-10">
          <div className="mb-9 text-center">
            <p className="mb-2 text-[9px] font-bold uppercase tracking-[0.25em] text-blue-400">
              Intelligent Recruitment Ecosystem
            </p>

            <h2 className="text-2xl font-extrabold">How SkillConnect AI Works</h2>

            <p className="mt-3 text-xs text-slate-400">
              A unified platform connecting candidates, recruiters and administrators.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {aiRoles.map((role) => {
              const Icon = role.icon;

              return (
                <div
                  key={role.title}
                  className="rounded-xl border border-slate-700 bg-[#1b2741] p-5 transition hover:border-blue-500"
                >
                  <div className="mb-4 flex h-9 w-9 items-center justify-center rounded-lg bg-blue-500/15 text-blue-400">
                    <Icon size={19} />
                  </div>

                  <h3 className="text-sm font-bold">{role.title}</h3>

                  <p className="mt-3 text-xs leading-6 text-slate-400">{role.description}</p>

                  <div className="mt-5 flex items-center gap-2 text-[10px] font-semibold text-blue-400">
                    Learn more <ArrowRight size={12} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <footer className="bg-[#0b1225] px-5 pb-7 pt-12 text-slate-300">
        <div className="mx-auto grid max-w-5xl gap-9 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-white">
                <BriefcaseBusiness size={17} />
              </div>
              <h3 className="font-bold text-white">
                SkillConnect <span className="text-blue-400">AI</span>
              </h3>
            </div>

            <p className="mt-4 text-xs leading-6 text-slate-400">
              Next-generation recruitment powered by intelligent AI workflows. Connecting talent
              with meaningful opportunities through smarter hiring.
            </p>

            <div className="mt-4 flex items-center gap-2 text-[10px] text-slate-400">
              <ShieldCheck size={13} className="text-emerald-400" />
              Secure & Trusted Platform
            </div>
          </div>

          <div>
            <h4 className="mb-4 text-xs font-bold uppercase tracking-wider text-white">
              AI & Candidate Suite
            </h4>
            <ul className="space-y-3 text-xs text-slate-400">
              <li>
                <a href="#features" className="hover:text-blue-400">
                  LangGraph AI Interviews
                </a>
              </li>
              <li>
                <a href="#features" className="hover:text-blue-400">
                  Intelligent ATS Scoring
                </a>
              </li>
              <li>
                <a href="#vacancies" className="hover:text-blue-400">
                  Explore Jobs & Vacancies
                </a>
              </li>
              <li>
                <a href="#features" className="hover:text-blue-400">
                  Resume Evaluation & Matching
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="mb-4 text-xs font-bold uppercase tracking-wider text-white">
              Recruiter & Enterprise
            </h4>
            <ul className="space-y-3 text-xs text-slate-400">
              <li>
                <a href="#vacancies" className="hover:text-blue-400">
                  Recruiter Portal
                </a>
              </li>
              <li>
                <a href="#features" className="hover:text-blue-400">
                  Talent & Employee Career History
                </a>
              </li>
              <li>
                <a href="#features" className="hover:text-blue-400">
                  ATS Candidate Scoring & Tracking
                </a>
              </li>
              <li>
                <a href="#features" className="hover:text-blue-400">
                  AI Interview & Evaluation
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="mb-4 text-xs font-bold uppercase tracking-wider text-white">
              Trust & Transparency
            </h4>

            <div className="rounded-xl border border-slate-700 bg-[#17233c] p-4">
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-400">
                <ShieldCheck size={15} />
                Verified Ecosystem
              </div>

              <p className="mt-3 text-[10px] leading-5 text-slate-400">
                Trusted recruiter verification, secure user management and transparent recruitment
                processes.
              </p>
            </div>
          </div>
        </div>

        <div className="mx-auto mt-10 flex max-w-5xl flex-col justify-between gap-4 border-t border-slate-800 pt-6 text-[10px] text-slate-500 sm:flex-row">
          <p>© 2026 SkillConnect AI. All rights reserved.</p>

          <div className="flex gap-5">
            <a href="#" className="hover:text-white">
              Privacy Policy
            </a>
            <a href="#" className="hover:text-white">
              Terms of Service
            </a>
            <a href="#" className="hover:text-white">
              About & Contact
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default Home;
