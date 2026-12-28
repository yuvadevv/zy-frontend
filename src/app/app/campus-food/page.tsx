'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { ActiveFoodOrdersStrip } from '@/features/food/components/ActiveFoodOrdersStrip';
import { FoodStudentHeader } from '@/features/food/components/FoodStudentHeader';
import { FoodSearchBar } from '@/features/food/components/FoodSearchBar';
import { FoodPromoBanner } from '@/features/food/components/FoodPromoBanner';
import { OrdersPausedBanner } from '@/features/bootstrap/components/OrdersPausedBanner';
import { FoodProductCard } from '@/features/food/components/FoodProductCard';
import { FoodBudgetTiles, FoodChipsBar, FoodRail, budgetMatch, type Budget } from '@/features/food/components/FoodHomeParts';
import { FoodProductDetailModal } from '@/features/food/components/FoodProductDetailModal';
import { FoodVendorConflictModal } from '@/features/food/components/FoodVendorConflictModal';
import { FoodFloatingCartBar } from '@/features/food/components/FoodFloatingCartBar';
import { FoodCartDrawer } from '@/features/food/components/FoodCartDrawer';
import { FoodOrderSuccessModal } from '@/features/food/components/FoodOrderSuccessModal';
import { SAMPLE_FOOD_MENU, getProductFallbackImage } from '@/features/food/config/sampleMenu';
import { FOOD_CATEGORIES } from '@/features/food/config/categories';
import { FoodProduct, DietaryType } from '@/features/food/types';
import { APP_ROUTES } from '@/constants/routes';
import { workerClient } from '@/lib/api/workerClient';
import { useQuery } from '@tanstack/react-query';
import { fetchBootstrapConfig, isTestingEnvironment } from '@/features/bootstrap/services/bootstrapService';
import { FoodLockedScreen } from '@/features/bootstrap/components/FoodLockedScreen';
import { 
  Flame, 
  Clock, 
  Coffee, 
  SearchX, 
  RotateCcw, 
  Store,
  ArrowRight,
  Sparkles,
  Utensils
} from 'lucide-react';

