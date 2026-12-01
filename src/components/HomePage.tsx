import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { HalcyColourId } from '../data/halcyCatalog';
import { HalcySiteContent } from '../data/halcySiteStore';
import { CartItem, PageView } from '../types/navigation';
import { CatalogSection } from './CatalogSection';
import { ClothingRack3D } from './ClothingRack3D';
import { HeroInfinity3D } from './HeroInfinity3D';
import { EditableImage, EditableText } from './LiveVisualEditor';

interface HomePageProps {
  content: HalcySiteContent;
  editMode: boolean;
  onUpdateContent: (updater: (prev: HalcySiteContent) => HalcySiteContent) => void;
  onNavigate: (route: PageView) => void;
  onAddItemsToBag: (items: CartItem[]) => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  content,
  editMode,
  onUpdateContent,
  onNavigate,
  onAddItemsToBag,
}) => {
  const { hero, sections, categories, colours, products } = content;
  const homeCategories = categories.filter((c) => c.showOnHome !== false);
  const displayHomeCategories = homeCategories.length > 0 ? homeCategories : categories.slice(0, 4);

  const getCategoryCountText = (catId: string, countLabel?: string) => {
    const trimmed = (countLabel || '').trim();
    if (!trimmed || /^\d+\s*sản phẩm$/i.test(trimmed)) {
      const liveCount = products.filter((p) => p.category === catId).length;
      return `${liveCount} sản phẩm`;
    }
    return trimmed;
  };

  const isInfiniteCatStrip = displayHomeCategories.length > 4;
  const catTrackRef = useRef<HTMLDivElement>(null);
  const catDragRef = useRef({
    down: false,
    startX: 0,
    startScrollLeft: 0,
    dragged: false,
  });

  useEffect(() => {
    const el = catTrackRef.current;
    if (!el || !isInfiniteCatStrip) return;
    const initScroll = () => {
      const oneSet = el.scrollWidth / 3;
      if (oneSet > 0) {
        el.scrollLeft = oneSet;
      }
    };
    initScroll();
    const ro = new ResizeObserver(initScroll);
    ro.observe(el);
    return () => ro.disconnect();
  }, [isInfiniteCatStrip, displayHomeCategories.length]);

  const handleCatScrollWrap = () => {
    const el = catTrackRef.current;
    if (!el || !isInfiniteCatStrip) return;
    const oneSet = el.scrollWidth / 3;
    if (oneSet <= 0) return;
    if (el.scrollLeft < oneSet * 0.4) {
      el.scrollLeft += oneSet;
    } else if (el.scrollLeft > oneSet * 1.6) {
      el.scrollLeft -= oneSet;
    }
  };

  const stepCategoryStrip = (direction: -1 | 1) => {
    const el = catTrackRef.current;
    if (!el) return;
    const oneSet = el.scrollWidth / 3;
    if (oneSet > 0) {
      if (el.scrollLeft < oneSet * 0.5) el.scrollLeft += oneSet;
      else if (el.scrollLeft > oneSet * 1.5) el.scrollLeft -= oneSet;
    }
    const firstCard = el.firstElementChild as HTMLElement | null;
    const stepPx = firstCard ? firstCard.offsetWidth + 20 : el.clientWidth / 4;
    el.scrollBy({ left: direction * stepPx, behavior: 'smooth' });
  };

  return (
    <div className="w-full overflow-x-hidden">
      {/* 1. HERO — 3D Infinity Photo Ribbon weaving around The Mantis */}
      <section className="relative w-full bg-[#f6f5f2] overflow-hidden border-b border-[#141518]/10">
        <div className="relative w-full h-[48vh] min-h-[340px] sm:h-[68vh] sm:min-h-[480px] max-h-[780px]">
          <HeroInfinity3D
            products={products}
            categories={categories}
            editMode={editMode}
            onNavigate={onNavigate}
          />
        </div>

      </section>

      {/* 1.8 GIÁ TREO ĐỒ 3D TƯƠNG TÁC (TOÀN BỘ SẢN PHẨM HIỆN CÓ) */}
      <ClothingRack3D
        products={products}
        colours={colours}
        categories={categories}
        highlightedColour="all"
        onNavigate={onNavigate}
        onAddItemsToBag={onAddItemsToBag}
      />

      {/* 2. TOÀN BỘ SẢN PHẨM & BỘ LỌC */}
      <section className="border-b border-[#141518]/12">
        <CatalogSection
          content={content}
          editMode={editMode}
          onUpdateContent={onUpdateContent}
          onNavigate={onNavigate}
          initialColour="all"
          title="Toàn bộ sản phẩm"
          subtitle="Lọc nhanh theo danh mục, dòng đồ, sắp xếp và các gam màu chủ đạo."
          containerClassName="max-w-[1440px] mx-auto px-4 sm:px-9 py-14 sm:py-20"
        />
      </section>

      {/* 3. MUA SẮM THEO DANH MỤC */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-9 py-14 sm:py-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <h2 className="halcy-heading text-[34px] sm:text-[44px] text-[#141518]">
              <EditableText
                editMode={editMode}
                value={sections.categoryTitle}
                label="Tiêu đề Danh mục"
                onChange={(val) =>
                  onUpdateContent((prev) => ({
                    ...prev,
                    sections: { ...prev.sections, categoryTitle: val },
                  }))
                }
              />
            </h2>
            <p className="mt-2 text-[15px] text-[#5e6066]">
              <EditableText
                editMode={editMode}
                value={sections.categorySubtitle}
                label="Phụ đề Danh mục"
                onChange={(val) =>
                  onUpdateContent((prev) => ({
                    ...prev,
                    sections: { ...prev.sections, categorySubtitle: val },
                  }))
                }
              />
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              onNavigate({
                name: 'shop',
                heading: 'Tất cả sản phẩm',
                subheading: 'Mọi thiết kế trong các gam màu hài hoà với nhau.',
              })
            }
            className="text-[14px] font-medium text-[#141518] hover:text-[#6b2230] underline underline-offset-4 self-start sm:self-auto"
          >
            <EditableText
              editMode={editMode}
              value={sections.categoryCta}
              label="Liên kết Xem tất cả"
              onChange={(val) =>
                onUpdateContent((prev) => ({
                  ...prev,
                  sections: { ...prev.sections, categoryCta: val },
                }))
              }
            />
          </button>
        </div>

        {isInfiniteCatStrip ? (
          <div className="relative group/catstrip">
            <div
              ref={catTrackRef}
              onScroll={handleCatScrollWrap}
              onPointerDown={(e) => {
                if (editMode) return;
                const el = catTrackRef.current;
                if (!el) return;
                catDragRef.current = {
                  down: true,
                  startX: e.clientX,
                  startScrollLeft: el.scrollLeft,
                  dragged: false,
                };
              }}
              onPointerMove={(e) => {
                const st = catDragRef.current;
                if (!st.down) return;
                const el = catTrackRef.current;
                if (!el) return;
                const dx = e.clientX - st.startX;
                if (Math.abs(dx) > 6) st.dragged = true;
                el.scrollLeft = st.startScrollLeft - dx;
              }}
              onPointerUp={() => {
                catDragRef.current.down = false;
                window.setTimeout(() => {
                  catDragRef.current.dragged = false;
                }, 40);
              }}
              onPointerCancel={() => {
                catDragRef.current.down = false;
                catDragRef.current.dragged = false;
              }}
              onPointerLeave={() => {
                catDragRef.current.down = false;
              }}
              className={`flex gap-5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden select-none ${
                !editMode ? 'cursor-grab active:cursor-grabbing' : ''
              }`}
            >
              {[0, 1, 2].flatMap((copyIdx) =>
                displayHomeCategories.map((cat) => (
                  <div
                    key={`${copyIdx}-${cat.id}`}
                    onClick={() => {
                      if (editMode || catDragRef.current.dragged) return;
                      onNavigate({
                        name: 'shop',
                        category: cat.id,
                        heading: cat.name,
                        subheading: `${getCategoryCountText(cat.id, cat.countLabel)} · The Mantis`,
                      });
                    }}
                    className={`group relative w-[76%] sm:w-[calc((100%-20px)/2)] lg:w-[calc((100%-60px)/4)] shrink-0 aspect-[1024/1380] overflow-hidden rounded-[4px] bg-[#eceae6] text-left ${
                      !editMode ? 'cursor-pointer' : ''
                    }`}
                  >
                    <EditableImage
                      editMode={editMode}
                      src={cat.image}
                      alt={cat.name}
                      label={`Ảnh danh mục: ${cat.name}`}
                      loading="lazy"
                      onChange={(url) =>
                        onUpdateContent((prev) => ({
                          ...prev,
                          categories: prev.categories.map((c) =>
                            c.id === cat.id ? { ...c, image: url } : c
                          ),
                        }))
                      }
                      className={`w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03] ${
                        !editMode ? 'pointer-events-none' : ''
                      }`}
                    />
                    <div
                      className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2"
                      style={{
                        background:
                          'linear-gradient(180deg, rgba(20,21,24,0) 0%, rgba(20,21,24,0.68) 100%)',
                      }}
                    />
                    <div className="absolute inset-x-0 bottom-0 p-5 flex items-end justify-between text-[#f6f5f2]">
                      <div>
                        <h3 className="text-[20px] font-medium leading-tight">
                          <EditableText
                            editMode={editMode}
                            value={cat.name}
                            label="Tên danh mục"
                            onChange={(val) =>
                              onUpdateContent((prev) => ({
                                ...prev,
                                categories: prev.categories.map((c) =>
                                  c.id === cat.id ? { ...c, name: val } : c
                                ),
                              }))
                            }
                          />
                        </h3>
                        <p className="text-[13px] text-[#f6f5f2]/80 tabular-nums mt-0.5">
                          <EditableText
                            editMode={editMode}
                            value={
                              editMode
                                ? cat.countLabel
                                : getCategoryCountText(cat.id, cat.countLabel)
                            }
                            label={`Số lượng danh mục ${cat.name}`}
                            onChange={(val) =>
                              onUpdateContent((prev) => ({
                                ...prev,
                                categories: prev.categories.map((c) =>
                                  c.id === cat.id ? { ...c, countLabel: val } : c
                                ),
                              }))
                            }
                          />
                        </p>
                      </div>
                      <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                    </div>
                  </div>
                ))
              )}
            </div>

            <button
              type="button"
              onClick={() => stepCategoryStrip(-1)}
              aria-label="Danh mục trước"
              className="absolute left-3 top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full bg-[#f6f5f2] border border-[#141518]/20 text-[#141518] hover:bg-[#141518] hover:text-[#f6f5f2] flex items-center justify-center shadow-md transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => stepCategoryStrip(1)}
              aria-label="Danh mục tiếp theo"
              className="absolute right-3 top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full bg-[#f6f5f2] border border-[#141518]/20 text-[#141518] hover:bg-[#141518] hover:text-[#f6f5f2] flex items-center justify-center shadow-md transition-colors cursor-pointer"
            >
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {displayHomeCategories.map((cat) => (
              <div
                key={cat.id}
                onClick={() => {
                  if (!editMode) {
                    onNavigate({
                      name: 'shop',
                      category: cat.id,
                      heading: cat.name,
                      subheading: `${getCategoryCountText(cat.id, cat.countLabel)} · The Mantis`,
                    });
                  }
                }}
                className={`group relative aspect-[1024/1380] overflow-hidden rounded-[4px] bg-[#eceae6] text-left ${
                  !editMode ? 'cursor-pointer' : ''
                }`}
              >
                <EditableImage
                  editMode={editMode}
                  src={cat.image}
                  alt={cat.name}
                  label={`Ảnh danh mục: ${cat.name}`}
                  loading="lazy"
                  onChange={(url) =>
                    onUpdateContent((prev) => ({
                      ...prev,
                      categories: prev.categories.map((c) =>
                        c.id === cat.id ? { ...c, image: url } : c
                      ),
                    }))
                  }
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />
                <div
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2"
                  style={{
                    background:
                      'linear-gradient(180deg, rgba(20,21,24,0) 0%, rgba(20,21,24,0.68) 100%)',
                  }}
                />
                <div className="absolute inset-x-0 bottom-0 p-5 flex items-end justify-between text-[#f6f5f2]">
                  <div>
                    <h3 className="text-[20px] font-medium leading-tight">
                      <EditableText
                        editMode={editMode}
                        value={cat.name}
                        label="Tên danh mục"
                        onChange={(val) =>
                          onUpdateContent((prev) => ({
                            ...prev,
                            categories: prev.categories.map((c) =>
                              c.id === cat.id ? { ...c, name: val } : c
                            ),
                          }))
                        }
                      />
                    </h3>
                    <p className="text-[13px] text-[#f6f5f2]/80 tabular-nums mt-0.5">
                      <EditableText
                        editMode={editMode}
                        value={
                          editMode
                            ? cat.countLabel
                            : getCategoryCountText(cat.id, cat.countLabel)
                        }
                        label={`Số lượng danh mục ${cat.name}`}
                        onChange={(val) =>
                          onUpdateContent((prev) => ({
                            ...prev,
                            categories: prev.categories.map((c) =>
                              c.id === cat.id ? { ...c, countLabel: val } : c
                            ),
                          }))
                        }
                      />
                    </p>
                  </div>
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
