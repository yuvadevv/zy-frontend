/** Shown instantly while a page inside the app is opening, so taps feel immediate instead of frozen. */
export default function AppLoading() {
  return (
    <div className="flex w-full flex-col gap-4 p-4" aria-busy="true" aria-label="Loading">
      <div className="h-28 animate-pulse rounded-3xl bg-gradient-to-r from-orange-100 to-orange-50" />
      <div className="grid grid-cols-2 gap-3">
        <div className="h-24 animate-pulse rounded-2xl bg-gray-100" />
        <div className="h-24 animate-pulse rounded-2xl bg-gray-100" />
      </div>
      <div className="h-40 animate-pulse rounded-3xl bg-gray-100" />
      <div className="h-24 animate-pulse rounded-2xl bg-gray-100" />
    </div>
  );
}
