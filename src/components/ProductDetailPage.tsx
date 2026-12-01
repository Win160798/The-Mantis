import React, { useState, useEffect } from 'react';
import { Check, Plus, Ruler, Trash2, X } from 'lucide-react';
import {
  ColourVariantImages,
  GENDER_LABELS,
  HalcyColourId,
  HalcyProduct,
  formatVnd,
  getCategoryLabel,
  getProductImagesForColour,
} from '../data/halcyCatalog';
import { HalcySiteContent, getColourFromList } from '../data/halcySiteStore';
import { CartItem, PageView } from '../types/navigation';
import { EditableImage, EditableText } from './LiveVisualEditor';
import { ProductCard } from './ProductCard';

interface ProductDetailPageProps {
  content: HalcySiteContent;
  editMode: boolean;
  onUpdateContent: (updater: (prev: HalcySiteContent) => HalcySiteContent) => void;
  productId: string;
  initialColourId?: HalcyColourId;
  onNavigate: (route: PageView) => void;
  onAddItemsToBag: (items: CartItem[]) => void;
}

export const ProductDetailPage: React.FC<ProductDetailPageProps> = ({
  content,
  editMode,
  onUpdateContent,
  productId,
  initialColourId,
  onNavigate,
  onAddItemsToBag,
}) => {
  const { products, colours } = content;
  const product = products.find((p) => p.id === productId) || products[0];

  const [selectedColour, setSelectedColour] = useState<HalcyColourId>(
    product
      ? initialColourId && product.colours.includes(initialColourId)
        ? initialColourId
        : product.defaultColour
      : 'oxblood'
  );
  const [selectedSize, setSelectedSize] = useState<string>(
    product
      ? product.sizes.includes('M')
        ? 'M'
        : product.sizes.includes('S')
        ? 'S'
        : product.sizes[0] || 'M'
      : 'M'
  );
  const [addedFeedback, setAddedFeedback] = useState(false);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'details' | 'fabric'>('details');
  const [zoomedImage, setZoomedImage] = useState<string | null>(null);

  useEffect(() => {
    if (!product) return;
    setSelectedColour(
      initialColourId && product.colours.includes(initialColourId)
        ? initialColourId
        : product.defaultColour
    );
    setSelectedSize(
      product.sizes.includes('M')
        ? 'M'
        : product.sizes.includes('S')
        ? 'S'
        : product.sizes[0] || 'M'
    );
    setAddedFeedback(false);
  }, [productId, initialColourId, product]);

  if (!product) {
    return (
      <div className="max-w-[1440px] mx-auto px-4 sm:px-9 py-20 text-center space-y-4">
        <h1 className="halcy-heading text-[28px] text-[#141518]">Chưa có sản phẩm nào</h1>
        <p className="text-[14px] text-[#5e6066]">
          Hãy vào trang Quản trị SP để thêm sản phẩm đầu tiên của bạn.
        </p>
        <div className="pt-2 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate({ name: 'admin' })}
            className="px-5 py-2.5 bg-[#6b2230] text-[#f6f5f2] text-[13px] font-medium rounded-[4px] hover:bg-[#521822]"
          >
            Vào Quản trị SP
          </button>
          <button
            type="button"
            onClick={() => onNavigate({ name: 'home' })}
            className="px-5 py-2.5 border border-[#141518]/20 text-[#141518] text-[13px] font-medium rounded-[4px] hover:border-[#141518]"
          >
            Về trang chủ
          </button>
        </div>
      </div>
    );
  }

  const updateProductField = (
    pid: string,
    patch: Partial<HalcyProduct & { preserveUploadedImage?: boolean }>
  ) => {
    onUpdateContent((prev) => ({
      ...prev,
      products: prev.products.map((p) => (p.id === pid ? { ...p, ...patch } : p)),
    }));
  };

  const updateVariantImages = (colourId: string, patch: Partial<ColourVariantImages>) => {
    const prevMap = product.colourImages || {};
    const isDefault = colourId === product.defaultColour;
    const baseVariant: ColourVariantImages = prevMap[colourId] || {
      frontImage: isDefault ? product.frontImage : '',
      backImage: isDefault ? product.backImage : '',
      galleryImages: isDefault ? product.galleryImages || [] : [],
    };
    const nextVariant: ColourVariantImages = { ...baseVariant, ...patch };
    const topSync: Partial<HalcyProduct> = isDefault
      ? {
          frontImage: nextVariant.frontImage ?? product.frontImage,
          backImage: nextVariant.backImage ?? '',
          galleryImages: nextVariant.galleryImages ?? [],
        }
      : {};
    updateProductField(product.id, {
      ...topSync,
      colourImages: { ...prevMap, [colourId]: nextVariant },
    });
  };

  const relatedProducts = products
    .filter((p) => p.id !== product.id && p.colours.includes(selectedColour))
    .slice(0, 4);

  const handleAdd = () => {
    onAddItemsToBag([
      {
        productId: product.id,
        colourId: selectedColour,
        size: selectedSize,
        quantity: 1,
      },
    ]);
    setAddedFeedback(true);
    setTimeout(() => setAddedFeedback(false), 1800);
  };

  const activeColObj = getColourFromList(colours, selectedColour);
  const preserveFit = product.preserveUploadedImage;
  const activeImgs = getProductImagesForColour(product, selectedColour);
  const activeFront = activeImgs.frontImage;
  const activeBack = activeImgs.backImage;
  const extraImages = activeImgs.extraImages;
  const showBackBox = editMode || Boolean(activeBack && activeBack !== activeFront);

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-9 py-8 sm:py-12">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="text-[12px] text-[#5e6066] mb-6 flex items-center gap-2">
        <button
          type="button"
          onClick={() =>
            onNavigate({
              name: 'shop',
              gender: product.gender,
              heading: GENDER_LABELS[product.gender],
            })
          }
          className="hover:text-[#141518]"
        >
          {GENDER_LABELS[product.gender]}
        </button>
        <span>/</span>
        <button
          type="button"
          onClick={() =>
            onNavigate({
              name: 'shop',
              category: product.category,
              heading: getCategoryLabel(content.categories, product.category),
            })
          }
          className="hover:text-[#141518]"
        >
          {getCategoryLabel(content.categories, product.category)}
        </button>
        <span>/</span>
        <span className="text-[#141518]">{product.name}</span>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
        <div className="lg:col-span-7 space-y-4">
          <div
            className={`grid grid-cols-1 ${showBackBox ? 'sm:grid-cols-2' : ''} gap-4`}
          >
            <div
              onClick={() => {
                if (!editMode && activeFront) setZoomedImage(activeFront);
              }}
              className={`aspect-[1000/1491] bg-[#eceae6] overflow-hidden rounded-[4px] flex items-center justify-center ${
                !editMode && activeFront ? 'cursor-zoom-in' : ''
              } ${!showBackBox ? 'max-w-xl w-full' : ''}`}
            >
              {editMode || activeFront ? (
                <EditableImage
                  editMode={editMode}
                  src={activeFront}
                  alt={`${product.name} · ${activeColObj.name} · mặt trước`}
                  label={`Ảnh mặt trước (${activeColObj.name})`}
                  onChange={(url) => updateVariantImages(selectedColour, { frontImage: url })}
                  preserveFit={preserveFit}
                  onTogglePreserveFit={(val) =>
                    updateProductField(product.id, { preserveUploadedImage: val })
                  }
                  className={`w-full h-full ${
                    preserveFit ? 'object-contain p-3' : 'object-cover'
                  }`}
                />
              ) : (
                <span className="text-[13px] text-[#5e6066]">Chưa có ảnh mặt trước</span>
              )}
            </div>

            {showBackBox && (
              <div
                onClick={() => {
                  if (!editMode && activeBack) setZoomedImage(activeBack);
                }}
                className={`aspect-[1000/1491] bg-[#eceae6] overflow-hidden rounded-[4px] flex items-center justify-center ${
                  !editMode && activeBack ? 'cursor-zoom-in' : ''
                }`}
              >
                <EditableImage
                  editMode={editMode}
                  src={activeBack || activeFront}
                  alt={`${product.name} · ${activeColObj.name} · mặt sau`}
                  label={`Ảnh mặt sau (${activeColObj.name})`}
                  onChange={(url) => updateVariantImages(selectedColour, { backImage: url })}
                  preserveFit={preserveFit}
                  onTogglePreserveFit={(val) =>
                    updateProductField(product.id, { preserveUploadedImage: val })
                  }
                  className={`w-full h-full ${
                    preserveFit ? 'object-contain p-3' : 'object-cover'
                  }`}
                />
              </div>
            )}
          </div>

          {editMode && (
            <div className="space-y-4">
              <div className="aspect-[1000/1000] max-w-lg bg-[#eceae6] overflow-hidden rounded-[4px]">
                <EditableImage
                  editMode={true}
                  src={product.detailImage || activeFront}
                  alt={`${product.name} cận cảnh chất liệu`}
                  label="Ảnh cận cảnh chất vải"
                  onChange={(url) => updateProductField(product.id, { detailImage: url })}
                  preserveFit={preserveFit}
                  className={`w-full h-full ${
                    preserveFit ? 'object-contain p-3' : 'object-cover'
                  }`}
                />
              </div>

              <div className="p-4 bg-[#eceae6] rounded-[4px] border border-[#141518]/12 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[13px] font-medium text-[#141518]">
                    Các hình ảnh khác của màu {activeColObj.name} ({extraImages.length})
                  </span>
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#141518] text-[#f6f5f2] text-[12px] font-medium rounded-[3px] hover:bg-[#6b2230] cursor-pointer">
                    <Plus className="w-3.5 h-3.5" /> Thêm ảnh khác
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      className="hidden"
                      onChange={(e) => {
                        const files = Array.from(e.target.files || []);
                        if (files.length === 0) return;
                        Promise.all(
                          files.map(
                            (f) =>
                              new Promise<string>((resolve) => {
                                const r = new FileReader();
                                r.onload = () => resolve(typeof r.result === 'string' ? r.result : '');
                                r.readAsDataURL(f);
                              })
                          )
                        ).then((urls) => {
                          const existing =
                            product.colourImages?.[selectedColour]?.galleryImages ||
                            (selectedColour === product.defaultColour
                              ? product.galleryImages || []
                              : []);
                          updateVariantImages(selectedColour, {
                            galleryImages: [...existing, ...urls.filter(Boolean)],
                          });
                        });
                        e.target.value = '';
                      }}
                    />
                  </label>
                </div>
                {(() => {
                  const currentGal =
                    product.colourImages?.[selectedColour]?.galleryImages ||
                    (selectedColour === product.defaultColour ? product.galleryImages || [] : []);
                  if (currentGal.length === 0) return null;
                  return (
                    <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5">
                      {currentGal.map((url, idx) => (
                        <div
                          key={`edit-gal-${idx}`}
                          className="relative aspect-[3/4] bg-[#f6f5f2] rounded-[3px] overflow-hidden border border-[#141518]/10"
                        >
                          <img src={url} alt="" className="w-full h-full object-contain p-1" />
                          <button
                            type="button"
                            onClick={() =>
                              updateVariantImages(selectedColour, {
                                galleryImages: currentGal.filter((_, i) => i !== idx),
                              })
                            }
                            aria-label="Xoá ảnh"
                            className="absolute top-1 right-1 w-5 h-5 rounded-full bg-[#141518] text-[#f6f5f2] flex items-center justify-center hover:bg-[#6b2230]"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  );
                })()}
              </div>
            </div>
          )}

          {!editMode && extraImages.length > 0 && (
            <div className="space-y-3 pt-2">
              <p className="text-[12px] uppercase tracking-[0.08em] text-[#5e6066] font-medium">
                Hình ảnh khác ({extraImages.length})
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                {extraImages.map((imgUrl, idx) => (
                  <button
                    key={`extra-img-${idx}`}
                    type="button"
                    onClick={() => setZoomedImage(imgUrl)}
                    className="aspect-[1000/1241] bg-[#eceae6] overflow-hidden rounded-[4px] cursor-zoom-in border border-transparent hover:border-[#141518]/25 transition-colors"
                  >
                    <img
                      src={imgUrl}
                      alt={`${product.name} · ảnh ${idx + 1}`}
                      loading="lazy"
                      className={`w-full h-full ${
                        preserveFit ? 'object-contain p-2.5' : 'object-cover'
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-6">
          <div>
            <div className="flex items-start justify-between gap-4">
              <h1 className="halcy-heading text-[30px] sm:text-[36px] text-[#141518]">
                <EditableText
                  editMode={editMode}
                  value={product.name}
                  label="Tên sản phẩm"
                  onChange={(val) => updateProductField(product.id, { name: val })}
                />
              </h1>
              {editMode ? (
                <span className="text-[20px] font-normal tabular-nums text-[#141518] shrink-0 pt-1">
                  <EditableText
                    editMode={true}
                    value={String(product.price)}
                    label="Giá (VNĐ)"
                    onChange={(val) => {
                      const n = Number(val.replace(/[^0-9]/g, ''));
                      if (!Number.isNaN(n)) updateProductField(product.id, { price: n });
                    }}
                  />
                  ₫
                </span>
              ) : (
                <span className="text-[20px] font-normal tabular-nums text-[#141518] shrink-0 pt-1">
                  {formatVnd(product.price)}
                </span>
              )}
            </div>
            <p className="mt-3 text-[15px] text-[#5e6066] leading-relaxed">
              <EditableText
                editMode={editMode}
                multiline
                value={product.shortDescription}
                label="Mô tả ngắn"
                onChange={(val) => updateProductField(product.id, { shortDescription: val })}
              />
            </p>
            <p className="mt-3 text-[13px] text-[#141518]">
              <EditableText
                editMode={editMode}
                value={product.fabricBadge}
                label="Nhãn chất liệu"
                onChange={(val) => updateProductField(product.id, { fabricBadge: val })}
              />
            </p>
          </div>

          <div className="pt-4 border-t border-[#141518]/12">
            <div className="flex items-center justify-between text-[13px] mb-3">
              <span className="font-medium text-[#141518]">
                Màu sắc: {activeColObj.name}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              {product.colours.map((cid) => {
                const c = getColourFromList(colours, cid);
                const active = cid === selectedColour;
                const varImgs = getProductImagesForColour(product, cid);
                const hasVarPhoto =
                  Boolean(product.colourImages?.[cid]?.frontImage?.trim()) ||
                  (cid === product.defaultColour && Boolean(product.frontImage));

                if (hasVarPhoto && varImgs.frontImage) {
                  return (
                    <button
                      key={cid}
                      type="button"
                      onClick={() => setSelectedColour(cid)}
                      title={c.name}
                      aria-label={c.name}
                      className={`relative w-12 h-16 rounded-[3px] bg-[#eceae6] overflow-hidden border transition-all cursor-pointer ${
                        active
                          ? 'border-[#141518] ring-2 ring-[#141518] ring-offset-1 ring-offset-[#f6f5f2]'
                          : 'border-[#141518]/18 hover:border-[#141518]/60'
                      }`}
                    >
                      <img
                        src={varImgs.frontImage}
                        alt={c.name}
                        className="w-full h-full object-contain p-0.5"
                      />
                      <span
                        className="absolute bottom-1 right-1 w-2.5 h-2.5 rounded-full border border-white shadow-sm"
                        style={{ backgroundColor: c.hex }}
                      />
                    </button>
                  );
                }

                return (
                  <button
                    key={cid}
                    type="button"
                    onClick={() => setSelectedColour(cid)}
                    title={c.name}
                    aria-label={c.name}
                    className={`w-7 h-7 rounded-full transition-transform ${
                      active
                        ? 'ring-2 ring-[#141518] ring-offset-2 ring-offset-[#f6f5f2] scale-105'
                        : 'hover:scale-110'
                    } ${cid === 'chalk' || cid === 'ecru' ? 'border border-[#141518]/20' : ''}`}
                    style={{ backgroundColor: c.hex }}
                  />
                );
              })}
            </div>
          </div>

          <div className="pt-4 border-t border-[#141518]/12">
            <div className="flex items-center justify-between mb-3">
              <span className="text-[13px] font-medium text-[#141518]">
                Kích cỡ: {selectedSize}
              </span>
              <button
                type="button"
                onClick={() => setSizeGuideOpen(true)}
                className="inline-flex items-center gap-1.5 text-[13px] text-[#5e6066] hover:text-[#141518] underline underline-offset-4"
              >
                <Ruler className="w-3.5 h-3.5" />
                Hướng dẫn chọn size
              </button>
            </div>

            <div className="grid grid-cols-5 gap-2">
              {product.sizes.map((sz) => {
                const active = sz === selectedSize;
                return (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setSelectedSize(sz)}
                    className={`py-3 text-[13px] font-medium border rounded-[4px] transition-colors ${
                      active
                        ? 'bg-[#141518] text-[#f6f5f2] border-[#141518]'
                        : 'bg-[#f6f5f2] text-[#141518] border-[#141518]/18 hover:border-[#141518]'
                    }`}
                  >
                    {sz}
                  </button>
                );
              })}
            </div>
            <p className="mt-2.5 text-[12px] text-[#5e6066]">
              <EditableText
                editMode={editMode}
                value={product.modelNote}
                label="Thông tin người mẫu"
                onChange={(val) => updateProductField(product.id, { modelNote: val })}
              />
            </p>
          </div>

          <div className="pt-2">
            <button
              type="button"
              onClick={handleAdd}
              className="w-full py-4 bg-[#141518] text-[#f6f5f2] text-[15px] font-semibold rounded-[4px] hover:bg-[#6b2230] transition-colors flex items-center justify-center gap-2"
            >
              {addedFeedback ? (
                <>
                  <Check className="w-4 h-4" /> Đã thêm vào giỏ hàng
                </>
              ) : (
                <>Thêm vào giỏ hàng · {formatVnd(product.price)}</>
              )}
            </button>
          </div>

          <div className="pt-4 border-t border-[#141518]/12">
            <div className="flex items-center gap-6 border-b border-[#141518]/12">
              {(
                [
                  ['details', 'Chi tiết'],
                  ['fabric', 'Chất liệu & Bảo quản'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setActiveTab(key)}
                  className={`pb-3 text-[13px] font-medium border-b-2 -mb-[1px] transition-colors ${
                    activeTab === key
                      ? 'border-[#6b2230] text-[#141518]'
                      : 'border-transparent text-[#5e6066] hover:text-[#141518]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="pt-5 text-[14px] text-[#5e6066] leading-relaxed">
              {activeTab === 'details' && (
                <ul className="space-y-2">
                  {product.details.map((d, idx) => (
                    <li key={idx} className="flex items-start gap-2.5 text-[#141518]">
                      <span className="text-[#6b2230]">•</span>
                      <span>
                        <EditableText
                          editMode={editMode}
                          value={d}
                          label={`Chi tiết ${idx + 1}`}
                          onChange={(val) =>
                            updateProductField(product.id, {
                              details: product.details.map((x, i) => (i === idx ? val : x)),
                            })
                          }
                        />
                      </span>
                    </li>
                  ))}
                </ul>
              )}

              {activeTab === 'fabric' && (
                <div className="space-y-3">
                  <p>
                    <strong className="text-[#141518] font-medium">Trọng lượng:</strong>{' '}
                    <EditableText
                      editMode={editMode}
                      value={product.weightOrGauge}
                      label="Trọng lượng"
                      onChange={(val) => updateProductField(product.id, { weightOrGauge: val })}
                    />
                  </p>
                  <p>
                    <strong className="text-[#141518] font-medium">Thành phần:</strong>{' '}
                    <EditableText
                      editMode={editMode}
                      value={product.composition}
                      label="Thành phần vải"
                      onChange={(val) => updateProductField(product.id, { composition: val })}
                    />
                  </p>
                  <p>
                    <strong className="text-[#141518] font-medium">Bảo quản:</strong>{' '}
                    <EditableText
                      editMode={editMode}
                      value={product.care}
                      label="Hướng dẫn bảo quản"
                      onChange={(val) => updateProductField(product.id, { care: val })}
                    />
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {relatedProducts.length > 0 && (
        <section className="mt-20 pt-14 border-t border-[#141518]/12">
          <div className="flex items-end justify-between mb-8">
            <div>
              <h2 className="halcy-heading text-[26px] sm:text-[32px] text-[#141518]">
                Các món cùng các gam màu dịu nhẹ
              </h2>
              <p className="mt-1 text-[14px] text-[#5e6066]">Được chọn để phối hợp hài hoà với nhau.</p>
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
              className="text-[14px] font-medium text-[#141518] hover:text-[#6b2230] underline underline-offset-4"
            >
              Xem tất cả sản phẩm
            </button>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
            {relatedProducts.map((p) => (
              <ProductCard
                key={p.id}
                product={p}
                colours={colours}
                editMode={editMode}
                onUpdateProduct={updateProductField}
                initialColour={selectedColour}
                onOpenProduct={(id, cid) =>
                  onNavigate({ name: 'product', productId: id, colourId: cid })
                }
              />
            ))}
          </div>
        </section>
      )}

      {sizeGuideOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Hướng dẫn chọn size"
          className="fixed inset-0 z-50 bg-[#141518]/50 flex items-center justify-center p-4"
        >
          <div className="bg-[#f6f5f2] max-w-xl w-full p-6 sm:p-8 border border-[#141518]/15 rounded-[4px]">
            <div className="flex items-center justify-between pb-4 border-b border-[#141518]/12">
              <h3 className="text-[20px] font-medium text-[#141518]">
                Bảng hướng dẫn kích thước · {product.name}
              </h3>
              <button
                type="button"
                onClick={() => setSizeGuideOpen(false)}
                aria-label="Đóng bảng size"
                className="p-1 text-[#5e6066] hover:text-[#141518]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="mt-4 text-[13px] text-[#5e6066] leading-relaxed">
              Số đo trải phẳng trên mặt bàn tính bằng cm (vòng ngực nhân đôi). Đồ len có phom suông thoải mái; nếu ở giữa hai size, hãy giữ size thường mặc cho đồ len và tăng lên một size cho áo sơ mi.
            </p>

            <div className="mt-5 overflow-x-auto">
              <table className="w-full text-left text-[13px] border-collapse tabular-nums">
                <thead>
                  <tr className="border-b border-[#141518]/15 text-[#5e6066]">
                    <th className="py-2 pr-4 font-medium">Size</th>
                    <th className="py-2 pr-4 font-medium">Ngực / Eo</th>
                    <th className="py-2 pr-4 font-medium">Chiều dài</th>
                    <th className="py-2 font-medium">Tay áo / Sườn trong</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#141518]/10 text-[#141518]">
                  {product.sizes.map((sz, i) => (
                    <tr key={sz}>
                      <td className="py-2.5 pr-4 font-medium">{sz}</td>
                      <td className="py-2.5 pr-4">{96 + i * 6} cm</td>
                      <td className="py-2.5 pr-4">{64 + i * 2} cm</td>
                      <td className="py-2.5">{61 + i * 1.5} cm</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setSizeGuideOpen(false)}
                className="px-5 py-2.5 bg-[#141518] text-[#f6f5f2] text-[13px] font-medium rounded-[4px]"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {zoomedImage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Xem ảnh lớn"
          onClick={() => setZoomedImage(null)}
          className="fixed inset-0 z-50 bg-[#141518]/80 flex items-center justify-center p-4 sm:p-8"
        >
          <button
            type="button"
            onClick={() => setZoomedImage(null)}
            aria-label="Đóng ảnh"
            className="absolute top-4 right-4 sm:top-6 sm:right-6 w-10 h-10 rounded-full bg-[#f6f5f2] text-[#141518] flex items-center justify-center hover:bg-[#6b2230] hover:text-[#f6f5f2]"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={zoomedImage}
            alt={product.name}
            onClick={(e) => e.stopPropagation()}
            className="max-w-full max-h-[88vh] object-contain rounded-[4px] bg-[#f6f5f2] p-2"
          />
        </div>
      )}
    </div>
  );
};
