'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { ChevronRight, Building2, PackageX, AlertTriangle, PackageCheck, Info, ArrowRight } from 'lucide-react';
import { api } from '@/lib/api';

const PLACEHOLDER = 'https://placehold.co/600x600?text=No+Image';
const money = (n) => `৳${Number(n).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

function priceInfo(p) {
  const regular = parseFloat(p.price) || 0;
  const sale = parseFloat(p.discounted_price) || 0;
  const onSale = sale > 0 && sale < regular;
  const current = onSale ? sale : regular;
  return {
    current,
    regular,
    onSale,
    savePct: onSale ? Math.round(((regular - sale) / regular) * 100) : 0,
    hasPrice: current > 0,
  };
}

function StockBadge({ status, qty }) {
  if (status === 'Out of stock') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-3 py-1 text-xs font-semibold text-red-600">
        <PackageX size={14} /> Out of stock
      </span>
    );
  }
  if (status === 'Limited') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700">
        <AlertTriangle size={14} /> Only {qty} left
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
      <PackageCheck size={14} /> In stock
    </span>
  );
}

function Price({ product, size = 'lg' }) {
  const { current, regular, onSale, savePct, hasPrice } = priceInfo(product);
  if (!hasPrice) {
    return <span className={size === 'lg' ? 'text-lg font-semibold text-gray-500' : 'text-sm font-semibold text-gray-500'}>Price to be confirmed</span>;
  }
  return (
    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
      <span className={size === 'lg' ? 'text-3xl font-bold text-gray-900' : 'text-lg font-bold text-gray-900'}>{money(current)}</span>
      {onSale && (
        <>
          <span className={size === 'lg' ? 'text-lg text-gray-400 line-through' : 'text-xs text-gray-400 line-through'}>{money(regular)}</span>
          {size === 'lg' && <span className="rounded-md bg-red-50 px-2 py-0.5 text-sm font-semibold text-red-600">Save {savePct}%</span>}
        </>
      )}
    </div>
  );
}

function parseSpecDescription(rawHtml) {
  if (!rawHtml || typeof window === 'undefined') return null;
  const cleaned = rawHtml.replace(/&nbsp;/g, ' ');
  const doc = new DOMParser().parseFromString(cleaned, 'text/html');
  const table = doc.body.querySelector('table');
  if (!table) return null;

  const allTrs = Array.from(table.querySelectorAll('tr'));
  const rows = [];
  for (const tr of allTrs) {
    const cells = Array.from(tr.children).filter((el) => el.tagName === 'TH' || el.tagName === 'TD');
    if (cells.length !== 2) return null;
    const label = cells[0].textContent?.replace(/\s+/g, ' ').trim() || '';
    const value = cells[1].textContent?.replace(/\s+/g, ' ').trim() || '';
    if (label || value) rows.push({ label, value });
  }
  if (!rows.length) return null;

  // Unwrap any outer container(s) wrapping the intro, table, and notes
  let container = doc.body;
  while (
    container.children.length === 1 &&
    container.children[0] !== table &&
    container.children[0].contains(table)
  ) {
    container = container.children[0];
  }

  const intro = [];
  const notes = [];
  let seenTable = false;

  for (const node of Array.from(container.childNodes)) {
    if (node === table || (node.nodeType === 1 && node.contains(table))) {
      seenTable = true;
      continue;
    }
    const text = node.textContent?.replace(/\s+/g, ' ').trim();
    if (!text) continue;
    if (seenTable) notes.push(text);
    else intro.push(text);
  }

  return { intro, rows, notes };
}

function ProductDescription({ description, isSpecTable }) {
  const parsed = isSpecTable ? parseSpecDescription(description) : null;

  return (
    <section className="space-y-4">
      <h2 className="text-lg font-bold text-gray-900 tracking-tight">
        {isSpecTable ? 'Specifications' : 'Description'}
      </h2>

      {parsed ? (
        <div className="space-y-4">
          {parsed.intro.length > 0 && (
            <div className="space-y-2">
              {parsed.intro.map((text, idx) => (
                <p key={idx} className="text-sm sm:text-[15px] text-gray-600 leading-relaxed">
                  {text}
                </p>
              ))}
            </div>
          )}

          <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
            <dl className="divide-y divide-gray-100">
              {parsed.rows.map((row, idx) => (
                <div
                  key={`${row.label}-${idx}`}
                  className="grid grid-cols-1 sm:grid-cols-12 transition-colors hover:bg-gray-50/60"
                >
                  <dt className="sm:col-span-5 bg-gray-50/80 px-4 pt-3 pb-1 sm:py-3.5 text-xs sm:text-sm font-medium text-gray-500">
                    {row.label}
                  </dt>
                  <dd className="sm:col-span-7 px-4 pb-3 pt-0.5 sm:py-3.5 text-sm font-semibold text-gray-900 break-words">
                    {row.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          {parsed.notes.length > 0 && (
            <div className="flex items-start gap-2.5 rounded-xl bg-amber-50/70 border border-amber-200/70 px-4 py-3.5 text-xs sm:text-sm text-amber-900 leading-relaxed">
              <Info size={16} className="text-amber-600 shrink-0 mt-0.5" />
              <div className="space-y-1">
                {parsed.notes.map((text, idx) => (
                  <p key={idx}>{text}</p>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div
          className={isSpecTable
            ? 'space-y-4 text-sm text-gray-600 leading-relaxed [&_p]:leading-relaxed [&_table]:w-full [&_table]:overflow-hidden [&_table]:rounded-xl [&_table]:border [&_table]:border-gray-200 [&_tr]:border-b [&_tr]:border-gray-100 [&_tr:last-child]:border-0 [&_th]:w-2/5 [&_th]:bg-gray-50/80 [&_th]:px-4 [&_th]:py-3.5 [&_th]:text-left [&_th]:align-top [&_th]:font-medium [&_th]:text-gray-500 [&_td]:px-4 [&_td]:py-3.5 [&_td]:font-semibold [&_td]:text-gray-900'
            : 'prose prose-sm text-gray-600 leading-relaxed max-w-none break-words'}
          dangerouslySetInnerHTML={{ __html: description.replace(/&nbsp;/g, ' ') }}
        />
      )}
    </section>
  );
}

function DetailSkeleton() {
  return (
    <div className="max-w-6xl mx-auto animate-pulse">
      <div className="h-4 w-64 bg-gray-100 rounded mb-8" />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12">
        <div className="aspect-square bg-gray-100 rounded-2xl" />
        <div className="space-y-4">
          <div className="h-8 w-3/4 bg-gray-100 rounded" />
          <div className="h-5 w-32 bg-gray-100 rounded" />
          <div className="h-10 w-40 bg-gray-100 rounded" />
          <div className="h-12 w-full bg-gray-100 rounded-xl" />
          <div className="h-40 w-full bg-gray-100 rounded-xl" />
        </div>
      </div>
    </div>
  );
}

export default function ProductDetailsPage() {
  const { id } = useParams();
  const router = useRouter();

  const [product, setProduct] = useState(null);
  const [relatedProducts, setRelatedProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeImage, setActiveImage] = useState(0);

  useEffect(() => {
    let cancelled = false;
    async function fetchData() {
      setLoading(true);
      const res = await api.getProduct(id);
      if (cancelled) return;
      const fetched = res?.success ? res.data : null;
      setProduct(fetched);
      setActiveImage(0);
      setLoading(false);

      if (fetched) {
        const categorySlug = fetched.category?.slug;
        const relRes = await api.getProducts(categorySlug ? { category: categorySlug, page_size: 9 } : { page_size: 9 });
        if (!cancelled && relRes?.success) {
          setRelatedProducts((relRes.data || []).filter((p) => p.slug !== fetched.slug).slice(0, 4));
        }
      }
    }
    fetchData();
    return () => { cancelled = true; };
  }, [id]);

  if (loading) return <DetailSkeleton />;

  if (!product) {
    return (
      <div className="min-h-[50vh] flex flex-col items-center justify-center text-center">
        <PackageX size={48} className="text-gray-300 mb-4" />
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Product not found</h2>
        <p className="text-gray-500 mb-6">It may have been removed or is no longer available.</p>
        <button
          onClick={() => router.push('/shop')}
          className="bg-brand-bright-orange hover:bg-brand-coral text-white px-6 py-2.5 rounded-xl font-bold transition-colors"
        >
          Back to Shop
        </button>
      </div>
    );
  }

  const images = product.images?.length ? product.images : [{ id: 1, image: product.first_image || PLACEHOLDER }];
  const outOfStock = product.stock_status === 'Out of stock';
  const { current, onSale, regular } = priceInfo(product);
  const isSpecTable = /<table/i.test(product.description || '');

  return (
    <div className="max-w-6xl mx-auto pb-24 lg:pb-8">
      {/* Breadcrumbs */}
      <nav className="flex items-center gap-1.5 text-sm text-gray-500 mb-6 sm:mb-8 min-w-0">
        <Link href="/" className="hover:text-brand-bright-orange transition-colors shrink-0">Home</Link>
        <ChevronRight size={14} className="shrink-0" />
        {product.category ? (
          <Link href={`/shop?category=${product.category.slug}`} className="hover:text-brand-bright-orange transition-colors shrink-0">{product.category.name}</Link>
        ) : (
          <Link href="/shop" className="hover:text-brand-bright-orange transition-colors shrink-0">Shop</Link>
        )}
        <ChevronRight size={14} className="shrink-0" />
        <span className="text-gray-900 font-medium truncate">{product.name}</span>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 mb-16">
        {/* Gallery */}
        <div className="lg:sticky lg:top-28 self-start w-full">
          <div className="relative aspect-square rounded-2xl bg-gray-50 border border-gray-100 overflow-hidden flex items-center justify-center p-6 sm:p-10">
            <img
              src={images[activeImage]?.image}
              alt={product.name}
              className="w-full h-full object-contain mix-blend-multiply"
              onError={(e) => { e.currentTarget.src = PLACEHOLDER; }}
            />
            {onSale && (
              <span className="absolute top-4 left-4 rounded-full bg-red-600 px-3 py-1 text-xs font-bold text-white">
                Save {money(regular - current)}
              </span>
            )}
            {outOfStock && (
              <span className="absolute top-4 right-4 rounded-full bg-gray-900/80 px-3 py-1 text-xs font-bold text-white">
                Out of stock
              </span>
            )}
          </div>

          {images.length > 1 && (
            <div className="flex gap-3 mt-4 overflow-x-auto pb-1">
              {images.map((img, idx) => (
                <button
                  key={img.id || idx}
                  onClick={() => setActiveImage(idx)}
                  aria-label={`Show image ${idx + 1}`}
                  className={`w-20 h-20 shrink-0 rounded-xl border-2 bg-gray-50 p-2 transition-colors ${idx === activeImage ? 'border-brand-bright-orange' : 'border-transparent hover:border-gray-200'}`}
                >
                  <img src={img.image} alt="" className="w-full h-full object-contain mix-blend-multiply" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Info */}
        <div className="flex flex-col">
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <StockBadge status={product.stock_status} qty={product.stock_qty} />
            {product.sku && <span className="text-xs font-medium text-gray-400">SKU: {product.sku}</span>}
          </div>

          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 leading-tight mb-3">{product.name}</h1>

          {product.short_description && !isSpecTable && (
            <p className="text-gray-600 leading-relaxed mb-4">{product.short_description}</p>
          )}

          <div className="py-5 border-y border-gray-100 mb-6">
            <Price product={product} />
            {product.unit && <p className="text-sm text-gray-500 mt-1">Per {product.unit}</p>}
          </div>

          <p className="mb-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            This product is available to view, but ordering is currently unavailable.
          </p>

          {product.pickup_point && (
            <div className="mb-6 flex items-start gap-2.5 rounded-xl border border-gray-100 bg-gray-50 p-4 text-sm text-gray-700">
              <Building2 size={17} className="mt-0.5 shrink-0 text-brand-bright-orange" />
              <p>
                <span className="font-semibold">Pickup: {product.pickup_point.name}</span>
                {product.pickup_point.address && (
                  <span className="mt-1 block text-xs text-gray-500">{product.pickup_point.address}</span>
                )}
              </p>
            </div>
          )}

          {/* Service info */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-8">
            <div className="flex items-center gap-3 rounded-xl bg-gray-50 border border-gray-100 p-3.5">
              <div className="w-9 h-9 rounded-lg bg-white border border-gray-100 flex items-center justify-center text-brand-bright-orange shrink-0"><Building2 size={18} /></div>
              <div>
                <p className="text-sm font-semibold text-gray-900">For Betopia employees</p>
                <p className="text-xs text-gray-500">Products available to browse</p>
              </div>
            </div>
          </div>

          {/* Specifications / description */}
          {product.description && (
            <ProductDescription description={product.description} isSpecTable={isSpecTable} />
          )}
        </div>
      </div>

      {/* Related products */}
      {relatedProducts.length > 0 && (
        <section className="pt-10 border-t border-gray-100">
          <div className="flex items-end justify-between mb-6">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-gray-900">You may also like</h2>
              <p className="text-sm text-gray-500 mt-1">More from the Betopia Daily shop</p>
            </div>
            <Link href="/shop" className="flex items-center gap-1 text-sm font-semibold text-brand-bright-orange hover:underline">
              View all <ArrowRight size={14} />
            </Link>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
            {relatedProducts.map((p) => (
              <div key={p.id || p.slug} className="group flex flex-col rounded-xl border border-gray-200 bg-white overflow-hidden hover:shadow-md transition-shadow">
                <Link href={`/product/${p.slug || p.id}`} className="aspect-square bg-gray-50 p-4 flex items-center justify-center">
                  <img
                    src={p.first_image || '/placeholder.png'}
                    alt={p.name}
                    className="w-full h-full object-contain mix-blend-multiply transition-transform duration-500 group-hover:scale-105"
                    onError={(e) => { e.currentTarget.src = PLACEHOLDER; }}
                  />
                </Link>
                <div className="p-3 sm:p-4 flex flex-col flex-1">
                  <Link href={`/product/${p.slug || p.id}`} className="text-sm font-semibold text-gray-800 line-clamp-2 min-h-[2.5rem] hover:text-brand-bright-orange">
                    {p.name}
                  </Link>
                  <div className="mt-2 mb-3"><Price product={p} size="sm" /></div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

    </div>
  );
}
