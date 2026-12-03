import { Link } from 'react-router-dom';

function Home() {
  return (
    <div className="home-page">
      <div className="grow relative">
        <div className="relative isolate px-6 pt-6 lg:px-8">
          <div className="mx-auto max-w-2xl py-20 sm:py-28 lg:py-36">
            <div className="text-center">
              <h1 className="home-hero-title text-5xl font-bold tracking-tight text-blue-950 sm:text-7xl">
                Smart Campus Issue Reporting System
              </h1>
              <p className="mt-8 text-lg font-medium text-blue-900/80 sm:text-xl/8">
                Empowering students to build a better campus. Report issues, track progress, and see change in real-time.
              </p>
              <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-x-6">
                <Link
                  to="/complaint"
                  className="w-full sm:w-auto text-center rounded-xl bg-blue-700 px-6 py-3 text-sm font-bold text-white shadow-xl hover:bg-blue-800 transform hover:-translate-y-1 transition-all"
                >
                  Report an Issue
                </Link>
                <Link to="/issues" className="w-full sm:w-auto text-center rounded-xl border border-blue-200 bg-white/70 px-6 py-3 text-sm font-bold text-blue-900 hover:text-blue-700">
                  View issue feed
                </Link>
                <Link to="/about" className="text-sm font-bold text-blue-900 hover:text-blue-700">
                  Learn more <span aria-hidden="true">→</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>

    </div>
  );
}

export default Home;
