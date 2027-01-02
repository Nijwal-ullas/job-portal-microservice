import { Link, Navigate } from 'react-router-dom';
import {
  ArrowRight,
  BriefcaseBusiness,
  Search,
  UserRound,
  Users,
  PlusCircle,
  ClipboardList,
  Sparkles,
} from 'lucide-react';

import { useAuth } from '../hooks/useAuth';
import AppHeader from '../components/common/AppHeader';
import AppFooter from '../components/common/AppFooter';

type UserRole = 'WORKER' | 'RECRUITER' | 'ADMIN';

function Home() {
  const { user, isAuthenticated } = useAuth();

  const role = user?.role?.toUpperCase() as UserRole | undefined;

  if (isAuthenticated && role === 'ADMIN') {
    return <Navigate to="/admin/dashboard" replace />;
  }

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <AppHeader />

      <main className="flex-1">
        {!isAuthenticated ? (
          <PublicHome />
        ) : role === 'WORKER' ? (
          <WorkerHome name={user?.name || 'Candidate'} />
        ) : role === 'RECRUITER' ? (
          <RecruiterHome name={user?.name || 'Recruiter'} />
        ) : (
          <PublicHome />
        )}
      </main>

      <AppFooter />
    </div>
  );
}

function PublicHome() {
  return (
    <>
      <section className="relative isolate overflow-hidden bg-[#0b1530]">
        <div className="absolute -left-40 top-0 -z-10 h-96 w-96 rounded-full bg-blue-600/20 blur-[110px]" />
        <div className="absolute -right-40 bottom-0 -z-10 h-96 w-96 rounded-full bg-indigo-500/20 blur-[110px]" />

        <div className="mx-auto grid max-w-7xl items-center gap-16 px-5 py-24 md:grid-cols-2 md:px-8 md:py-32">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-blue-400/20 bg-blue-400/10 px-4 py-2 text-xs font-semibold text-blue-200">
              <Sparkles size={14} />
              Connecting talent with opportunity
            </span>

            <h1 className="mt-7 text-4xl font-extrabold leading-tight tracking-tight text-white sm:text-5xl lg:text-6xl">
              The right people.
              <span className="mt-2 block bg-gradient-to-r from-blue-300 to-indigo-300 bg-clip-text text-transparent">
                The right opportunities.
              </span>
            </h1>

            <p className="mt-7 max-w-xl text-base leading-8 text-slate-300">
              SkillConnect AI brings professional candidates and recruiters together. Discover
              opportunities, showcase your skills and make meaningful career connections through one
              platform.
            </p>

            <div className="mt-10 flex flex-col gap-4 sm:flex-row">
              <Link
                to="/register"
                className="inline-flex items-center justify-center gap-3 rounded-xl bg-blue-600 px-7 py-4 text-sm font-bold text-white transition hover:-translate-y-1 hover:bg-blue-500"
              >
                Get Started
                <ArrowRight size={18} />
              </Link>

              <Link
                to="/about"
                className="inline-flex items-center justify-center rounded-xl border border-white/20 px-7 py-4 text-sm font-semibold text-white transition hover:bg-white/10"
              >
                Learn About Us
              </Link>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-lg">
            <div className="absolute -inset-5 rounded-[2.5rem] bg-gradient-to-br from-blue-500/20 to-indigo-500/20 blur-2xl" />

            <div className="relative rounded-[2rem] border border-white/10 bg-white/[0.07] p-8 shadow-2xl backdrop-blur-xl sm:p-10">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-500/20 text-blue-300">
                <BriefcaseBusiness size={28} />
              </div>

              <h2 className="mt-8 text-3xl font-bold text-white">
                Your next career move starts here.
              </h2>

              <p className="mt-4 text-sm leading-7 text-slate-300">
                Build your professional presence, explore opportunities and connect with the people
                who can help you move forward.
              </p>

              <div className="mt-8 space-y-4">
                <FeatureItem
                  icon={<Search size={19} />}
                  title="Discover opportunities"
                  description="Find roles that match your skills."
                />
                <FeatureItem
                  icon={<Users size={19} />}
                  title="Connect with professionals"
                  description="Bring talent and opportunities together."
                />
                <FeatureItem
                  icon={<Sparkles size={19} />}
                  title="Smarter career growth"
                  description="Make your next professional move."
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="px-5 py-20 md:px-8">
        <div className="mx-auto max-w-4xl text-center">
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-blue-600">
            SkillConnect AI
          </p>

          <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
            Build connections. Create opportunities.
          </h2>

          <p className="mx-auto mt-5 max-w-2xl text-sm leading-8 text-slate-500">
            Whether you are looking for your next career opportunity or searching for talented
            professionals, SkillConnect AI helps make the connection.
          </p>

          <Link
            to="/register"
            className="mt-8 inline-flex items-center gap-3 rounded-xl bg-blue-600 px-7 py-4 text-sm font-bold text-white transition hover:bg-blue-700"
          >
            Create Your Account
            <ArrowRight size={18} />
          </Link>
        </div>
      </section>
    </>
  );
}

