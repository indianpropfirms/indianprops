export function HomePageSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading homepage">
      <section className="bg-navy py-16 sm:py-20 lg:py-24">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-2 lg:gap-14 lg:px-8">
          <div>
            <div className="h-8 w-72 animate-pulse rounded-full border border-white/10 bg-white/5" />
            <div className="mt-6 space-y-3">
              <div className="h-12 w-full max-w-xl animate-pulse rounded-lg bg-white/10" />
              <div className="h-12 w-4/5 max-w-lg animate-pulse rounded-lg bg-white/10" />
              <div className="h-12 w-3/5 max-w-md animate-pulse rounded-lg bg-brand-green/20" />
            </div>
            <div className="mt-6 space-y-2">
              <div className="h-4 w-full max-w-xl animate-pulse rounded bg-white/10" />
              <div className="h-4 w-5/6 max-w-lg animate-pulse rounded bg-white/10" />
            </div>
            <div className="mt-8 flex gap-3">
              <div className="h-12 w-40 animate-pulse rounded-xl bg-brand-green/30" />
              <div className="h-12 w-40 animate-pulse rounded-xl border border-white/10 bg-white/5" />
            </div>
            <div className="mt-8 h-14 w-full max-w-xl animate-pulse rounded-2xl border border-white/10 bg-white/5" />
            <div className="mt-5 flex gap-4">
              <div className="h-3 w-28 animate-pulse rounded bg-white/10" />
              <div className="h-3 w-32 animate-pulse rounded bg-white/10" />
              <div className="h-3 w-36 animate-pulse rounded bg-white/10" />
            </div>
          </div>

          <div>
            <div className="space-y-5 rounded-2xl border border-white/12 bg-navy-soft/90 p-5 shadow-2xl shadow-black/40 sm:p-6">
              <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-4">
                <div className="flex items-center gap-2.5">
                  <div className="size-8 animate-pulse rounded-lg bg-brand-green/20" />
                  <div className="space-y-2">
                    <div className="h-3.5 w-36 animate-pulse rounded bg-white/10" />
                    <div className="h-3 w-48 animate-pulse rounded bg-white/5" />
                  </div>
                </div>
                <div className="h-6 w-24 animate-pulse rounded-full bg-brand-green/10" />
              </div>
              <div className="grid grid-cols-3 gap-3">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
                    <div className="h-7 w-12 animate-pulse rounded bg-white/10" />
                    <div className="mt-2 h-3 w-20 animate-pulse rounded bg-white/5" />
                  </div>
                ))}
              </div>
              <div className="space-y-3">
                <div className="h-3 w-44 animate-pulse rounded bg-white/10" />
                <div className="flex flex-wrap gap-2">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <div key={i} className="h-9 w-28 animate-pulse rounded-full border border-white/10 bg-white/5" />
                  ))}
                </div>
              </div>
              <div className="rounded-xl border border-[#4ade80]/30 bg-brand-green/20 px-4 py-4">
                <div className="h-5 w-56 animate-pulse rounded bg-white/15" />
                <div className="mt-2 h-3 w-72 max-w-full animate-pulse rounded bg-white/10" />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-slate-50 py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between gap-4">
            <div>
              <div className="h-4 w-28 animate-pulse rounded bg-slate-200" />
              <div className="mt-3 h-8 w-72 max-w-full animate-pulse rounded bg-slate-200" />
            </div>
            <div className="h-9 w-28 animate-pulse rounded-lg bg-slate-200" />
          </div>
          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <div className="flex items-start gap-3">
                  <div className="size-12 animate-pulse rounded-xl bg-slate-200" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 w-36 animate-pulse rounded bg-slate-200" />
                    <div className="h-3 w-24 animate-pulse rounded bg-slate-100" />
                  </div>
                </div>
                <div className="mt-5 space-y-3">
                  <div className="h-3 w-full animate-pulse rounded bg-slate-100" />
                  <div className="h-3 w-5/6 animate-pulse rounded bg-slate-100" />
                </div>
                <div className="mt-5 h-14 animate-pulse rounded-lg bg-slate-50" />
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-white py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <div className="mx-auto h-4 w-24 animate-pulse rounded bg-slate-200" />
            <div className="mx-auto mt-3 h-8 w-80 max-w-full animate-pulse rounded bg-slate-200" />
            <div className="mx-auto mt-3 h-4 w-full max-w-lg animate-pulse rounded bg-slate-100" />
          </div>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="rounded-2xl border border-slate-200 bg-slate-50 p-6">
                <div className="size-10 animate-pulse rounded-lg bg-slate-200" />
                <div className="mt-4 h-5 w-40 animate-pulse rounded bg-slate-200" />
                <div className="mt-3 space-y-2">
                  <div className="h-3 w-full animate-pulse rounded bg-slate-100" />
                  <div className="h-3 w-5/6 animate-pulse rounded bg-slate-100" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}