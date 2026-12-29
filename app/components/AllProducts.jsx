'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { ShoppingCart, ChevronDown, Loader2, LayoutGrid, List } from 'lucide-react';
import { useCartStore } from '../../store/useCartStore';
import { useSidebarStore } from '../../store/useSidebarStore';

// Products load in pages as the visitor scrolls, so every product is reachable on the home page
const PAGE_SIZE = 24;
const VIEW_STORAGE_KEY = 'betopia-products-view';

export default function AllProducts() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [listKey, setListKey] = useState(null); // which filters `products` was loaded for
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loadError, setLoadError] = useState(false);
  const requestId = useRef(0); // ignore responses for filters that are no longer selected
  const sentinelRef = useRef(null);
  const addItem = useCartStore((state) => state.addItem);
  const openCart = useSidebarStore((state) => state.openCart);

  // Filters & view mode
  const [selectedCategory, setSelectedCategory] = useState('');
  const [sortBy, setSortBy] = useState('');
  const [viewMode, setViewMode] = useState(() => {
    if (typeof window === 'undefined') return 'grid';
    try {
      return window.localStorage.getItem(VIEW_STORAGE_KEY) === 'list' ? 'list' : 'grid';
    } catch {
      return 'grid';
    }
  });

  const handleViewModeChange = (mode) => {
    setViewMode(mode);
    try {
      window.localStorage.setItem(VIEW_STORAGE_KEY, mode);
    } catch {}
  };

  const [openDropdown, setOpenDropdown] = useState(null);

  // Fetch categories for the filter
  useEffect(() => {
    async function fetchFilters() {
      try {
        const cRes = await api.getCategories();
        if (cRes?.success) setCategories((cRes.data || []).filter(c => c.product_count > 0));
      } catch (err) {
        console.error("Failed to fetch filters:", err);
      }
    }
    fetchFilters();
  }, []);

  const fetchPage = useCallback(async (pageNum) => {
    const params = { page: pageNum, page_size: PAGE_SIZE };
    if (selectedCategory) params.category = selectedCategory;
    if (sortBy) params.sort = sortBy;
    return api.getProducts(params);
  }, [selectedCategory, sortBy]);

  const filterKey = `${selectedCategory}|${sortBy}`;
  const loading = listKey !== filterKey;

  // First page whenever the filters change
  useEffect(() => {
    const req = ++requestId.current;
    fetchPage(1).then((res) => {
      if (req !== requestId.current) return;
      // The list starts over: drop any "load more" still in flight and clear its spinner,
      // since that request will no longer do it
      requestId.current++;
      setLoadingMore(false);
      setProducts(res?.success ? res.data || [] : []);
      setTotal(res?.success ? res.meta?.count ?? 0 : 0);
      setPage(1);
      setLoadError(!res?.success);
      setListKey(filterKey);
    });
  }, [fetchPage, filterKey]);

  // Counted in pages, not products: stock changes between requests can shift items across
  // pages, so the number loaded may never add up to `total`
  const hasMore = page * PAGE_SIZE < total;

  const loadMore = useCallback(async () => {
    if (loading || loadingMore || !hasMore) return;
    const req = requestId.current;
    setLoadingMore(true);
    const res = await fetchPage(page + 1);
    if (req !== requestId.current) return;
    if (res?.success) {
      setProducts((prev) => {
        const seen = new Set(prev.map((p) => p.id));
        return [...prev, ...(res.data || []).filter((p) => !seen.has(p.id))];
      });
      setTotal(res.meta?.count ?? total);
      setPage(page + 1);
      setLoadError(false);
    } else {
      setLoadError(true);
    }
    setLoadingMore(false);
  }, [loading, loadingMore, hasMore, fetchPage, page, total]);

  // Load the next page when the bottom of the grid comes into view
  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || !hasMore || loadError) return;
    const observer = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting) loadMore();
    }, { rootMargin: '600px 0px' });
    observer.observe(el);
    return () => observer.disconnect();
  }, [hasMore, loadMore, loadError]);

  const displayedProducts = products;

  return (
    <section className="py-8 sm:py-12 border-t border-gray-100">
      <div className="flex flex-col lg:flex-row justify-between items-stretch lg:items-end mb-6 sm:mb-8 gap-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold text-gray-900">Explore All Products</h2>
          <p className="text-sm sm:text-base text-gray-500 mt-1">
            {loading ? 'Discover our wide range of quality items for your daily needs.' : `${total} product${total === 1 ? '' : 's'}${selectedCategory ? ` in ${categories.find((c) => c.slug === selectedCategory)?.name || 'this category'}` : ''}`}
          </p>
        </div>

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 sm:gap-3 relative z-50">
          {/* Invisible overlay to close dropdowns when clicking outside */}
          {openDropdown && (
            <div
              className="fixed inset-0 z-40"
              onClick={() => setOpenDropdown(null)}
            />
          )}

          {/* Category Dropdown */}
          <div className="relative z-50 flex-1 lg:flex-none">
            <button
              onClick={() => setOpenDropdown(openDropdown === 'category' ? null : 'category')}
              className="bg-white border border-gray-200 text-sm font-medium rounded-lg px-4 py-2.5 text-gray-700 outline-none hover:border-gray-300 focus:ring-2 focus:ring-[#0D9488] flex items-center justify-between w-full lg:min-w-[150px] transition-all"
            >
              <span className="truncate">{selectedCategory ? categories.find(c => c.slug === selectedCategory)?.name || 'All Categories' : 'All Categories'}</span>
              <ChevronDown size={16} className={`ml-2 text-gray-500 transition-transform ${openDropdown === 'category' ? 'rotate-180' : ''}`} />
            </button>
            {openDropdown === 'category' && (
              <div className="absolute top-full mt-2 w-full min-w-[180px] left-0 lg:left-auto lg:right-0 bg-white border border-gray-100 rounded-xl shadow-lg py-1.5 z-50">
                <div
                  className={`px-4 py-2 text-sm cursor-pointer hover:bg-gray-50 transition-colors ${!selectedCategory ? 'bg-teal-50 text-teal-700 font-bold' : 'text-gray-700 font-medium'}`}
                  onClick={() => { setSelectedCategory(''); setOpenDropdown(null); }}
                >
                  All Categories
                </div>
                {categories.map(c => (
                  <div
                    key={c.slug}
                    className={`px-4 py-2 text-sm cursor-pointer hover:bg-gray-50 transition-colors ${selectedCategory === c.slug ? 'bg-teal-50 text-teal-700 font-bold' : 'text-gray-700 font-medium'}`}
                    onClick={() => { setSelectedCategory(c.slug); setOpenDropdown(null); }}
                  >
                    {c.name}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Sort Dropdown */}
          <div className="relative z-50 flex-1 lg:flex-none">
            <button
              onClick={() => setOpenDropdown(openDropdown === 'sort' ? null : 'sort')}
              className="bg-white border border-gray-200 text-sm font-medium rounded-lg px-4 py-2.5 text-gray-700 outline-none hover:border-gray-300 focus:ring-2 focus:ring-[#0D9488] flex items-center justify-between w-full lg:min-w-[140px] transition-all"
            >
              <span className="truncate">
                {sortBy === 'price_low' ? 'Price: Low to High' :
                  sortBy === 'price_high' ? 'Price: High to Low' :
                    sortBy === 'newest' ? 'Newest' : 'Sort By'}
              </span>
              <ChevronDown size={16} className={`ml-2 text-gray-500 transition-transform ${openDropdown === 'sort' ? 'rotate-180' : ''}`} />
            </button>
            {openDropdown === 'sort' && (
              <div className="absolute top-full mt-2 w-full min-w-[180px] right-0 bg-white border border-gray-200 rounded-xl shadow-lg py-1.5 z-50">
                <div
                  className={`px-4 py-2 text-sm cursor-pointer hover:bg-gray-50 transition-colors ${!sortBy ? 'bg-teal-50 text-teal-700 font-bold' : 'text-gray-700 font-medium'}`}
                  onClick={() => { setSortBy(''); setOpenDropdown(null); }}
                >
                  Sort By
                </div>
                <div
                  className={`px-4 py-2 text-sm cursor-pointer hover:bg-gray-50 transition-colors ${sortBy === 'price_low' ? 'bg-teal-50 text-teal-700 font-bold' : 'text-gray-700 font-medium'}`}
                  onClick={() => { setSortBy('price_low'); setOpenDropdown(null); }}
                >
                  Price: Low to High
                </div>
                <div
                  className={`px-4 py-2 text-sm cursor-pointer hover:bg-gray-50 transition-colors ${sortBy === 'price_high' ? 'bg-teal-50 text-teal-700 font-bold' : 'text-gray-700 font-medium'}`}
                  onClick={() => { setSortBy('price_high'); setOpenDropdown(null); }}
                >
                  Price: High to Low
                </div>
                <div
                  className={`px-4 py-2 text-sm cursor-pointer hover:bg-gray-50 transition-colors ${sortBy === 'newest' ? 'bg-teal-50 text-teal-700 font-bold' : 'text-gray-700 font-medium'}`}
                  onClick={() => { setSortBy('newest'); setOpenDropdown(null); }}
                >
                  Newest
                </div>
              </div>
            )}
          </div>

          {/* Grid / List View Switcher */}
          <div
            role="group"
            aria-label="Product layout view"
            className="inline-flex items-center bg-white border border-gray-200 rounded-lg p-1 shrink-0"
          >
            <button
              type="button"
              onClick={() => handleViewModeChange('grid')}
              aria-pressed={viewMode === 'grid'}
              aria-label="Grid view"
              title="Grid view"
              className={`p-2 rounded-md transition-colors cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-brand-bright-orange text-white shadow-xs'
                  : 'text-gray-500 hover:text-gray-800 hover:bg-gray-50'
              }`}
            >
              <LayoutGrid size={16} />
            </button>
            <button
              type="button"
              onClick={() => handleViewModeChange('list')}
              aria-pressed={viewMode === 'list'}
              aria-label="List view"
              title="List view"
              className={`p-2 rounded-md transition-colors cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-brand-bright-orange text-white shadow-xs'
                  : 'text-gray-500 hover:text-gray-800 hover:bg-gray-50'
              }`}
            >
              <List size={16} />
            </button>
          </div>
        </div>
      </div>

      {loading ? (
        viewMode === 'list' ? (
          <div className="flex flex-col gap-3">
            {Array.from({ length: 8 }, (_, i) => (
              <div key={i} className="h-[88px] sm:h-[96px] bg-gray-100 rounded-xl animate-pulse"></div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 md:gap-6">
            {Array.from({ length: 8 }, (_, i) => (
              <div key={i} className="h-[260px] sm:h-[340px] bg-gray-100 rounded-xl animate-pulse"></div>
            ))}
          </div>
        )
      ) : displayedProducts.length === 0 ? (
        <div className="py-16 text-center text-gray-500 bg-gray-50 border border-dashed border-gray-200 rounded-2xl">
          No products found matching your filters.
        </div>
      ) : viewMode === 'list' ? (
        <div className="flex flex-col gap-3">
          {displayedProducts.map(product => {
            const price = parseFloat(product.price) || 0;
            const discount = parseFloat(product.discount_amount) || 0;
            const productImage = product.first_image || (product.images && product.images.length > 0 ? product.images[0].image : '/placeholder.png');

            const handleAddToCart = (e) => {
              e.preventDefault();
              const productToAdd = {
                ...product,
                product_id: product.id || product.slug,
                unit_price: product.discounted_price ? parseFloat(product.discounted_price) : parseFloat(product.price) || 0,
                image_url: productImage,
                name: product.name,
                unit: product.unit,
              };
              addItem(productToAdd, 1);
              openCart();
            };

            return (
              <div
                key={product.id || product.slug}
                className="bg-white border border-gray-200 rounded-xl p-3 sm:p-4 hover:border-gray-300 hover:shadow-sm transition-all flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 group"
              >
                <div className="flex items-center gap-3 sm:gap-4 flex-1 min-w-0">
                  <Link
                    href={`/product/${product.slug || product.id}`}
                    className="relative w-16 h-16 sm:w-20 sm:h-20 rounded-lg bg-gray-50 border border-gray-100 p-1.5 flex items-center justify-center shrink-0 overflow-hidden"
                  >
                    <img
                      loading="lazy"
                      src={productImage}
                      alt={product.name}
                      className="object-contain w-full h-full transition-transform duration-300 group-hover:scale-105"
                      onError={(e) => { e.target.src = 'https://placehold.co/400x300?text=No+Image'; }}
                    />
                  </Link>

                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link href={`/product/${product.slug || product.id}`} className="min-w-0">
                        <h3 className="font-bold text-gray-800 text-sm sm:text-base line-clamp-2 hover:text-[#0D9488] transition-colors" title={product.name}>
                          {product.name}
                        </h3>
                      </Link>
                      {discount > 0 && (
                        <span className="inline-flex items-center rounded-md bg-red-50 px-2 py-0.5 text-[11px] font-bold text-[#E50000] shrink-0">
                          ৳{discount} OFF
                        </span>
                      )}
                    </div>
                    {product.short_description && (
                      <p className="text-xs text-gray-500 line-clamp-1 mt-1">
                        {product.short_description}
                      </p>
                    )}
                    {product.unit && (
                      <p className="text-xs text-gray-400 mt-0.5">{product.unit}</p>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-4 pt-2 sm:pt-0 border-t sm:border-t-0 border-gray-100 shrink-0">
                  <div className="flex flex-wrap sm:flex-col items-baseline sm:items-end gap-x-2">
                    <span className="text-red-600 font-bold text-lg sm:text-xl">
                      {'৳'}{product.discounted_price || price}
                    </span>
                    {discount > 0 && (
                      <span className="text-gray-400 text-xs sm:text-sm line-through font-medium">
                        {'৳'}{price}
                      </span>
                    )}
                  </div>

                  <button
                    onClick={handleAddToCart}
                    className="bg-brand-bright-orange hover:bg-brand-coral text-white text-xs font-bold py-2.5 px-4 sm:px-5 rounded-md flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <ShoppingCart size={14} /> Add to Bag
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 md:gap-6">
          {displayedProducts.map(product => {
            const price = parseFloat(product.price) || 0;
            const discount = parseFloat(product.discount_amount) || 0;

            const handleAddToCart = (e) => {
              e.preventDefault();
              const productToAdd = {
                ...product,
                product_id: product.id || product.slug,
                unit_price: product.discounted_price ? parseFloat(product.discounted_price) : parseFloat(product.price) || 0,
                image_url: product.first_image || (product.images && product.images.length > 0 ? product.images[0].image : '/placeholder.png'),
                name: product.name,
                unit: product.unit,
              };
              addItem(productToAdd, 1);
              openCart();
            };

            return (
              <div key={product.id || product.slug} className="bg-white border border-gray-200 rounded-xl overflow-hidden transition-shadow relative flex flex-col h-full group">
                <Link href={`/product/${product.slug || product.id}`} className="relative h-36 sm:h-52 lg:h-60 w-full p-3 sm:p-4 flex items-center justify-center">
                  <img
                    loading="lazy"
                    src={product.first_image || (product.images && product.images.length > 0 ? product.images[0].image : '/placeholder.png')}
                    alt={product.name}
                    className="object-contain w-full h-full transition-transform duration-500 group-hover:scale-105"
                    onError={(e) => { e.target.src = 'https://placehold.co/400x300?text=No+Image'; }}
                  />
                  {discount > 0 && (
                    <div 
                      className="absolute top-0 left-4 bg-[#E50000] text-white font-bold px-1.5 pt-1.5 pb-2 flex flex-col items-center justify-center z-10 w-[36px]" 
                      style={{ clipPath: "polygon(0 0, 100% 0, 100% 100%, 83% 90%, 66% 100%, 50% 90%, 33% 100%, 16% 90%, 0 100%)" }}
                    >
                      <span className="text-[10px] leading-tight font-extrabold">৳{discount}</span>
                      <span className="text-[8px] leading-tight font-extrabold mt-0.5">OFF</span>
                    </div>
                  )}
                </Link>

                <div className="p-3 sm:p-4 flex-1 flex flex-col border-t border-gray-50">
                  <Link href={`/product/${product.slug || product.id}`} className="block">
                    <h3 className="font-bold text-gray-800 text-sm mb-2 truncate hover:text-[#0D9488] transition-colors" title={product.name}>
                      {product.name}
                    </h3>
                  </Link>

                  <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 mb-3">
                    {discount > 0 && (
                      <span className="text-gray-400 text-xs sm:text-sm line-through font-medium">{'৳'}{price}</span>
                    )}
                    <span className="text-red-600 font-bold text-lg sm:text-xl">{'৳'}{product.discounted_price || price}</span>
                    {product.unit && <span className="text-xs text-gray-500">{product.unit}</span>}
                  </div>

                  <div className="mt-auto">
                    <button onClick={handleAddToCart} className="w-full bg-brand-bright-orange hover:bg-brand-coral text-white text-xs font-bold py-2.5 rounded-md flex items-center justify-center gap-1.5 transition-colors">
                      <ShoppingCart size={14} /> Add to Bag
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {!loading && displayedProducts.length > 0 && (
        <div ref={sentinelRef} className="mt-10 flex flex-col items-center gap-3">
          {loadingMore && (
            <div className="flex items-center gap-2 text-sm text-gray-500">
              <Loader2 size={16} className="animate-spin text-brand-bright-orange" /> Loading more products…
            </div>
          )}
          {hasMore && !loadingMore && (
            <button
              onClick={loadMore}
              className="bg-slate-900 hover:bg-[#FA8B24] text-white text-sm font-bold py-3 px-8 rounded-lg transition-colors"
            >
              {loadError ? 'Retry' : 'Load more'}
            </button>
          )}
          <p className="text-xs text-gray-400">
            {hasMore ? `Showing ${displayedProducts.length} of ${total}` : `You've seen all ${total} products`}
          </p>
        </div>
      )}
    </section>
  );
}
