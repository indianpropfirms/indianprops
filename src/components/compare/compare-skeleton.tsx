export function CompareSkeleton() {
  return (
    <div className="bg-slate-50 py-8 sm:py-12" aria-busy="true" aria-label="Loading comparison">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-800">
              <span className="size-1.5 rounded-full bg-brand-green" />
              Official-Sourced Figures · All amounts in INR
            </div>
            <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Compare Indian Prop Firms
            </h1>
            <p className="mt-2 text-base text-slate-600">
              Compare challenge fees, trading rules and profit splits across Indian prop firms.
            </p>
          </div>
          <p className="text-xs text-slate-500 lg:max-w-xs lg:text-right">
            Listing does not imply SEBI registration or endorsement.{" "}
            <span className="font-medium text-brand-green">Risk disclosure</span>
          </p>
        </div>

        <section className="mt-7 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xs font-semibold tracking-wide text-slate-500 uppercase">1. Challenge model</h2>
            <div className="h-3 w-40 animate-pulse rounded bg-slate-100" />
          </div>
          <div className="mt-3 flex flex-wrap gap-2" role="tablist" aria-label="Loading challenge models">
            {[0, 1, 2].map((i) => (
              <div key={i} className={`h-10 animate-pulse rounded-lg border ${i === 0 ? "w-24 border-brand-green/30 bg-brand-green/10" : "w-24 border-slate-200 bg-slate-50"}`} />
            ))}
          </div>
        </section>

        <section className="mt-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xs font-semibold tracking-wide text-slate-500 uppercase">2. Account size (INR)</h2>
            <div className="h-3 w-28 animate-pulse rounded bg-slate-100" />
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {[72, 84, 84, 92, 76, 76].map((w, i) => (
              <div key={i} className={`h-10 animate-pulse rounded-lg border ${i === 1 ? "border-brand-green/30 bg-brand-green/10" : "border-slate-200 bg-slate-50"}`} style={{ width: w }} />
            ))}
          </div>
        </section>

        <div className="mt-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
            <div className="h-10 w-full max-w-xs animate-pulse rounded-lg border border-slate-200 bg-white" />
            <div className="h-10 w-full animate-pulse rounded-lg border border-slate-200 bg-white sm:w-52" />
          </div>
          <div className="h-4 w-64 animate-pulse rounded bg-slate-200" />
        </div>

        <div className="mt-4 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <div className="min-w-[1520px]">
              <div className="grid grid-cols-[240px_repeat(11,minmax(110px,1fr))] gap-px border-b border-slate-200 bg-slate-200">
                {Array.from({ length: 12 }).map((_, i) => (
                  <div key={i} className="bg-slate-50 px-4 py-4">
                    <div className={`h-3 animate-pulse rounded bg-slate-200 ${i === 0 ? "w-20" : "w-16"}`} />
                  </div>
                ))}
              </div>
              {Array.from({ length: 8 }).map((_, row) => (
                <div key={row} className="grid grid-cols-[240px_repeat(11,minmax(110px,1fr))] gap-px border-b border-slate-100 bg-slate-100 last:border-b-0">
                  <div className="bg-white px-4 py-4">
                    <div className="flex items-center gap-3">
                      <div className="size-4 animate-pulse rounded bg-slate-100" />
                      <div className="size-9 animate-pulse rounded-lg bg-slate-200" />
                      <div className="space-y-2">
                        <div className="h-3.5 w-28 animate-pulse rounded bg-slate-200" />
                        <div className="h-2.5 w-20 animate-pulse rounded bg-slate-100" />
                      </div>
                    </div>
                  </div>
                  {Array.from({ length: 11 }).map((_, col) => (
                    <div key={col} className="bg-white px-3 py-4">
                      <div className="h-3 w-16 animate-pulse rounded bg-slate-200" />
                      {col === 0 || col === 10 ? <div className="mt-2 h-2.5 w-12 animate-pulse rounded bg-slate-100" /> : null}
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="h-3 w-72 max-w-full animate-pulse rounded bg-slate-200" />
          <div className="h-3 w-40 animate-pulse rounded bg-slate-200" />
        </div>
      </div>
    </div>
  );
}