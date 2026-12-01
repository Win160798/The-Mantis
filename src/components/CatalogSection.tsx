import React, { useEffect, useMemo, useState } from 'react';
import {
  GarmentCategory,
  HalcyColourId,
  HalcyProduct,
} from '../data/halcyCatalog';
import { HalcySiteContent } from '../data/halcySiteStore';
import { PageView } from '../types/navigation';
import { ProductCard } from './ProductCard';

interface CatalogSectionProps {
  content: HalcySiteContent;
  editMode: boolean;
  onUpdateContent: (updater: (prev: HalcySiteContent) => HalcySiteContent) => void;
  onNavigate: (route: PageView) => void;
  initialGender?: 'All' | 'Men';
  initialCategory?: GarmentCategory | 'All';
  initialColour?: HalcyColourId | 'all';
  initialOnlyBestsellers?: boolean;
  syncToken?: unknown;
  title?: string;
  subtitle?: string;
  containerClassName?: string;
}

type SortOption = 'featured' | 'price-asc' | 'price-desc' | 'name-asc';

export const CatalogSection: React.FC<CatalogSectionProps> = ({
  content,
  editMode,
  onUpdateContent,
  onNavigate,
  initialGender = 'All',
  initialCategory = 'All',
  initialColour = 'all',
  initialOnlyBestsellers = false,
  syncToken,
  title,
  subtitle,
  containerClassName = 'max-w-[1440px] mx-auto px-4 sm:px-8 py-6 sm:py-8',
}) => {
  const { products, colours, categories } = content;
  const filterColours = colours.filter((c) => c.isCoreNine);
  const categoryOptions = [{ id: 'All', name: 'Tất cả' }, ...categories];

  const [gender, setGender] = useState<'All' | 'Men'>(initialGender);
  const [category, setCategory] = useState<GarmentCategory | 'All'>(initialCategory);
  const [colour, setColour] = useState<HalcyColourId | 'all'>(initialColour);
  const [onlyBestsellers, setOnlyBestsellers] = useState<boolean>(initialOnlyBestsellers);
  const [sortBy, setSortBy] = useState<SortOption>('featured');

  useEffect(() => {
    setGender(initialGender);
    setCategory(initialCategory);
    setColour(initialColour);
    setOnlyBestsellers(initialOnlyBestsellers);
  }, [initialGender, initialCategory, initialColour, initialOnlyBestsellers, syncToken]);

  const updateProductField = (
    productId: string,
    patch: Partial<HalcyProduct & { preserveUploadedImage?: boolean }>
  ) => {
    onUpdateContent((prev) => ({
      ...prev,
      products: prev.products.map((p) => (p.id === productId ? { ...p, ...patch } : p)),
    }));
  };

  const filteredProducts = useMemo(() => {
    let list = [...products];
    if (gender !== 'All') {
      list = list.filter((p) => p.gender === gender);
    }
    if (category !== 'All') {
      list = list.filter((p) => p.category === category);
    }
    if (colour !== 'all') {
      list = list.filter((p) => p.colours.includes(colour));
    }
    if (onlyBestsellers) {
      list = list.filter((p) => p.isBestseller);
    }

    if (sortBy === 'price-asc') {
      list.sort((a, b) => a.price - b.price);
    } else if (sortBy === 'price-desc') {
      list.sort((a, b) => b.price - a.price);
    } else if (sortBy === 'name-asc') {
      list.sort((a, b) => a.name.localeCompare(b.name));
    }
    return list;
  }, [products, gender, category, colour, onlyBestsellers, sortBy]);

  const clearFilters = () => {
    setGender('All');
    setCategory('All');
    setColour('all');
    setOnlyBestsellers(false);
  };

  return (
    <div className={containerClassName}>
      {title && (
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-8">
          <div>
            <h2 className="halcy-heading text-[34px] sm:text-[44px] text-[#141518]">{title}</h2>
            {subtitle && <p className="mt-2 text-[15px] text-[#5e6066]">{subtitle}</p>}
          </div>
        </div>
      )}

      {/* Filter Bar */}
      <div className="pb-5 border-b border-[#141518]/12 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            {categoryOptions.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(cat.id)}
                className={`px-3.5 py-1.5 text-[13px] font-medium transition-colors whitespace-nowrap ${
                  category === cat.id
                    ? 'bg-[#141518] text-[#f6f5f2]'
                    : 'bg-[#eceae6] text-[#141518] hover:bg-[#e1ded8]'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3">

            <select
              aria-label="Sắp xếp sản phẩm"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="bg-[#eceae6] border border-[#141518]/16 px-3 py-1.5 text-[13px] text-[#141518] focus:outline-none focus:border-[#6b2230]"
            >
              <option value="featured">Sắp xếp: Nổi bật</option>
              <option value="price-asc">Giá: Thấp đến cao</option>
              <option value="price-desc">Giá: Cao đến thấp</option>
              <option value="name-asc">Tên: A đến Z</option>
            </select>
          </div>
        </div>


      </div>

      {filteredProducts.length === 0 ? (
        <div className="py-20 text-center">
          {products.length === 0 ? (
            <>
              <p className="text-[18px] text-[#141518]">
                Chưa có sản phẩm nào trong cửa hàng.
              </p>
              <p className="mt-2 text-[14px] text-[#5e6066]">
                Vào mục Quản trị SP để bắt đầu thêm sản phẩm, hình ảnh và giá bán (VNĐ).
              </p>
              <button
                type="button"
                onClick={() => onNavigate({ name: 'admin' })}
                className="mt-6 px-6 py-3 bg-[#141518] text-[#f6f5f2] text-[14px] font-medium rounded-[4px] hover:bg-[#6b2230] transition-colors"
              >
                Vào Quản trị SP để thêm sản phẩm
              </button>
            </>
          ) : (
            <>
              <p className="text-[18px] text-[#141518]">
                Không có sản phẩm nào phù hợp với bộ lọc hiện tại.
              </p>
              <p className="mt-2 text-[14px] text-[#5e6066]">
                Hãy thử bỏ chọn màu sắc hoặc danh mục để xem toàn bộ bộ sưu tập.
              </p>
              <button
                type="button"
                onClick={clearFilters}
                className="mt-6 px-6 py-3 bg-[#141518] text-[#f6f5f2] text-[14px] font-medium hover:bg-[#6b2230]"
              >
                Đặt lại tất cả bộ lọc
              </button>
            </>
          )}
        </div>
      ) : (
        <div
          key={`${gender}-${category}-${colour}-${onlyBestsellers}-${sortBy}`}
          className="pt-8 grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-x-3 sm:gap-x-6 gap-y-8 sm:gap-y-11 catalog-grid-animate"
        >
          {filteredProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              colours={colours}
              editMode={editMode}
              onUpdateProduct={updateProductField}
              initialColour={colour !== 'all' ? colour : undefined}
              onOpenProduct={(id, cid) =>
                onNavigate({ name: 'product', productId: id, colourId: cid })
              }
            />
          ))}
        </div>
      )}
    </div>
  );
};