export default function UnifiedCampusFoodPage() {
  const router = useRouter();

  // Route lock protection: if on main/production and food is locked, block immediately
  const { data: bootstrapData } = useQuery({
    queryKey: ['bootstrap'],
    queryFn: fetchBootstrapConfig,
    staleTime: 1000 * 15,
  });

  const isTesting = isTestingEnvironment();
  const isFoodLocked = bootstrapData?.data 
    ? Boolean(bootstrapData.data.is_food_locked_for_current_client)
    : !isTesting;

  // Search & Filter State
  const [products, setProducts] = useState<FoodProduct[]>(SAMPLE_FOOD_MENU);
  const [isLoading, setIsLoading] = useState(false);
  type CounterInfo = { id: string; name: string; counterLocation?: string; isAcceptingOrders: boolean; isOpenNow?: boolean; rating?: number | null; ratingCount?: number; announcement?: string | null };
  const [counters, setCounters] = useState<CounterInfo[]>([]);
  const [selectedVendorId, setSelectedVendorId] = useState<string>('all');

  useEffect(() => { sessionStorage.removeItem('bl_food_origin'); }, []);
  useEffect(() => {
    const load = () => workerClient.fetch('/api/food/vendors', {}, false)
      .then((res: any) => setCounters(((res?.data?.vendors || res?.vendors || []) as CounterInfo[]).filter((v: any) => v.vendorType !== 'mess')))
      .catch(() => {});
    load();
    const t = setInterval(() => { if (document.visibilityState === 'visible') load(); }, 60000);
    return () => clearInterval(t);
  }, []);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState('all');
  const [selectedDietary, setSelectedDietary] = useState<DietaryType | 'all'>('all');
  const [budget, setBudget] = useState<Budget>(null);

  // Fetch dynamic food catalogue from Cloudflare D1 backend
  useEffect(() => {
    let isMounted = true;
    async function fetchLiveProducts(silent = false) {
      try {
        if (!silent) setIsLoading(true);
        const res = await workerClient.getFoodProducts();
        if (res?.success && Array.isArray(res?.data?.products) && res.data.products.length > 0) {
          if (isMounted) {
            setProducts(res.data.products.map((p: any) => {
              const fallback = getProductFallbackImage(p.id, p.categoryId, p.name);
              const isBlockedCdn = p.image && typeof p.image === 'string' && p.image.includes('images.unsplash.com');
              const finalImage = (!p.image || isBlockedCdn) ? fallback : p.image.trim();
              return {
                ...p,
                image: finalImage,
                description: (p.description && typeof p.description === 'string' && p.description.trim().length > 0) ? p.description.trim() : 'Freshly prepared at campus counter.',
                isPopular: p.isPopular ?? (p.categoryId === 'breakfast' || p.categoryId === 'fast-food' || p.price > 80),
                isMeal: p.isMeal ?? (p.categoryId === 'meals' || p.categoryId === 'veg-meals')
              };
            }));
          }
        }
      } catch (err) {
        console.warn('Using offline food catalog fallback:', err);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }
    fetchLiveProducts();
    // keep stock / sold-out badges fresh while the app stays open
    const poll = setInterval(() => { if (document.visibilityState === 'visible') fetchLiveProducts(true); }, 45000); // visible tabs only: a hidden tab never needs the 65 KB menu
    const onVisible = () => { if (document.visibilityState === 'visible') fetchLiveProducts(true); };
    document.addEventListener('visibilitychange', onVisible);
    return () => { isMounted = false; clearInterval(poll); document.removeEventListener('visibilitychange', onVisible); };
  }, []);

  // Modal State
  const [selectedProductForModal, setSelectedProductForModal] = useState<FoodProduct | null>(null);
  const [isSuccessModalOpen, setIsSuccessModalOpen] = useState(false);

  const handleOpenDetails = (product: FoodProduct) => {
    router.push(APP_ROUTES.FOOD.PRODUCT_DETAIL(product.id));
  };

  // Filtered products calculation
  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      // 0. Counter filter
      if (selectedVendorId !== 'all' && product.vendorId !== selectedVendorId) return false;

      // 0.5 Budget filter
      if (!budgetMatch(budget, product)) return false;

      // 1. Dietary filter
      if (selectedDietary !== 'all' && product.dietary !== selectedDietary) {
        return false;
      }

      // 2. Category filter
      if (selectedCategoryId !== 'all') {
        // Match exact category or mapped category
        if (selectedCategoryId === 'combos') {
          if (!product.isCombo) return false;
        } else if (selectedCategoryId === 'meals' && (product.categoryId === 'meals' || product.categoryId === 'veg-meals')) {
          // match
        } else if (selectedCategoryId === 'fast-food' && (product.categoryId === 'fast-food' || product.categoryId === 'chicken-fast-food')) {
          // match
        } else if (selectedCategoryId === 'snacks' && (product.categoryId === 'snacks' || product.categoryId === 'snacks-beverages')) {
          // match
        } else if (product.categoryId !== selectedCategoryId) {
          return false;
        }
      }

      // 3. Search query filter
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase().trim();
        const matchesName = product.name.toLowerCase().includes(query);
        const matchesDesc = product.description.toLowerCase().includes(query);
        const matchesCategory = product.categoryId.toLowerCase().includes(query);
        const matchesVendor = product.counterLocation.toLowerCase().includes(query);
        if (!matchesName && !matchesDesc && !matchesCategory && !matchesVendor) {
          return false;
        }
      }

      return true;
    });
  }, [products, searchQuery, selectedCategoryId, selectedDietary, selectedVendorId, budget]);

  // Check if student is browsing the default curated feed
  const isBrowsingAll = selectedCategoryId === 'all' && !searchQuery.trim() && selectedDietary === 'all' && selectedVendorId === 'all' && budget === null;
  const showCounters = selectedCategoryId === 'all' && !searchQuery.trim() && selectedDietary === 'all';

  // Value-first rails and category sections (cheapest first inside every section)
  const liveProducts = useMemo(() => products.filter((p) => p.isAvailable !== false && !(typeof p.stock === 'number' && p.stock <= 0)), [products]);
  const comboDeals = useMemo(() => liveProducts.filter((p) => p.isCombo).sort((x, y) => x.price - y.price || x.name.localeCompare(y.name)), [liveProducts]);
  const mostOrdered = useMemo(() => [...liveProducts].sort((x, y) => (Number((y as any).soldRecently) || 0) - (Number((x as any).soldRecently) || 0) || Number(!!y.isPopular) - Number(!!x.isPopular)).slice(0, 8), [liveProducts]);
  const under100 = useMemo(() => liveProducts.filter((p) => p.price <= 100 && ['biryani', 'fried-rice', 'noodles', 'starters'].includes(p.categoryId)).sort((x, y) => x.price - y.price).slice(0, 10), [liveProducts]);
  type Sec = { id: string; title: string; emoji: string; note: string; items: FoodProduct[]; onAll: () => void };
  const sectionItems: Sec[] = useMemo(() => {
    const cheap = (a: FoodProduct, b: FoodProduct) => a.price - b.price;
    const mains = products.filter((p) => p.categoryId !== 'sides' && p.isAvailable !== false && !(typeof p.stock === 'number' && p.stock <= 0));
    const cat = (id: string) => products.filter((p) => p.categoryId === id).sort(cheap);
    const list: Sec[] = [
      { id: 'veg', title: 'Pure Veg Picks', emoji: '🥬', note: 'Green dot, zero meat', items: mains.filter((p) => p.dietary === 'veg').sort(cheap), onAll: () => setSelectedDietary('veg') },
      { id: 'starters', title: 'Starters & Manchurian', emoji: '🍢', note: 'Hot & crispy', items: cat('starters'), onAll: () => setSelectedCategoryId('starters') },
      { id: 'nonveg', title: 'Non-Veg Specials', emoji: '🍗', note: 'Chicken, egg & more', items: mains.filter((p) => p.dietary === 'non-veg').sort(cheap), onAll: () => setSelectedDietary('non-veg') },
      { id: 'biryani', title: 'Biryani', emoji: '🍛', note: 'Dum & fry', items: cat('biryani'), onAll: () => setSelectedCategoryId('biryani') },
      { id: 'fried-rice', title: 'Fried Rice', emoji: '🍚', note: 'Wok tossed', items: cat('fried-rice'), onAll: () => setSelectedCategoryId('fried-rice') },
      { id: 'noodles', title: 'Noodles', emoji: '🍜', note: 'Street style', items: cat('noodles'), onAll: () => setSelectedCategoryId('noodles') },
      { id: 'pizza', title: 'Pizza', emoji: '🍕', note: 'Fresh & cheesy', items: cat('pizza'), onAll: () => setSelectedCategoryId('pizza') },
      { id: 'sides', title: 'Sides & Drinks', emoji: '🥤', note: 'Add-ons', items: cat('sides'), onAll: () => setSelectedCategoryId('sides') },
    ];
    return list.filter((x) => x.items.length > 0);
  }, [products]);
  const categoryCounts = useMemo(() => products.reduce<Record<string, number>>((m, p) => { m[p.categoryId] = (m[p.categoryId] || 0) + 1; if (p.isCombo) m.combos = (m.combos || 0) + 1; return m; }, {}), [products]);
  const chipCategories = useMemo(() => FOOD_CATEGORIES.filter((c) => c.id === 'all' || categoryCounts[c.id]), [categoryCounts]);

  const selectedCategoryLabel = useMemo(() => {
    const found = FOOD_CATEGORIES.find((c) => c.id === selectedCategoryId);
    return found ? found.label : selectedCategoryId.replace('-', ' ');
  }, [selectedCategoryId]);

  const handleResetFilters = () => {
    setSearchQuery('');
    setSelectedCategoryId('all');
    setSelectedDietary('all');
    setBudget(null);
    setSelectedVendorId('all');
  };

  if (isFoodLocked) {
    return <FoodLockedScreen message={bootstrapData?.data?.food_service_lock_message} />;
  }

  return (
    <div className="w-full flex flex-col gap-3.5 sm:gap-4 pb-24 select-none">
      {/* ======================================================== */}
      {/* 1. STUDENT HEADER — PERSONALIZED                         */}
      {/* ======================================================== */}
      <FoodStudentHeader />

      {/* ======================================================== */}
      {/* 2. SEARCH BAR                                            */}
      {/* ======================================================== */}
      <div className="relative z-10 -mt-14 px-0.5">
        <FoodSearchBar
          part="input"
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          selectedDietary={selectedDietary}
          onDietaryChange={setSelectedDietary}
          resultCount={filteredProducts.length}
        />
      </div>
      <FoodSearchBar
        part="filters"
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        selectedDietary={selectedDietary}
        onDietaryChange={setSelectedDietary}
        resultCount={filteredProducts.length}
      />

      {/* ======================================================== */}
      {/* 3. PROMOTIONAL BANNER (Compact, shown on default view)   */}
      {/* ======================================================== */}
      <OrdersPausedBanner scope="food" />

      {isBrowsingAll && <ActiveFoodOrdersStrip />}

      {/* ======================================================== */}
      {/* 4. QUICK FILTERS — categories + counters (sticky)        */}
      {/* ======================================================== */}
      {showCounters && budget === null && counters.length > 0 && (
        <section className="flex flex-col gap-2 pt-0.5">
          <div className="flex items-center justify-between px-0.5">
            <h2 className="text-sm font-black tracking-tight text-[#151515]">Campus Food Counters</h2>
            {selectedVendorId !== 'all' ? (
              <button onClick={() => setSelectedVendorId('all')} className="text-[11px] font-black text-[#FF6B00]">Show all ✕</button>
            ) : (
              <span className="text-[11px] font-bold text-gray-400">{counters.length} counters</span>
            )}
          </div>
          <div className="grid grid-cols-2 gap-3">
            {counters.map((c) => {
              const itemCount = products.filter((p) => p.vendorId === c.id).length;
              const closed = c.isAcceptingOrders === false || c.isOpenNow === false;
              const active = selectedVendorId === c.id;
              return (
                <button key={c.id} type="button" onClick={() => setSelectedVendorId(active ? 'all' : c.id)}
                  className={`relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#18181B] via-[#1E1E22] to-[#27272A] p-4 text-left text-white transition active:scale-[0.98] ${active ? 'ring-2 ring-[#FF6B00]' : ''} ${closed ? 'opacity-80' : ''}`}>
                  <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-[#FF6B00]/15 blur-2xl" />
                  <div className="relative flex items-center justify-between gap-2">
                    <span className={`rounded-full px-2.5 py-0.5 text-[9.5px] font-black uppercase tracking-wider text-white ${closed ? 'bg-zinc-600' : 'bg-[#FF6B00]'}`}>{c.isAcceptingOrders === false ? 'Closed' : c.isOpenNow === false ? 'Closed now' : 'Open'}</span>
                    <span className="text-[10px] font-semibold text-zinc-400">{closed ? 'Not taking orders' : `${itemCount} items`}</span>
                  </div>
                  <div className="relative mt-3">
                    <h3 className="truncate text-[15px] font-black uppercase tracking-tight">{c.name}</h3>
                    <p className="mt-0.5 line-clamp-1 text-[11px] text-zinc-400">{c.counterLocation || 'Campus counter'}</p>
                    <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-2.5 text-[11px] font-bold text-orange-400">
                      <span className="truncate">{closed ? ((c as any).announcement || 'Back soon') : c.rating ? `★ ${c.rating} (${c.ratingCount})` : 'Browse menu'}</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      <FoodChipsBar
        categories={chipCategories}
        selectedCategoryId={selectedCategoryId}
        onCategory={setSelectedCategoryId}
        counters={[]}
        selectedVendorId={selectedVendorId}
        onVendor={setSelectedVendorId}
        counts={categoryCounts}
      />

      {/* 5. BUDGET TILES — students decide by price first */}
      {(isBrowsingAll || budget) && <FoodBudgetTiles products={products} value={budget} onChange={setBudget} />}

      {isBrowsingAll && <FoodPromoBanner />}

      {isBrowsingAll ? (
        <div className="flex flex-col gap-6 pt-1">
          <FoodRail title="Most ordered this week" sub="Campus favourites" products={mostOrdered} />
          <FoodRail title="Meals under ₹100" icon={<span className="text-sm">💸</span>} sub="Pocket friendly" products={under100} />

          <FoodRail title="Combo deals" icon={<span className="text-sm">🔥</span>} sub="Save more when you eat together" products={comboDeals} />

          {sectionItems.map((sec) => (
            <section key={sec.id} className="flex flex-col gap-2.5">
              <div className="flex items-end justify-between px-0.5">
                <div>
                  <h2 className="flex items-center gap-1.5 text-sm font-black tracking-tight text-[#151515]"><span>{sec.emoji}</span>{sec.title}</h2>
                  <p className="text-[10.5px] font-semibold text-gray-400">{sec.note} · from ₹{Math.min(...sec.items.map((i) => i.price))}</p>
                </div>
                {sec.items.length > 4 && (
                  <button onClick={sec.onAll} className="inline-flex items-center gap-1 text-[11px] font-black text-[#FF6B00]">View all {sec.items.length}<ArrowRight className="h-3 w-3" /></button>
                )}
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                {sec.items.slice(0, 4).map((product) => <FoodProductCard key={product.id} product={product} onOpenDetails={handleOpenDetails} />)}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <div className="flex flex-col gap-2 pt-1">
          <div className="flex items-center justify-between px-0.5">
            <div>
              <h2 className="text-sm font-black tracking-tight text-[#151515]">
                {searchQuery ? `Search: "${searchQuery}"` : budget === 'u100' ? 'Under ₹100' : budget === 'u150' ? 'Under ₹150' : budget === 'platter' ? 'Platters' : selectedCategoryLabel}
              </h2>
              <span className="text-[11px] font-semibold text-gray-400">{filteredProducts.length} {filteredProducts.length === 1 ? 'dish' : 'dishes'} · cheapest first</span>
            </div>
            <button onClick={handleResetFilters} className="text-[11px] font-black text-[#FF6B00]">Show all</button>
          </div>

          {filteredProducts.length === 0 ? (
            <div className="flex w-full flex-col items-center justify-center gap-3 rounded-2xl border border-gray-100 bg-white p-8 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gray-100 text-gray-400"><SearchX className="h-6 w-6" /></div>
              <div>
                <h3 className="text-sm font-bold text-gray-900">Nothing matches</h3>
                <p className="mt-1 max-w-xs text-xs font-medium leading-relaxed text-gray-500">Try another word, or clear the filters.</p>
              </div>
              <button onClick={handleResetFilters} className="inline-flex items-center gap-1.5 rounded-xl bg-gray-100 px-3.5 py-1.5 text-xs font-bold text-gray-800"><RotateCcw className="h-3.5 w-3.5" />Clear filters</button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2.5">
              {[...filteredProducts].sort((x, y) => x.price - y.price).map((product) => <FoodProductCard key={product.id} product={product} onOpenDetails={handleOpenDetails} />)}
            </div>
          )}
        </div>
      )}

      {/* Campus Service Info Footer Pill */}
      <section className="mt-2 p-3.5 rounded-2xl bg-gray-50 border border-gray-150 flex items-start gap-3 text-xs text-gray-600">
        <Store className="w-4 h-4 text-[#FF6B00] shrink-0 mt-0.5" />
        <div className="flex flex-col gap-0.5">
          <strong className="text-gray-900 font-bold">
            Counter Pickup at Campus Kitchens
          </strong>
          <p className="text-[11px] text-gray-500 leading-relaxed font-medium">
            Food orders are prepared fresh at the canteen and dining hall counters. Orders are routed directly to the designated counter for instant token collection.
          </p>
        </div>
      </section>

      {/* Floating Bottom Cart Bar */}
      <FoodFloatingCartBar />

      {/* Product Detail Modal */}
      <FoodProductDetailModal
        product={selectedProductForModal}
        onClose={() => setSelectedProductForModal(null)}
      />

      {/* Multi-Vendor Conflict Modal */}
      <FoodVendorConflictModal />

      {/* Food Cart Drawer */}
      <FoodCartDrawer
        onOrderPlaced={() => setIsSuccessModalOpen(true)}
      />

      {/* Order Confirmation / Success Modal */}
      <FoodOrderSuccessModal
        isOpen={isSuccessModalOpen}
        onClose={() => setIsSuccessModalOpen(false)}
      />
    </div>
  );
}
