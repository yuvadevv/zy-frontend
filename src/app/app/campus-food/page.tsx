'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { ActiveFoodOrdersStrip } from '@/features/food/components/ActiveFoodOrdersStrip';
import { FoodStudentHeader } from '@/features/food/components/FoodStudentHeader';
import { FoodSearchBar } from '@/features/food/components/FoodSearchBar';
import { FoodPromoBanner } from '@/features/food/components/FoodPromoBanner';
import { FoodCategoryTiles } from '@/features/food/components/FoodCategoryTiles';
import { FoodProductCard } from '@/features/food/components/FoodProductCard';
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
    const t = setInterval(load, 30000);
    return () => clearInterval(t);
  }, []);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState('all');
  const [selectedDietary, setSelectedDietary] = useState<DietaryType | 'all'>('all');
  const [showAllPopular, setShowAllPopular] = useState(false);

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
    const poll = setInterval(() => fetchLiveProducts(true), 20000);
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

      // 1. Dietary filter
      if (selectedDietary !== 'all' && product.dietary !== selectedDietary) {
        return false;
      }

      // 2. Category filter
      if (selectedCategoryId !== 'all') {
        // Match exact category or mapped category
        if (selectedCategoryId === 'meals' && (product.categoryId === 'meals' || product.categoryId === 'veg-meals')) {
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
  }, [products, searchQuery, selectedCategoryId, selectedDietary, selectedVendorId]);

  // Check if student is browsing the default curated feed
  const isBrowsingAll = selectedCategoryId === 'all' && !searchQuery.trim() && selectedDietary === 'all' && selectedVendorId === 'all';
  const showCounters = selectedCategoryId === 'all' && !searchQuery.trim() && selectedDietary === 'all';

  // Curated section groupings for Chopsticks & Campus Catalogue
  const popularItems = useMemo(() => {
    return products.filter((p) => p.isPopular);
  }, [products]);

  const displayedPopular = showAllPopular ? popularItems : popularItems.slice(0, 4);

  // 1. Biryani Specials
  const biryaniSpecials = useMemo(() => {
    return products.filter((p) => p.categoryId === 'biryani');
  }, [products]);

  // 2. Fried Rice
  const friedRiceItems = useMemo(() => {
    return products.filter((p) => p.categoryId === 'fried-rice');
  }, [products]);

  // 3. Noodles
  const noodleItems = useMemo(() => {
    return products.filter((p) => p.categoryId === 'noodles');
  }, [products]);

  // 4. Starters & Manchurian
  const starterItems = useMemo(() => {
    return products.filter((p) => p.categoryId === 'starters');
  }, [products]);

  // 5. Pizza
  const pizzaItems = useMemo(() => products.filter((p) => p.categoryId === 'pizza'), [products]);

  // 6. Sides & Drinks
  const sideItems = useMemo(() => products.filter((p) => p.categoryId === 'sides'), [products]);

  const selectedCategoryLabel = useMemo(() => {
    const found = FOOD_CATEGORIES.find((c) => c.id === selectedCategoryId);
    return found ? found.label : selectedCategoryId.replace('-', ' ');
  }, [selectedCategoryId]);

  const handleResetFilters = () => {
    setSearchQuery('');
    setSelectedCategoryId('all');
    setSelectedDietary('all');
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
      {isBrowsingAll && <FoodPromoBanner />}

      {isBrowsingAll && <ActiveFoodOrdersStrip />}

      {/* ======================================================== */}
      {/* 3.5. CAMPUS FOOD COUNTERS                                */}
      {/* ======================================================== */}
      {showCounters && counters.length > 0 && (
        <section className="flex flex-col gap-2 pt-0.5">
          <div className="flex items-center justify-between px-0.5">
            <h2 className="text-xs sm:text-[13px] font-black uppercase tracking-wider text-gray-900">Campus Food Counters</h2>
            {selectedVendorId !== 'all' ? (
              <button onClick={() => setSelectedVendorId('all')} className="text-[11px] font-black text-[#FF6B00]">Show all ✕</button>
            ) : (
              <span className="text-[11px] font-bold text-gray-400">{counters.length} Active Counters</span>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3 sm:gap-3.5">
            {counters.map((c) => {
              const itemCount = products.filter((p) => p.vendorId === c.id).length;
              const closed = c.isAcceptingOrders === false || c.isOpenNow === false;
              const active = selectedVendorId === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSelectedVendorId(active ? 'all' : c.id)}
                  className={`relative overflow-hidden rounded-2xl text-left bg-gradient-to-br from-[#18181B] via-[#1E1E22] to-[#27272A] text-white p-4 flex flex-col justify-between shadow-lg shadow-black/10 border min-h-[148px] active:scale-[0.98] transition-all group ${active ? 'border-[#FF6B00] ring-2 ring-[#FF6B00]/40' : 'border-white/10'} ${closed ? 'opacity-80' : ''}`}
                >
                  <div className="absolute -right-6 -top-6 w-24 h-24 rounded-full bg-[#FF6B00]/15 blur-2xl pointer-events-none" />
                  <div className="flex items-center justify-between gap-2 relative z-10">
                    <span className={`text-[9.5px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full text-white ${closed ? 'bg-zinc-600' : 'bg-[#FF6B00]'}`}>
                      {c.isAcceptingOrders === false ? 'Closed' : c.isOpenNow === false ? 'Closed now' : 'Open'}
                    </span>
                    <span className="text-[10px] text-zinc-400 font-semibold">{closed ? 'Not taking orders' : `${itemCount} Items`}</span>
                  </div>
                  <div className="relative z-10 mt-3">
                    <h3 className="text-[15px] sm:text-base font-black text-white tracking-tight uppercase group-hover:text-orange-300 transition-colors truncate">{c.name}</h3>
                    <p className="text-[11px] text-zinc-400 line-clamp-1 mt-0.5">{c.counterLocation || 'Campus counter'}</p>
                    <div className="mt-3 pt-2.5 border-t border-white/10 flex items-center justify-between text-[11px] font-bold text-orange-400">
                      <span className="truncate">{closed ? ((c as any).announcement || 'Back soon') : c.rating ? `★ ${c.rating} (${c.ratingCount})` : 'Browse menu'}</span>
                      <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* ======================================================== */}
      {/* 4. FOOD CATEGORIES                                       */}
      {/* ======================================================== */}
      <FoodCategoryTiles
        selectedCategoryId={selectedCategoryId}
        onSelectCategory={setSelectedCategoryId}
      />

      {/* ======================================================== */}
      {/* 5. FEED CONTENT: POPULAR ON CAMPUS OR FILTERED RESULTS    */}
      {/* ======================================================== */}
      {isBrowsingAll ? (
        // DEFAULT CURATED FEED
        <div className="flex flex-col gap-6 pt-1">
          {/* Section: 🔥 Popular on Campus */}
          <section className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between px-0.5">
              <div className="flex items-center gap-1.5">
                <span className="text-sm">🔥</span>
                <h2 className="text-sm sm:text-base font-black text-[#151515] tracking-tight">
                  Popular on Campus
                </h2>
              </div>
              <button
                onClick={() => setShowAllPopular((prev) => !prev)}
                className="inline-flex items-center gap-1 text-[11px] font-black text-[#FF6B00] hover:text-orange-700 active:scale-95 transition"
              >
                <span>{showAllPopular ? 'Show Less' : 'View All'}</span>
                <ArrowRight className="w-3 h-3 stroke-[2.5]" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
              {displayedPopular.map((product) => (
                <FoodProductCard
                  key={product.id}
                  product={product}
                  onOpenDetails={handleOpenDetails}
                />
              ))}
            </div>
          </section>

          {/* Section 1: Biryani Specials */}
          {biryaniSpecials.length > 0 && (
            <section className="flex flex-col gap-2.5">
              <div className="flex items-center justify-between px-0.5">
                <div className="flex items-center gap-1.5">
                  <Flame className="w-4 h-4 text-orange-500 stroke-[2.4]" />
                  <h2 className="text-sm sm:text-base font-black text-[#151515] tracking-tight">
                    Biryani Specials
                  </h2>
                </div>
                <span className="text-[10px] font-bold text-orange-700 bg-orange-50 px-2 py-0.5 rounded-full border border-orange-200">
                  Dum & Fry
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                {biryaniSpecials.map((product) => (
                  <FoodProductCard
                    key={product.id}
                    product={product}
                    onOpenDetails={handleOpenDetails}
                  />
                ))}
              </div>
            </section>
          )}

          {/* Section 2: Fried Rice */}
          {friedRiceItems.length > 0 && (
            <section className="flex flex-col gap-2.5">
              <div className="flex items-center justify-between px-0.5">
                <div className="flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-emerald-600 stroke-[2.4]" />
                  <h2 className="text-sm sm:text-base font-black text-[#151515] tracking-tight">
                    Wok Fried Rice
                  </h2>
                </div>
                <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                  High Flame Tossed
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                {friedRiceItems.map((product) => (
                  <FoodProductCard
                    key={product.id}
                    product={product}
                    onOpenDetails={handleOpenDetails}
                  />
                ))}
              </div>
            </section>
          )}

          {/* Section 3: Wok Noodles */}
          {noodleItems.length > 0 && (
            <section className="flex flex-col gap-2.5">
              <div className="flex items-center justify-between px-0.5">
                <div className="flex items-center gap-1.5">
                  <Utensils className="w-4 h-4 text-amber-600 stroke-[2.4]" />
                  <h2 className="text-sm sm:text-base font-black text-[#151515] tracking-tight">
                    Wok Noodles
                  </h2>
                </div>
                <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                  Street Style
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                {noodleItems.map((product) => (
                  <FoodProductCard
                    key={product.id}
                    product={product}
                    onOpenDetails={handleOpenDetails}
                  />
                ))}
              </div>
            </section>
          )}

          {/* Section 4: Starters & Manchurian */}
          {starterItems.length > 0 && (
            <section className="flex flex-col gap-2.5">
              <div className="flex items-center justify-between px-0.5">
                <div className="flex items-center gap-1.5">
                  <Flame className="w-4 h-4 text-rose-600 stroke-[2.4]" />
                  <h2 className="text-sm sm:text-base font-black text-[#151515] tracking-tight">
                    Starters & Manchurian
                  </h2>
                </div>
                <span className="text-[10px] font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded-full border border-rose-200">
                  Hot & Sizzling
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                {starterItems.map((product) => (
                  <FoodProductCard
                    key={product.id}
                    product={product}
                    onOpenDetails={handleOpenDetails}
                  />
                ))}
              </div>
            </section>
          )}

          {pizzaItems.length > 0 && (
            <section className="flex flex-col gap-2.5">
              <div className="flex items-center justify-between px-0.5">
                <div className="flex items-center gap-1.5">
                  <Flame className="w-4 h-4 text-orange-500 stroke-[2.4]" />
                  <h2 className="text-sm sm:text-base font-black text-[#151515] tracking-tight">
                    Pizza Hub Pizzas
                  </h2>
                </div>
                <span className="text-[10px] font-bold text-orange-700 bg-orange-50 px-2 py-0.5 rounded-full border border-orange-200">
                  Fresh & Cheesy
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                {pizzaItems.map((product) => (
                  <FoodProductCard
                    key={product.id}
                    product={product}
                    onOpenDetails={handleOpenDetails}
                  />
                ))}
              </div>
            </section>
          )}

          {sideItems.length > 0 && (
            <section className="flex flex-col gap-2.5">
              <div className="flex items-center justify-between px-0.5">
                <div className="flex items-center gap-1.5">
                  <Flame className="w-4 h-4 text-orange-500 stroke-[2.4]" />
                  <h2 className="text-sm sm:text-base font-black text-[#151515] tracking-tight">
                    Sides & Drinks
                  </h2>
                </div>
                <span className="text-[10px] font-bold text-orange-700 bg-orange-50 px-2 py-0.5 rounded-full border border-orange-200">
                  Add-ons
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                {sideItems.map((product) => (
                  <FoodProductCard
                    key={product.id}
                    product={product}
                    onOpenDetails={handleOpenDetails}
                  />
                ))}
              </div>
            </section>
          )}
        </div>
      ) : (
        // FILTERED LIST OR SEARCH RESULTS
        <div className="flex flex-col gap-3 pt-1">
          <div className="flex items-center justify-between px-0.5">
            <div>
              <h2 className="text-sm sm:text-base font-black text-[#151515] tracking-tight">
                {searchQuery
                  ? `Search: "${searchQuery}"`
                  : `Category: ${selectedCategoryLabel}`}
              </h2>
              <span className="text-[11px] font-semibold text-gray-400">
                {filteredProducts.length} {filteredProducts.length === 1 ? 'item available' : 'items available'}
              </span>
            </div>

            <button
              onClick={handleResetFilters}
              className="text-[11px] font-bold text-[#FF6B00] hover:underline"
            >
              Show All Foods
            </button>
          </div>

          {filteredProducts.length === 0 ? (
            // Clean empty search state
            <div className="w-full rounded-2xl bg-white border border-gray-150 p-8 flex flex-col items-center justify-center text-center gap-3 shadow-xs">
              <div className="w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center text-gray-400">
                <SearchX className="w-6 h-6 stroke-[1.8]" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-gray-900">
                  No matching food items found
                </h3>
                <p className="text-xs text-gray-500 font-medium mt-1 max-w-xs leading-relaxed">
                  Try searching with a different keyword or reset your dietary and category filters.
                </p>
              </div>
              <button
                onClick={handleResetFilters}
                className="mt-1 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-xs font-bold text-gray-800 transition active:scale-95"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset All Filters</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
              {filteredProducts.map((product) => (
                <FoodProductCard
                  key={product.id}
                  product={product}
                  onOpenDetails={handleOpenDetails}
                />
              ))}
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
