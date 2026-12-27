'use client';

import { useOrdersPaused } from '@/features/bootstrap/hooks/useOrdersPaused';
import { flyToCart } from '../utils/flyToCart';
import React from 'react';
import { useRouter } from 'next/navigation';
import { Plus, Minus, Star, Heart } from 'lucide-react';
import { useFoodLikes } from '../hooks/useFoodLikes';
import { FoodProduct } from '../types';
import { DietaryBadge } from './DietaryBadge';
import { useFoodCart } from '../store/useFoodCart';
import { APP_ROUTES } from '@/constants/routes';
import { getProductFallbackImage } from '../config/sampleMenu';

interface FoodProductCardProps {
  product: FoodProduct;
  onOpenDetails?: (product: FoodProduct) => void;
}

export const FoodProductCard: React.FC<FoodProductCardProps> = ({
  product,
  onOpenDetails,
}) => {
  const router = useRouter();
  const { getItemQuantity, addItem, updateQuantity } = useFoodCart();
  const { isLiked, toggle } = useFoodLikes();
  const liked = isLiked(product.id);
  const quantity = getItemQuantity(product.id);
  const soldOut = product.isAvailable === false || (typeof product.stock === 'number' && product.stock <= 0);
  const { paused } = useOrdersPaused('food');
  const fewLeft = !soldOut && typeof product.stock === 'number' && product.stock > 0 && product.stock <= 10;

  const handleCardClick = () => {
    if (onOpenDetails) {
      onOpenDetails(product);
    } else {
      router.push(APP_ROUTES.FOOD.PRODUCT_DETAIL(product.id));
    }
  };

  const handleAdd = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (soldOut || paused) return;
    flyToCart(e.currentTarget as HTMLElement, product.image);
    addItem(product, 1);
  };

  const handleIncrement = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (soldOut || (typeof product.stock === 'number' && quantity >= product.stock)) return;
    flyToCart(e.currentTarget as HTMLElement, product.image);
    addItem(product, 1);
  };

  const handleDecrement = (e: React.MouseEvent) => {
    e.stopPropagation();
    updateQuantity(product.id, quantity - 1);
  };

  const [imgError, setImgError] = React.useState(false);

  // Short clean label for counter location
  const counterTag = product.vendorName === 'CHOPSTICKS' || product.counterLocation.includes('Chopsticks')
    ? 'CHOPSTICKS'
    : (product.vendorName || 'Counter');

  // Guaranteed valid food image URL (falls back to offline SVG vector illustration)
  const isUnsplash = Boolean(product.image && typeof product.image === 'string' && product.image.includes('images.unsplash.com'));
  const imageSrc =
    !imgError && !isUnsplash && product.image && typeof product.image === 'string' && product.image.trim().length > 0
      ? product.image.trim()
      : getProductFallbackImage(product.id, product.categoryId, product.name);

  return (
    <div
      data-dish-card
      onClick={handleCardClick}
      className="group relative w-full h-full bg-white rounded-3xl border border-gray-100 shadow-[0_4px_16px_rgba(0,0,0,0.06)] hover:shadow-lg transition-all flex flex-col overflow-hidden cursor-pointer select-none"
    >
      {/* 1. Food Image with Aspect Ratio & Badges */}
      <div className="relative w-full aspect-[4/3] bg-gray-100 overflow-hidden shrink-0">
        <img
          src={imageSrc}
          alt={product.name}
          className={`w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 ${soldOut ? 'grayscale opacity-60' : ''}`}
          loading="lazy"
          decoding="async"
          onError={() => setImgError(true)}
        />

        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black/35 to-transparent" />

        {/* Dietary Badge (Top-Left) */}
        <div className="absolute top-2 left-2 z-10 p-1 bg-white/95 backdrop-blur-xs rounded-md shadow-xs flex items-center justify-center">
          <DietaryBadge type={product.dietary} size="sm" />
        </div>

        {/* Sold-out ribbon */}
        {soldOut && (
          <div className="absolute inset-x-0 bottom-0 z-10 bg-rose-600 text-white text-center text-[10px] font-black tracking-widest py-1">
            SOLD OUT
          </div>
        )}
        {/* Stock pill: always shows how many are left */}
        {!soldOut && typeof product.stock === 'number' && (
          <div className={`absolute bottom-2 left-2 z-10 px-2 py-0.5 rounded-full text-white text-[10px] font-black ${fewLeft ? 'bg-amber-500' : 'bg-black/55 backdrop-blur-xs'}`}>
            {fewLeft ? `Only ${product.stock} left` : `${product.stock} left`}
          </div>
        )}

        {/* Like button */}
        <button
          type="button"
          onClick={(e) => { e.stopPropagation(); toggle(product.id); }}
          aria-label={liked ? 'Remove from favourites' : 'Add to favourites'}
          aria-pressed={liked}
          className="absolute bottom-2 right-2 z-10 w-8 h-8 rounded-full bg-white/95 shadow-sm flex items-center justify-center active:scale-90 transition"
        >
          <Heart className={`w-4 h-4 ${liked ? 'fill-rose-500 text-rose-500' : 'text-gray-500'}`} />
        </button>

        {/* Counter Tag (Top-Right) */}
        <div className="absolute top-2 right-2 z-10 px-1.5 py-0.5 bg-black/65 backdrop-blur-xs rounded-md text-[9px] font-bold text-white tracking-wide shadow-xs truncate max-w-[85px]">
          {counterTag}
        </div>
      </div>

      {/* Card content */}
      <div className="px-3 pt-2.5 pb-3 flex-1 flex flex-col gap-1.5">
        {/* Name + rating */}
        <div className="flex flex-col gap-1">
          <h3 className="text-[13.5px] font-extrabold text-[#151515] group-hover:text-[#FF6B00] transition-colors leading-[1.2] line-clamp-2">
            {product.name}
          </h3>
          {product.isCombo && product.comboItems?.length ? <p className="text-[10.5px] text-gray-500 line-clamp-2"><b className="text-[#FF6B00]">COMBO{(product.comboSavings || 0) > 0 ? ` · save ₹${product.comboSavings}` : ''}</b> · {product.comboItems.map((c) => `${c.qty > 1 ? c.qty + '× ' : ''}${c.name}`).join(' + ')}</p> : null}
          {product.rating ? (
            <span className="self-start inline-flex items-center gap-1 text-[10.5px] font-black text-amber-700 bg-amber-50 border border-amber-200/70 rounded-full px-1.5 py-px">
              <Star className="w-2.5 h-2.5 fill-amber-400 text-amber-400" />{product.rating}
              <span className="text-amber-700/60 font-semibold">({product.ratingCount})</span>
            </span>
          ) : (
            <span className="self-start text-[10px] font-black uppercase tracking-wider text-emerald-700 bg-emerald-50 border border-emerald-200/70 rounded-full px-1.5 py-px">New</span>
          )}
        </div>

        {/* Description */}
        <p className="text-[11px] text-gray-500 font-medium leading-snug line-clamp-2">
          {product.description || 'Freshly prepared at campus counter.'}
        </p>

        {/* Price + ADD */}
        <div className="mt-auto pt-2 flex items-center justify-between gap-2">
          <div className="flex items-baseline gap-1 min-w-0">
            <span className="text-base font-black text-[#151515] tracking-tight">₹{product.price}</span>
            {product.isMeal && (
              <span className="text-[9px] font-bold text-[#FF6B00] bg-orange-50 px-1 rounded border border-orange-200/60">Meal</span>
            )}
          </div>

          <div className="shrink-0">
            {soldOut || paused ? (
              <span className="px-3 py-1.5 rounded-full bg-gray-100 text-gray-400 text-[10.5px] font-black uppercase tracking-wide border border-gray-200">
                {soldOut ? 'Sold out' : 'Paused'}
              </span>
            ) : quantity === 0 ? (
              <button
                onClick={handleAdd}
                className="h-8 pl-3.5 pr-3 bg-[#FF6B00] hover:bg-orange-600 text-white rounded-full text-[11.5px] font-black uppercase tracking-wider shadow-md shadow-orange-500/25 active:scale-95 transition-all flex items-center gap-1 cursor-pointer"
                aria-label={`Add ${product.name} to cart`}
              >
                <span>Add</span>
                <Plus className="w-3.5 h-3.5 stroke-[3]" />
              </button>
            ) : (
              <div className="h-8 inline-flex items-center bg-[#151515] text-white rounded-full shadow-md text-xs font-bold px-1">
                <button onClick={handleDecrement} className="w-6 h-6 flex items-center justify-center rounded-full hover:text-[#FF6B00] active:scale-90 transition cursor-pointer" aria-label="Decrease quantity">
                  <Minus className="w-3 h-3 stroke-[3]" />
                </button>
                <span className="px-1 font-black text-xs min-w-[18px] text-center">{quantity}</span>
                <button onClick={handleIncrement} className="w-6 h-6 flex items-center justify-center rounded-full hover:text-[#FF6B00] active:scale-90 transition cursor-pointer" aria-label="Increase quantity">
                  <Plus className="w-3 h-3 stroke-[3]" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
