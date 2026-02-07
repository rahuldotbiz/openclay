import { Link } from "react-router-dom";
import { Sparkles, Upload, Plug, ArrowRight, Table2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export function LandingPage() {
  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <header className="border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center">
              <Table2 className="h-5 w-5 text-white" />
            </div>
            <span className="text-xl font-bold text-gray-900">ClayFlow</span>
          </div>
          <div className="flex items-center gap-4">
            <Link
              to="/login"
              className="text-gray-600 hover:text-gray-900 font-medium"
            >
              Sign in
            </Link>
            <Link to="/signup">
              <Button>Get Started Free</Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="py-20 sm:py-28">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-gray-900 leading-tight">
            The spreadsheet that
            <br />
            <span className="text-indigo-600">fills itself</span>
          </h1>
          <p className="mt-6 text-xl text-gray-600 max-w-2xl mx-auto">
            Import your leads, add AI-powered enrichment columns, and watch your
            data get enriched automatically. Like having a research assistant
            that never sleeps.
          </p>
          <div className="mt-10 flex items-center justify-center gap-4">
            <Link to="/signup">
              <Button size="lg" className="gap-2">
                Start Free <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link to="/login">
              <Button variant="outline" size="lg">
                Sign In
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Screenshot */}
      <section className="py-12 bg-gray-50">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-white rounded-xl shadow-2xl border border-gray-200 overflow-hidden">
            <div className="bg-gray-100 px-4 py-3 flex items-center gap-2 border-b">
              <div className="w-3 h-3 rounded-full bg-red-400"></div>
              <div className="w-3 h-3 rounded-full bg-yellow-400"></div>
              <div className="w-3 h-3 rounded-full bg-green-400"></div>
            </div>
            <div className="p-6">
              <div className="bg-gray-50 rounded-lg p-4 min-h-[300px] flex items-center justify-center">
                <div className="text-center text-gray-400">
                  <Table2 className="h-16 w-16 mx-auto mb-4" />
                  <p className="text-lg">Spreadsheet with AI enrichment</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-gray-900 text-center mb-12">
            Supercharge your data workflow
          </h2>
          <div className="grid md:grid-cols-3 gap-8">
            <FeatureCard
              icon={<Sparkles className="h-6 w-6 text-indigo-600" />}
              title="AI Enrichment"
              description="Add columns powered by Claude AI to research companies, write personalized copy, or classify leads automatically."
            />
            <FeatureCard
              icon={<Upload className="h-6 w-6 text-indigo-600" />}
              title="CSV Import"
              description="Drop your CSV files and map columns instantly. Import thousands of rows and enrich them all with a single click."
            />
            <FeatureCard
              icon={<Plug className="h-6 w-6 text-indigo-600" />}
              title="Multiple Providers"
              description="Connect to any API or use built-in providers for web scraping, AI research, and data enrichment."
            />
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 bg-indigo-600">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl font-bold text-white mb-4">
            Ready to enrich your data?
          </h2>
          <p className="text-indigo-100 text-lg mb-8">
            Start for free. No credit card required.
          </p>
          <Link to="/signup">
            <Button
              size="lg"
              className="bg-white text-indigo-600 hover:bg-indigo-50 gap-2"
            >
              Get Started Free <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 border-t border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center text-gray-500">
          <p>Built with ClayFlow</p>
        </div>
      </footer>
    </div>
  );
}

function FeatureCard({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="bg-white border border-gray-200 rounded-xl p-6">
      <div className="w-12 h-12 bg-indigo-50 rounded-lg flex items-center justify-center mb-4">
        {icon}
      </div>
      <h3 className="text-lg font-semibold text-gray-900 mb-2">{title}</h3>
      <p className="text-gray-600">{description}</p>
    </div>
  );
}
