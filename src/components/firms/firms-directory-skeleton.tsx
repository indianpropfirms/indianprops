export function FirmsDirectorySkeleton() {
  return (
    <div className="bg-slate-50 py-10 sm:py-14" aria-busy="true" aria-label="Loading trading firms">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-800">
            <span className="size-3.5 rounded bg-emerald-200/60" />
            Updated from Official Sources
          </div>
          <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Explore Indian Trading Firms
          </h1>
          <p className="mt-2 text-base text-slate-600">
            Compare proprietary trading firms, simulated evaluation platforms, and research-based stipend labs.
          </p>
        </div>

        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            <div className="h-10 animate-pulse rounded-lg bg-slate-100 xl:col-span-2" />
            <div className="h-10 animate-pulse rounded-lg bg-slate-100" />
            <div className="h-10 animate-pulse rounded-lg bg-slate-100" />
            <div className="h-10 animate-pulse rounded-lg bg-slate-100" />
            <div className="h-10 animate-pulse rounded-lg bg-slate-100" />
            <div className="h-10 animate-pulse rounded-lg bg-slate-100" />
            <div className="h-10 animate-pulse rounded-lg bg-slate-100" />
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between gap-2">
          <div className="h-4 w-28 animate-pulse rounded bg-slate-200" />
          <div className="h-4 w-64 max-w-full animate-pulse rounded bg-slate-200" />
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
              <div className="p-5">
                <div className="flex items-start gap-3">
                  <div className="size-12 animate-pulse rounded-xl bg-slate-200" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 w-40 animate-pulse rounded bg-slate-200" />
                    <div className="h-3 w-24 animate-pulse rounded bg-slate-100" />
                  </div>
                </div>
                <div className="mt-4 flex gap-2">
                  <div className="h-6 w-20 animate-pulse rounded-full bg-slate-100" />
                  <div className="h-6 w-24 animate-pulse rounded-full bg-slate-100" />
                </div>
                <div className="mt-5 space-y-3">
                  <div className="h-3 w-full animate-pulse rounded bg-slate-100" />
                  <div className="h-3 w-5/6 animate-pulse rounded bg-slate-100" />
                  <div className="h-3 w-4/6 animate-pulse rounded bg-slate-100" />
                </div>
                <div className="mt-5 grid grid-cols-2 gap-3">
                  <div className="h-14 animate-pulse rounded-lg bg-slate-50" />
                  <div className="h-14 animate-pulse rounded-lg bg-slate-50" />
                </div>
              </div>
              <div className="border-t border-slate-100 px-5 py-3">
                <div className="h-4 w-24 animate-pulse rounded bg-slate-100" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}