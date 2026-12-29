export default function CompareLoading() {
  return (
    <div className="bg-slate-50 py-8 sm:py-12" aria-busy="true">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="h-6 w-56 animate-pulse rounded-full bg-slate-200" />
        <div className="mt-4 h-9 w-80 max-w-full animate-pulse rounded-lg bg-slate-200" />
        <div className="mt-3 h-5 w-96 max-w-full animate-pulse rounded bg-slate-200" />
        <div className="mt-7 h-24 animate-pulse rounded-2xl border border-slate-200 bg-white" />
        <div className="mt-3 h-24 animate-pulse rounded-2xl border border-slate-200 bg-white" />
        <div className="mt-5 h-10 animate-pulse rounded-lg bg-slate-200" />
        <div className="mt-4 h-96 animate-pulse rounded-2xl border border-slate-200 bg-white" />
      </div>
    </div>
  );
}
