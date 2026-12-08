import Link from 'next/link';

export default function OrderingUnavailable() {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center text-center px-4">
      <h1 className="text-3xl font-bold text-gray-900 mb-3">Ordering is unavailable</h1>
      <p className="text-gray-500 font-medium mb-8 max-w-sm">
        You can still browse all available products.
      </p>
      <Link
        href="/shop"
        className="bg-brand-bright-orange hover:bg-brand-coral text-white font-bold py-4 px-10 rounded-2xl transition-colors"
      >
        Browse Products
      </Link>
    </div>
  );
}
