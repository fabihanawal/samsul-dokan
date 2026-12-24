import React from 'react';
import { Plus } from 'lucide-react';
import { Product } from '../types';
import { ProductImage } from './ProductImage';

interface ProductCardProps {
  product: Product;
  onAddToCart: (p: Product) => void;
  onQuickView: () => void;
}

const ProductCard: React.FC<ProductCardProps> = ({ product, onAddToCart, onQuickView }) => {
  const isOutOfStock = product.stock !== undefined && product.stock <= 0;
  const hasDiscount = Boolean(product.originalPrice && product.originalPrice > product.price);
  const discountPercent = hasDiscount
    ? Math.round(((product.originalPrice! - product.price) / product.originalPrice!) * 100)
    : 0;

  return (
    <article
      className={`group bg-white border border-[#E2E6E1] rounded-2xl overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5 ${
        isOutOfStock ? 'opacity-75' : ''
      }`}
    >
      <div
        onClick={onQuickView}
        className="relative aspect-[4/3] w-full overflow-hidden bg-[#F1F3EF] cursor-pointer"
      >
        <ProductImage
          src={product.image}
          alt={product.name}
          category={product.category}
          className={`w-full h-full object-cover transition-transform duration-300 ${
            isOutOfStock ? 'grayscale-[40%]' : 'group-hover:scale-[1.03]'
          }`}
        />
        {hasDiscount && !isOutOfStock && (
          <span className="absolute top-3 left-3 bg-[#141C18] text-white text-[11px] font-medium px-2 py-0.5 rounded-md tabular-nums">
            -{discountPercent}%
          </span>
        )}
        {isOutOfStock && (
          <span className="absolute top-3 left-3 bg-white/95 text-red-700 text-[11px] font-semibold px-2 py-0.5 rounded-md border border-red-200">
            স্টক শেষ
          </span>
        )}
      </div>

      <div className="p-4 flex flex-col flex-1">
        <div className="flex items-center gap-1.5 text-xs text-[#6C7771] mb-1">
          <span>{product.category}</span>
          <span aria-hidden="true">·</span>
          <span>প্রতি {product.unit}</span>
        </div>

        <h4
          onClick={onQuickView}
          className="text-[15px] font-semibold text-[#141C18] leading-snug line-clamp-2 cursor-pointer hover:text-[#0F5C3F] transition-colors mb-3"
        >
          {product.name}
        </h4>

        <div className="mt-auto flex items-end justify-between gap-2 pt-2 border-t border-[#F1F3EF]">
          <div className="flex items-baseline gap-2">
            <span className="font-mono-tabular text-base font-semibold text-[#141C18]">
              ৳{product.price}
            </span>
            {hasDiscount && (
              <span className="font-mono-tabular text-xs text-[#6C7771] line-through">
                ৳{product.originalPrice}
              </span>
            )}
          </div>

          <button
            type="button"
            disabled={isOutOfStock}
            onClick={(e) => {
              e.stopPropagation();
              onAddToCart(product);
            }}
            className={`h-9 px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 ${
              isOutOfStock
                ? 'bg-[#F1F3EF] text-[#6C7771] cursor-not-allowed'
                : 'bg-[#EBF4F0] text-[#0F5C3F] hover:bg-[#0F5C3F] hover:text-white'
            }`}
          >
            <Plus size={14} />
            <span>যোগ</span>
          </button>
        </div>
      </div>
    </article>
  );
};

export default ProductCard;
