import Link from "next/link";

export function Footer() {
  return (
    <footer className="border-t-2 border-dashed border-[#C9A27A]/50 dark:border-neutral-800 bg-real-paper dark:bg-reel-charcoal py-10 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 pb-6 border-b border-[#C9A27A]/30 dark:border-neutral-800">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="font-heading text-xl font-bold uppercase tracking-wider text-neutral-900 dark:text-white">
                CNN + RNN: Amazon Listings vs. Customer Reviews
              </span>
              <span className="font-mono text-[10px] uppercase px-1.5 py-0.5 rounded bg-stamp-red/10 text-stamp-red border border-stamp-red/30 font-semibold">
                AUDIT LOG
              </span>
            </div>
            <p className="text-xs font-mono text-real-muted dark:text-reel-muted">
              TRACKING ID: <span className="text-neutral-900 dark:text-neutral-100 font-bold">RR-2023-MCAL-UCSD</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-xs font-mono uppercase tracking-wider text-neutral-600 dark:text-neutral-400">
            <Link href="/" className="hover:text-stamp-red transition-colors">
              Home
            </Link>
            <Link href="/demo" className="hover:text-stamp-red transition-colors">
              Photos (CNN)
            </Link>
            <Link href="/reviews" className="hover:text-stamp-red transition-colors">
              Reviews (RNN)
            </Link>
            <Link href="/data" className="hover:text-stamp-red transition-colors">
              Behind the data
            </Link>
            <Link href="/explore" className="hover:text-stamp-red transition-colors">
              Explore
            </Link>
            <a
              href="https://github.com"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-stamp-red transition-colors underline underline-offset-4"
            >
              GitHub
            </a>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs font-mono text-real-muted dark:text-reel-muted">
          <div>
            Data source:{" "}
            <span className="font-semibold text-neutral-900 dark:text-neutral-100">
              Amazon Reviews 2023 (McAuley Lab, UCSD)
            </span>
            . Models run client-side in your browser via ONNX Runtime Web.
          </div>
          <div className="text-[11px] opacity-75">
            NO THIRD-PARTY TRACKING • LOCAL PRIVACY GUARANTEED
          </div>
        </div>
      </div>
    </footer>
  );
}
