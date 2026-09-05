export default function LoadingSkeleton() {
  return (
    <div className="flex flex-col gap-5 animate-pulse">
      <div className="flex items-center gap-3">
        <div className="h-4 w-16 bg-gray-200 rounded" />
        <div className="h-6 w-64 bg-gray-200 rounded" />
        <div className="ml-auto h-6 w-20 bg-gray-200 rounded" />
      </div>
      <div className="bg-white border border-gray-200 rounded-lg p-6 flex flex-col gap-4">
        <div className="h-4 w-40 bg-gray-200 rounded" />
        <div className="grid grid-cols-2 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="flex flex-col gap-2">
              <div className="h-3 w-20 bg-gray-200 rounded" />
              <div className="h-9 bg-gray-100 rounded-md" />
            </div>
          ))}
        </div>
      </div>
      <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
        <div className="px-5 py-3 border-b border-gray-200 bg-gray-50"><div className="h-4 w-24 bg-gray-200 rounded" /></div>
        <div className="divide-y divide-gray-100">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="flex items-center gap-4 px-5 py-4">
              <div className="flex flex-col gap-1.5 flex-1">
                <div className="h-3.5 w-32 bg-gray-200 rounded" />
                <div className="h-3 w-24 bg-gray-100 rounded" />
              </div>
              <div className="h-3 w-28 bg-gray-100 rounded" />
              <div className="h-5 w-14 bg-gray-100 rounded" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