function WorkerHome({ name }: { name: string }) {
  return (
    <div className="mx-auto max-w-7xl px-5 py-10 md:px-8 md:py-14">
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-blue-700 to-indigo-800 p-8 shadow-xl sm:p-10">
        <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-white/10 blur-3xl" />

        <div className="relative">
          <span className="text-sm font-medium text-blue-100">CANDIDATE WORKSPACE</span>

          <h1 className="mt-4 text-3xl font-extrabold text-white sm:text-4xl">
            Welcome back, {name}!
          </h1>

          <p className="mt-4 max-w-xl text-sm leading-7 text-blue-100">
            Your next career opportunity could be just around the corner. Explore jobs, manage your
            applications and keep your professional profile up to date.
          </p>

          <Link
            to="/worker/jobs"
            className="mt-7 inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-bold text-blue-700 transition hover:bg-blue-50"
          >
            Explore Jobs
            <ArrowRight size={17} />
          </Link>
        </div>
      </section>

      <section className="mt-10">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Your Career Workspace</h2>
          <p className="mt-2 text-sm text-slate-500">
            Everything you need to manage your job search.
          </p>
        </div>

        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <DashboardCard
            icon={<Search size={23} />}
            title="Find Jobs"
            description="Explore available job opportunities and discover roles that match your skills."
            link="/worker/jobs"
            linkText="Browse Jobs"
            color="blue"
          />

          <DashboardCard
            icon={<ClipboardList size={23} />}
            title="My Applications"
            description="Check your submitted applications and follow their progress."
            link="/worker/applications"
            linkText="View Applications"
            color="indigo"
          />

          <DashboardCard
            icon={<UserRound size={23} />}
            title="My Profile"
            description="Manage your professional details, skills and experience."
            link="/worker/profile"
            linkText="Manage Profile"
            color="emerald"
          />
        </div>
      </section>

      <section className="mt-10 rounded-2xl border border-blue-100 bg-blue-50/70 p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2 text-blue-700">
              <Sparkles size={20} />
              <h2 className="font-bold">AI Career Tools</h2>
            </div>

            <p className="mt-2 max-w-xl text-sm leading-7 text-slate-600">
              Get ready for your next opportunity with AI-powered resume analysis and interview
              preparation.
            </p>

            <p className="mt-2 text-xs font-medium text-slate-500">Coming soon</p>
          </div>

          <span className="rounded-xl border border-blue-200 bg-white px-4 py-3 text-sm font-semibold text-blue-700">
            AI Tools
          </span>
        </div>
      </section>
    </div>
  );
}

function RecruiterHome({ name }: { name: string }) {
  return (
    <div className="mx-auto max-w-7xl px-5 py-10 md:px-8 md:py-14">
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-700 to-violet-800 p-8 shadow-xl sm:p-10">
        <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-white/10 blur-3xl" />

        <div className="relative">
          <span className="text-sm font-medium text-indigo-100">RECRUITER WORKSPACE</span>

          <h1 className="mt-4 text-3xl font-extrabold text-white sm:text-4xl">
            Welcome back, {name}!
          </h1>

          <p className="mt-4 max-w-xl text-sm leading-7 text-indigo-100">
            Find the right people for your team. Manage your job listings, review applicants and
            keep your recruitment activities organised.
          </p>

          <Link
            to="/recruiter/jobs/create"
            className="mt-7 inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-bold text-indigo-700 transition hover:bg-indigo-50"
          >
            <PlusCircle size={17} />
            Post a Job
          </Link>
        </div>
      </section>

      <section className="mt-10">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Your Recruitment Workspace</h2>
          <p className="mt-2 text-sm text-slate-500">
            Manage your recruitment activities from one place.
          </p>
        </div>

        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <DashboardCard
            icon={<BriefcaseBusiness size={23} />}
            title="My Job Posts"
            description="Create, manage and update your published job opportunities."
            link="/recruiter/jobs"
            linkText="Manage Jobs"
            color="indigo"
          />

          <DashboardCard
            icon={<Users size={23} />}
            title="Applicants"
            description="Review candidates who have applied to your job listings."
            link="/recruiter/applicants"
            linkText="View Applicants"
            color="blue"
          />

          <DashboardCard
            icon={<PlusCircle size={23} />}
            title="Create a Job"
            description="Publish a new opportunity and start receiving applications."
            link="/recruiter/jobs/create"
            linkText="Post a Job"
            color="emerald"
          />
        </div>
      </section>

      <section className="mt-10 rounded-2xl border border-indigo-100 bg-indigo-50/70 p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2 text-indigo-700">
              <Sparkles size={20} />
              <h2 className="font-bold">AI Recruitment Tools</h2>
            </div>

            <p className="mt-2 max-w-xl text-sm leading-7 text-slate-600">
              Discover smarter candidate screening, resume analysis and candidate matching with
              AI-powered recruitment tools.
            </p>

            <p className="mt-2 text-xs font-medium text-slate-500">Coming soon</p>
          </div>

          <span className="rounded-xl border border-indigo-200 bg-white px-4 py-3 text-sm font-semibold text-indigo-700">
            AI Tools
          </span>
        </div>
      </section>
    </div>
  );
}

function FeatureItem({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="flex items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.06] p-4">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-500/20 text-blue-300">
        {icon}
      </div>

      <div>
        <p className="text-sm font-semibold text-white">{title}</p>
        <p className="mt-1 text-xs text-slate-400">{description}</p>
      </div>
    </div>
  );
}

function DashboardCard({
  icon,
  title,
  description,
  link,
  linkText,
  color,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  link: string;
  linkText: string;
  color: 'blue' | 'indigo' | 'emerald';
}) {
  const colors = {
    blue: 'bg-blue-50 text-blue-600',
    indigo: 'bg-indigo-50 text-indigo-600',
    emerald: 'bg-emerald-50 text-emerald-600',
  };

  return (
    <article className="flex flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
      <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${colors[color]}`}>
        {icon}
      </div>

      <h3 className="mt-5 text-lg font-bold text-slate-900">{title}</h3>

      <p className="mt-3 flex-1 text-sm leading-7 text-slate-500">{description}</p>

      <Link
        to={link}
        className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-blue-700 transition hover:text-blue-900"
      >
        {linkText}
        <ArrowRight size={16} />
      </Link>
    </article>
  );
}

export default Home;
