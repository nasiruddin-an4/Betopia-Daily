"use client";

import Link from "next/link";

export default function ProductCard({ product }) {
  const isOutOfStock = product.stock_status === "Out of stock";

  // Helper to extract numeric value from units like "5 kg", "500g", "1 L"
  const getUnitMultiplier = (unitStr) => {
    if (!unitStr) return 1;
    const match = unitStr.match(/(\d+(\.\d+)?)\s*([a-zA-Z]+)?/);
    if (!match) return 1;

    const value = parseFloat(match[1]);
    const unit = match[3]?.toLowerCase();

    // Handle grams to kg conversion
    if (unit === "g" && product.unit?.toLowerCase() === "kg")
      return value / 1000;
    // Handle mg to g conversion
    if (unit === "mg" && product.unit?.toLowerCase() === "g")
      return value / 1000;
    // Handle ml to L conversion
    if (unit === "ml" && product.unit?.toLowerCase() === "l")
      return value / 1000;

    return value;
  };

  // Calculate price range for display
  const priceRange = (() => {
    if (!product.available_units || product.available_units.length <= 1) {
      return `${product.unit_price.toLocaleString()}৳`;
    }
    const prices = product.available_units.map(
      (unit) => product.unit_price * getUnitMultiplier(unit),
    );
    const minPrice = Math.min(...prices);
    const maxPrice = Math.max(...prices);
    return `${minPrice.toLocaleString()}৳ — ${maxPrice.toLocaleString()}৳`;
  })();

  return (
    <div className="flex flex-col bg-white overflow-hidden transition-all duration-300 relative group border border-gray-100 p-3 rounded-2xl hover:bg-white hover:border-amber-100 hover:shadow-xl hover:shadow-amber-500/5">
      {/* Image Container */}
      <Link href={`/product/${product.product_id}`} className="relative h-48 w-full flex items-center justify-center overflow-hidden bg-white mb-4 rounded-xl block">
        <img
          src={product.image_url}
          alt={product.name}
          className={`object-contain w-full h-full transition-transform duration-700 group-hover:scale-110 ${isOutOfStock ? "grayscale opacity-30" : ""}`}
        />

        {/* Discount Badge */}
        {product.discount_pct && !isOutOfStock && (
          <div className="absolute top-3 left-3 bg-black text-white text-[10px] font-bold px-2 py-0.5 rounded shadow-sm z-10 uppercase">
            {product.discount_pct}% OFF
          </div>
        )}
      </Link>

      {/* Content */}
      <div className="flex flex-col flex-1 px-1">
        <div className="mb-4">
          {/* Category Label - All Caps */}
          <div className="text-[11px] font-bold text-gray-500 uppercase tracking-widest mb-1 opacity-70">
            {product.category}
          </div>

          {/* Title - Bold */}
          <Link href={`/product/${product.product_id}`}>
            <h3 className="font-bold text-lg text-gray-900 leading-tight mb-2 group-hover:text-amber-600 transition-colors">
              {product.name}
            </h3>
          </Link>

          {/* Price Range */}
          <div className="text-base font-bold text-gray-800">{priceRange}</div>
        </div>

        {/* Unit Selection Buttons - Square Border Style */}
        <div className="mt-auto">
          <div className="flex flex-wrap gap-2 mb-6">
            {(product.available_units || [product.unit]).map((unit) => (
              <span
                key={unit}
                className="px-3 py-1.5 min-w-[70px] text-center text-xs font-bold border border-gray-200 text-gray-500"
              >
                {unit}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
