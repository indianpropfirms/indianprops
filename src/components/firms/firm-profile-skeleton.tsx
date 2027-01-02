export function FirmProfileSkeleton() {
  return (
    <div className="bg-slate-50 py-8 sm:py-12" aria-busy="true" aria-label="Loading firm profile">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="h-4 w-48 animate-pulse rounded bg-slate-200" />

        {/* Company header */}
        <div className="mt-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
            <div className="flex items-start gap-4">
              <div className="size-14 shrink-0 animate-pulse rounded-2xl bg-slate-200" />
              <div className="space-y-3">
                <div className="h-8 w-64 max-w-full animate-pulse rounded-lg bg-slate-200" />
                <div className="flex flex-wrap gap-2">
                  <div className="h-6 w-40 animate-pulse rounded-md bg-slate-100" />
                  <div className="h-6 w-36 animate-pulse rounded-md bg-slate-100" />
                </div>
                <div className="space-y-2">
                  <div className="h-3.5 w-96 max-w-full animate-pulse rounded bg-slate-100" />
                  <div className="h-3.5 w-80 max-w-full animate-pulse rounded bg-slate-100" />
                </div>
              </div>
            </div>
            <div className="flex shrink-0 flex-col items-start gap-3 lg:items-end">
              <div className="h-10 w-44 animate-pulse rounded-lg bg-brand-green/20" />
              <div className="h-3 w-36 animate-pulse rounded bg-slate-100" />
            </div>
          </div>
        </div>

        {/* Firm overview */}
        <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
          <div className="h-6 w-36 animate-pulse rounded bg-slate-200" />
          <div className="mt-4 space-y-2">
            <div className="h-3.5 w-full max-w-3xl animate-pulse rounded bg-slate-100" />
            <div className="h-3.5 w-5/6 max-w-2xl animate-pulse rounded bg-slate-100" />
          </div>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="space-y-2">
                <div className="h-2.5 w-24 animate-pulse rounded bg-slate-100" />
                <div className="h-3.5 w-40 animate-pulse rounded bg-slate-200" />
              </div>
            ))}
          </div>
        </div>

        {/* Legal details + coupons/contacts */}
        <div className="mt-8 grid gap-6 lg:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-2">
            <div className="flex items-center gap-2">
              <div className="size-5 animate-pulse rounded bg-slate-200" />
              <div className="h-6 w-52 animate-pulse rounded bg-slate-200" />
            </div>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="space-y-2">
                  <div className="h-2.5 w-28 animate-pulse rounded bg-slate-100" />
                  <div className="h-3.5 w-44 animate-pulse rounded bg-slate-200" />
                </div>
              ))}
            </div>
            <div className="mt-5 h-16 animate-pulse rounded-lg bg-slate-50" />
          </div>
          <div className="space-y-6">
            <div className="rounded-2xl border border-slate-200 bg-white p-6">
              <div className="h-6 w-36 animate-pulse rounded bg-slate-200" />
              <div className="mt-4 space-y-3">
                <div className="h-16 animate-pulse rounded-xl bg-slate-50" />
                <div className="h-16 animate-pulse rounded-xl bg-slate-50" />
              </div>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-6">
              <div className="h-6 w-40 animate-pulse rounded bg-slate-200" />
              <div className="mt-4 space-y-3">
                <div className="h-3 w-full animate-pulse rounded bg-slate-100" />
                <div className="h-3 w-5/6 animate-pulse rounded bg-slate-100" />
              </div>
            </div>
          </div>
        </div>

        {/* Programmes, pricing & rules */}
        <section className="mt-8">
          <div className="h-7 w-72 max-w-full animate-pulse rounded bg-slate-200" />
          <div className="mt-4 space-y-6">
            {Array.from({ length: 2 }).map((_, i) => (
              <div key={i} className="rounded-2xl border border-slate-200 bg-white p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-3">
                    <div className="flex flex-wrap gap-2">
                      <div className="h-6 w-48 animate-pulse rounded bg-slate-200" />
                      <div className="h-6 w-20 animate-pulse rounded bg-slate-100" />
                    </div>
                    <div className="h-3 w-96 max-w-full animate-pulse rounded bg-slate-100" />
                  </div>
                  <div className="space-y-2">
                    <div className="h-3 w-44 animate-pulse rounded bg-slate-100" />
                    <div className="h-3 w-36 animate-pulse rounded bg-slate-100" />
                  </div>
                </div>
                <div className="mt-6 h-4 w-40 animate-pulse rounded bg-slate-100" />
                <div className="mt-3 h-36 animate-pulse rounded-xl border border-slate-100 bg-slate-50" />
              </div>
            ))}
          </div>
        </section>

        {/* Reviews & ratings */}
        <section className="mt-8">
          <div className="h-7 w-56 animate-pulse rounded bg-slate-200" />
          <div className="mt-6 grid gap-6 lg:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-6">
              <div className="mx-auto h-8 w-32 animate-pulse rounded bg-slate-200" />
              <div className="mx-auto mt-4 h-10 w-20 animate-pulse rounded bg-slate-100" />
              <div className="mt-6 space-y-2">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="h-2 animate-pulse rounded bg-slate-100" />
                ))}
              </div>
            </div>
            <div className="space-y-4 lg:col-span-3">
              {Array.from({ length: 2 }).map((_, i) => (
                <div key={i} className="rounded-2xl border border-slate-200 bg-white p-6">
                  <div className="flex items-center gap-3">
                    <div className="size-9 animate-pulse rounded-full bg-slate-200" />
                    <div className="space-y-2">
                      <div className="h-3.5 w-32 animate-pulse rounded bg-slate-200" />
                      <div className="h-2.5 w-24 animate-pulse rounded bg-slate-100" />
                    </div>
                  </div>
                  <div className="mt-4 space-y-2">
                    <div className="h-3 w-full animate-pulse rounded bg-slate-100" />
                    <div className="h-3 w-5/6 animate-pulse rounded bg-slate-100" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
