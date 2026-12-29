import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { Badge } from "@/components/ui/badge";
import { UrlScanner } from "@/components/landing/url-scanner";
import { HomeSections } from "@/components/landing/home-sections";

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#060918] text-slate-50 overflow-x-clip">
      <Navbar theme="dark" />

      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden bg-grid-dark pt-16 pb-20 sm:pt-24 sm:pb-28 lg:pt-28 lg:pb-32">
          <div className="pointer-events-none absolute inset-0 bg-glow-violet" />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-24 h-72 w-[36rem] -translate-x-1/2 rounded-full bg-violet-600/15 blur-3xl"
          />

          <div className="relative mx-auto max-w-5xl px-4 text-center sm:px-6 lg:px-8">
            <Badge variant="violet" className="mb-6 px-3.5 py-1 text-xs sm:text-sm">
              Your Website. Under the Microscope.
            </Badge>

            <h1 className="mx-auto max-w-4xl text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-[3.75rem] leading-[1.08]">
              Is Your Website Working As Hard As Your Business?
            </h1>

            <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg sm:leading-relaxed">
              Uncover hidden website issues affecting your speed, SEO, mobile
              experience and user experience. Get actionable insights and
              AI-powered recommendations.
            </p>

            <div className="mt-10 sm:mt-12">
              <UrlScanner />
            </div>
          </div>
        </section>

        <HomeSections />
      </main>

      <Footer />
    </div>
  );
}
