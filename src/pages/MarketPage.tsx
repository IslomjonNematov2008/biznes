import { useCallback, useEffect, useState } from 'react';
import { Search, ShoppingCart } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { pickLocalized } from '../translations';
import type { Category, Product } from '../types';
import { MediaImage } from '../components/MediaImage';

export function MarketPage() {
  const { t, lang, addToCart, setIsCartOpen, showToast } = useApp();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  const [selectedCategory, setSelectedCategory] = useState('all');
  const [search, setSearch] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [sort, setSort] = useState('featured');

  const fetchCatalog = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (selectedCategory !== 'all') params.set('category', selectedCategory);
      if (search.trim()) params.set('search', search.trim());
      if (minPrice) params.set('minPrice', minPrice);
      if (maxPrice) params.set('maxPrice', maxPrice);
      if (sort) params.set('sort', sort);

      const res = await fetch(`/api/products?${params.toString()}`);
      if (!res.ok) throw new Error('Failed to load products');
      const data = await res.json();
      setProducts(data.products || []);
      setCategories(data.categories || []);
    } catch {
      showToast('Failed to load product catalog', 'error');
    } finally {
      setLoading(false);
    }
  }, [selectedCategory, search, minPrice, maxPrice, sort, showToast]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchCatalog();
    }, 180);
    return () => clearTimeout(timer);
  }, [fetchCatalog]);

  function resetFilters() {
    setSelectedCategory('all');
    setSearch('');
    setMinPrice('');
    setMaxPrice('');
    setSort('featured');
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-tight">
            {t.market.title}
          </h1>
          <p className="mt-2 text-base text-[#9AAEC3]">{t.market.subtitle}</p>
        </div>

        <button
          type="button"
          onClick={() => setIsCartOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#10243D] border border-[#35C9FF]/40 text-sm font-semibold text-white hover:bg-[#163152] transition-colors cursor-pointer self-start md:self-auto whitespace-nowrap"
        >
          <ShoppingCart className="w-4 h-4 text-[#35C9FF]" />
          {t.nav.cart}
        </button>
      </div>

      {/* Category Filter Tabs */}
      <div className="mt-8 flex items-center gap-2 overflow-x-auto pb-2">
        <button
          type="button"
          onClick={() => setSelectedCategory('all')}
          className={`px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
            selectedCategory === 'all'
              ? 'bg-[#35C9FF] text-[#071426]'
              : 'bg-[#10243D] text-[#E8EEF5] border border-white/10 hover:border-[#35C9FF]/40'
          }`}
        >
          {t.market.allCategories}
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setSelectedCategory(cat.slug)}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              selectedCategory === cat.slug
                ? 'bg-[#35C9FF] text-[#071426]'
                : 'bg-[#10243D] text-[#E8EEF5] border border-white/10 hover:border-[#35C9FF]/40'
            }`}
          >
            {pickLocalized(cat as unknown as Record<string, unknown>, 'name', lang)}
          </button>
        ))}
      </div>

      {/* Search, Price Range & Sort Toolbar */}
      <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 bg-[#10243D]/70 border border-white/10 rounded-xl p-4">
        <div className="lg:col-span-2 relative">
          <Search className="w-4 h-4 text-[#9AAEC3] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.market.searchPlaceholder}
            className="w-full pl-10 pr-3.5 py-2 rounded-lg bg-[#071426] border border-white/10 text-sm text-white placeholder-[#9AAEC3]/70 focus:border-[#35C9FF] focus:outline-none"
          />
        </div>

        <input
          type="number"
          min="0"
          value={minPrice}
          onChange={(e) => setMinPrice(e.target.value)}
          placeholder={t.market.minPrice}
          className="px-3.5 py-2 rounded-lg bg-[#071426] border border-white/10 text-sm text-white placeholder-[#9AAEC3]/70 focus:border-[#35C9FF] focus:outline-none"
        />

        <input
          type="number"
          min="0"
          value={maxPrice}
          onChange={(e) => setMaxPrice(e.target.value)}
          placeholder={t.market.maxPrice}
          className="px-3.5 py-2 rounded-lg bg-[#071426] border border-white/10 text-sm text-white placeholder-[#9AAEC3]/70 focus:border-[#35C9FF] focus:outline-none"
        />

        <select
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          aria-label={t.market.sortLabel}
          className="px-3.5 py-2 rounded-lg bg-[#071426] border border-white/10 text-sm text-white focus:border-[#35C9FF] focus:outline-none"
        >
          <option value="featured">{t.market.sortFeatured}</option>
          <option value="price_asc">{t.market.sortPriceAsc}</option>
          <option value="price_desc">{t.market.sortPriceDesc}</option>
          <option value="newest">{t.market.sortNewest}</option>
        </select>
      </div>

      {/* Product Grid */}
      {loading ? (
        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div
              key={n}
              className="h-96 rounded-2xl bg-[#10243D]/60 border border-white/10 animate-pulse"
            />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="mt-10 rounded-2xl bg-[#10243D] border border-white/10 p-12 text-center">
          <p className="text-sm text-[#9AAEC3]">{t.market.noResults}</p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-4 px-4 py-2 rounded-lg bg-[#35C9FF] text-[#071426] text-xs font-bold hover:bg-[#67D9FF] cursor-pointer"
          >
            {t.market.resetFilters}
          </button>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {products.map((product) => {
            const name = pickLocalized(product as unknown as Record<string, unknown>, 'name', lang);
            const desc = pickLocalized(
              product as unknown as Record<string, unknown>,
              'description',
              lang
            );
            const catName = pickLocalized(
              product as unknown as Record<string, unknown>,
              'category',
              lang
            );
            const inStock = product.stock_quantity > 0;

            return (
              <div
                key={product.id}
                className="rounded-2xl bg-[#10243D] border border-white/10 overflow-hidden flex flex-col hover:border-[#35C9FF]/45 transition-all"
              >
                <div className="aspect-[4/3] bg-[#071426] overflow-hidden">
                  <MediaImage
                    src={product.image_url}
                    alt={name}
                    className="w-full h-full object-cover"
                  />
                </div>

                <div className="p-5 flex-1 flex flex-col">
                  <div className="flex items-center justify-between gap-2 text-xs text-[#9AAEC3]">
                    <span>{catName}</span>
                    <span className={inStock ? 'text-[#67D9FF]' : 'text-rose-400'}>
                      {inStock
                        ? `${t.market.inStock} · ${product.stock_quantity}`
                        : t.market.outOfStock}
                    </span>
                  </div>

                  <h2 className="mt-2 font-display text-lg font-bold text-white">{name}</h2>
                  <p className="mt-2 text-sm text-[#9AAEC3] leading-relaxed flex-1">{desc}</p>

                  <div className="mt-5 pt-4 border-t border-white/10 flex items-center justify-between gap-2">
                    <span className="font-mono-tabular text-xl font-bold text-white">
                      ${product.price.toFixed(2)}
                    </span>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={!inStock}
                        onClick={() => addToCart(product, 1)}
                        className="px-3.5 py-2 rounded-lg bg-[#071426] border border-white/15 text-xs font-semibold text-white hover:border-[#35C9FF]/60 disabled:opacity-40 cursor-pointer whitespace-nowrap"
                      >
                        {t.market.addToCart}
                      </button>
                      <button
                        type="button"
                        disabled={!inStock}
                        onClick={() => {
                          addToCart(product, 1);
                          setIsCartOpen(true);
                        }}
                        className="px-3.5 py-2 rounded-lg bg-[#35C9FF] text-[#071426] text-xs font-bold hover:bg-[#67D9FF] disabled:opacity-40 cursor-pointer whitespace-nowrap"
                      >
                        {t.market.quickOrder}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
