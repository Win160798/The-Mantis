import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Download,
  Eye,
  Lock,
  LogOut,
  MessageCircle,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  ColourVariantImages,
  GENDER_LABELS,
  HalcyCategoryItem,
  HalcyColour,
  HalcyProduct,
  formatVnd,
  getCategoryLabel,
  getProductImagesForColour,
} from '../data/halcyCatalog';
import {
  BaselineMeta,
  D1SyncState,
  HalcySiteContent,
  getBaselineMeta,
  getColourFromList,
} from '../data/halcySiteStore';
import { PageView } from '../types/navigation';
import { getAdminUsername, updateAdminCredentials } from '../utils/adminAuth';

interface AdminPageProps {
  content: HalcySiteContent;
  d1State?: D1SyncState;
  onSyncD1?: () => Promise<{ ok: boolean; state: D1SyncState; message: string }>;
  onUpdate: (updater: (prev: HalcySiteContent) => HalcySiteContent) => void;
  onReset: () => void;
  onSetDefault?: () => BaselineMeta | null;
  onFactoryReset?: () => void;
  onLogout?: () => void;
  onNavigate: (route: PageView) => void;
  onEnterLiveEdit: () => void;
}

type AdminTab = 'products' | 'categories' | 'colours' | 'about' | 'support' | 'backup';

function readFileAsDataUrl(file: File, cb: (dataUrl: string) => void) {
  const reader = new FileReader();
  reader.onload = () => {
    if (typeof reader.result === 'string') cb(reader.result);
  };
  reader.readAsDataURL(file);
}

interface ArrayDraftFieldProps {
  itemKey: string;
  values: string[];
  separator: ',' | '\n';
  onChange: (next: string[]) => void;
  placeholder?: string;
  rows?: number;
  className?: string;
}

const ArrayDraftField: React.FC<ArrayDraftFieldProps> = ({
  itemKey,
  values,
  separator,
  onChange,
  placeholder,
  rows = 3,
  className = '',
}) => {
  const joinStr = separator === ',' ? ', ' : '\n';
  const [text, setText] = useState(() => values.join(joinStr));
  const focusedRef = useRef(false);

  useEffect(() => {
    if (!focusedRef.current) {
      setText(values.join(joinStr));
    }
  }, [itemKey, values, joinStr]);

  const parseList = (raw: string) =>
    raw
      .split(separator)
      .map((s) => s.trim())
      .filter(Boolean);

  const handleChange = (nextRaw: string) => {
    setText(nextRaw);
    onChange(parseList(nextRaw));
  };

  const handleBlur = () => {
    focusedRef.current = false;
    setText(parseList(text).join(joinStr));
  };

  if (separator === '\n') {
    return (
      <textarea
        rows={rows}
        value={text}
        placeholder={placeholder}
        onFocus={() => {
          focusedRef.current = true;
        }}
        onBlur={handleBlur}
        onChange={(e) => handleChange(e.target.value)}
        className={className}
      />
    );
  }

  return (
    <input
      type="text"
      value={text}
      placeholder={placeholder}
      onFocus={() => {
        focusedRef.current = true;
      }}
      onBlur={handleBlur}
      onChange={(e) => handleChange(e.target.value)}
      className={className}
    />
  );
};

interface ImageFieldProps {
  label: string;
  value: string;
  onChange: (val: string) => void;
  hint?: string;
}

const ImageField: React.FC<ImageFieldProps> = ({ label, value, onChange, hint }) => {
  const fileRef = useRef<HTMLInputElement>(null);

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <label className="text-[12px] font-medium text-[#141518]">{label}</label>
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#6b2230] hover:underline underline-offset-4"
        >
          <Upload className="w-3.5 h-3.5" />
          Tải ảnh từ máy
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) readFileAsDataUrl(file, onChange);
            e.target.value = '';
          }}
        />
      </div>

      <div className="flex items-start gap-3">
        <div className="w-16 h-20 bg-[#eceae6] border border-[#141518]/12 rounded-[3px] shrink-0 overflow-hidden flex items-center justify-center">
          {value ? (
            <img src={value} alt={label} className="w-full h-full object-contain" />
          ) : (
            <span className="text-[10px] text-[#5e6066]">Chưa có ảnh</span>
          )}
        </div>
        <div className="flex-1 space-y-1">
          <input
            type="text"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="https://... hoặc tải ảnh từ máy"
            className="w-full bg-[#f6f5f2] border border-[#141518]/16 rounded-[4px] px-3 py-2 text-[12px] text-[#141518] focus:outline-none focus:border-[#6b2230]"
          />
          {hint && <p className="text-[11px] text-[#5e6066]">{hint}</p>}
        </div>
      </div>
    </div>
  );
};

export const AdminPage: React.FC<AdminPageProps> = ({
  content,
  d1State = 'unbound',
  onSyncD1,
  onUpdate,
  onReset,
  onSetDefault,
  onFactoryReset,
  onLogout,
  onNavigate,
  onEnterLiveEdit,
}) => {
  const [tab, setTab] = useState<AdminTab>('products');
  const [productQuery, setProductQuery] = useState('');
  const [selectedProductId, setSelectedProductId] = useState<string>(
    content.products[0]?.id || ''
  );
  const [editingColourId, setEditingColourId] = useState<string>('');
  const [savedNotice, setSavedNotice] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmFactoryReset, setConfirmFactoryReset] = useState(false);
  const [baselineMeta, setBaselineMeta] = useState<BaselineMeta | null>(() => getBaselineMeta());
  const [baselineSavedNotice, setBaselineSavedNotice] = useState(false);
  const [authUsername, setAuthUsername] = useState(() => getAdminUsername());
  const [authCurrentPass, setAuthCurrentPass] = useState('');
  const [authNewPass, setAuthNewPass] = useState('');
  const [authConfirmPass, setAuthConfirmPass] = useState('');
  const [authMessage, setAuthMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [authSaving, setAuthSaving] = useState(false);
  const [d1Message, setD1Message] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [d1Syncing, setD1Syncing] = useState(false);
  const importRef = useRef<HTMLInputElement>(null);

  const notifySaved = () => {
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 1600);
  };

  const wrappedUpdate = (updater: (prev: HalcySiteContent) => HalcySiteContent) => {
    onUpdate(updater);
    notifySaved();
  };

  const selectedProduct =
    content.products.find((p) => p.id === selectedProductId) || content.products[0];

  const activeVariantColour =
    selectedProduct && selectedProduct.colours.includes(editingColourId)
      ? editingColourId
      : selectedProduct?.defaultColour || selectedProduct?.colours[0] || '';

  const filteredProducts = content.products.filter((p) => {
    const q = productQuery.toLowerCase();
    const catName = getCategoryLabel(content.categories, p.category).toLowerCase();
    const genderName = GENDER_LABELS[p.gender].toLowerCase();
    return (
      p.name.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q) ||
      catName.includes(q) ||
      genderName.includes(q)
    );
  });

  const updateProduct = (
    id: string,
    patch: Partial<HalcyProduct & { preserveUploadedImage?: boolean }>
  ) => {
    wrappedUpdate((prev) => ({
      ...prev,
      products: prev.products.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    }));
  };

  const updateVariantImages = (
    prod: HalcyProduct,
    colourId: string,
    patch: Partial<ColourVariantImages>
  ) => {
    const prevMap = prod.colourImages || {};
    const isDefault = colourId === prod.defaultColour;
    const baseVariant: ColourVariantImages = prevMap[colourId] || {
      frontImage: isDefault ? prod.frontImage : '',
      backImage: isDefault ? prod.backImage : '',
      galleryImages: isDefault ? prod.galleryImages || [] : [],
    };
    const nextVariant: ColourVariantImages = {
      ...baseVariant,
      ...patch,
    };
    const topSync: Partial<HalcyProduct> = isDefault
      ? {
          frontImage: nextVariant.frontImage ?? prod.frontImage,
          backImage: nextVariant.backImage ?? '',
          galleryImages: nextVariant.galleryImages ?? [],
        }
      : {};

    updateProduct(prod.id, {
      ...topSync,
      colourImages: {
        ...prevMap,
        [colourId]: nextVariant,
      },
    });
  };

  const addProduct = () => {
    const newId = `san-pham-${Date.now()}`;
    const defaultCategory = content.categories[0]?.id || 'Knitwear';
    const firstColour = content.colours[0]?.id || 'oxblood';
    const newProd: HalcyProduct & { preserveUploadedImage?: boolean } = {
      id: newId,
      slug: newId,
      name: 'Sản phẩm mới',
      gender: 'Men',
      category: defaultCategory,
      subCategory: getCategoryLabel(content.categories, defaultCategory),
      price: 450000,
      isNew: true,
      isBestseller: false,
      shortDescription: 'Thiết kế tinh giản từ chất liệu chọn lọc.',
      fabricBadge: 'Cotton hữu cơ · 220 gsm',
      weightOrGauge: '220 gsm',
      composition: '100% cotton hữu cơ.',
      care: 'Giặt máy ở 30°C. Phơi phẳng.',
      millId: content.mills[0]?.id || 'malhas-vilar',
      modelNote: 'Người mẫu cao 178 cm và mặc size M.',
      frontImage: '',
      backImage: '',
      galleryImages: [],
      colourImages: {
        [firstColour]: { frontImage: '', backImage: '', galleryImages: [] },
      },
      preserveUploadedImage: true,
      colours: [firstColour],
      defaultColour: firstColour,
      sizes: ['S', 'M', 'L', 'XL', 'XXL'],
      details: ['Phom suông mặc hằng ngày', 'Đường may chắc chắn, hoàn thiện tỉ mỉ'],
    };
    wrappedUpdate((prev) => ({
      ...prev,
      products: [newProd, ...prev.products],
    }));
    setSelectedProductId(newId);
    setEditingColourId(firstColour);
  };

  const deleteProduct = (id: string) => {
    wrappedUpdate((prev) => {
      const remaining = prev.products.filter((p) => p.id !== id);
      if (selectedProductId === id) {
        setSelectedProductId(remaining[0]?.id || '');
      }
      return { ...prev, products: remaining };
    });
  };

  const addCategory = () => {
    const id = `danh-muc-${Date.now()}`;
    const newCat: HalcyCategoryItem = {
      id,
      name: 'Danh mục mới',
      countLabel: '0 sản phẩm',
      image: content.products[0]?.frontImage || content.categories[0]?.image || '',
      showOnHome: true,
    };
    wrappedUpdate((prev) => ({
      ...prev,
      categories: [...prev.categories, newCat],
    }));
  };

  const deleteCategory = (id: string) => {
    wrappedUpdate((prev) => {
      const remaining = prev.categories.filter((c) => c.id !== id);
      if (remaining.length === 0) return prev;
      const fallbackId = remaining[0].id;
      return {
        ...prev,
        categories: remaining,
        products: prev.products.map((p) =>
          p.category === id ? { ...p, category: fallbackId } : p
        ),
      };
    });
  };

  const addColour = () => {
    const id = `mau-${Date.now()}`;
    const newCol: HalcyColour = {
      id,
      name: 'Màu mới',
      hex: '#8c6d5a',
      secondaryHex: '#6c5040',
      isCoreNine: true,
      note: 'Gam màu mới trong bộ sưu tập The Mantis.',
    };
    wrappedUpdate((prev) => ({
      ...prev,
      colours: [...prev.colours, newCol],
    }));
  };

  const deleteColour = (id: string) => {
    wrappedUpdate((prev) => {
      const remaining = prev.colours.filter((c) => c.id !== id);
      if (remaining.length === 0) return prev;
      const fallbackId = remaining[0].id;
      return {
        ...prev,
        colours: remaining,
        products: prev.products.map((p) => {
          const nextCols = p.colours.filter((c) => c !== id);
          const safeCols = nextCols.length > 0 ? nextCols : [fallbackId];
          return {
            ...p,
            colours: safeCols,
            defaultColour: safeCols.includes(p.defaultColour) ? p.defaultColour : safeCols[0],
          };
        }),
      };
    });
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(content, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `the-mantis-data-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as HalcySiteContent;
        if (parsed && parsed.products && parsed.hero) {
          wrappedUpdate(() => parsed);
        }
      } catch {
        // ignore invalid json
      }
    };
    reader.readAsText(file);
  };

  const TABS: { id: AdminTab; label: string; count?: number }[] = [
    { id: 'products', label: 'Sản phẩm', count: content.products.length },
    { id: 'categories', label: 'Danh mục', count: content.categories.length },
    { id: 'colours', label: 'Màu sắc', count: content.colours.length },
    { id: 'about', label: 'Trang Giới thiệu', count: (content.pages.aboutSections || []).length },
    { id: 'support', label: 'Trang Hỗ trợ', count: (content.pages.helpSections || []).length },
    { id: 'backup', label: 'Sao lưu & Khôi phục' },
  ];

  return (
    <div className="min-h-screen bg-[#f6f5f2] text-[#141518]">
      {/* Top CMS Bar */}
      <div className="bg-[#17181b] text-[#f6f5f2] border-b border-white/10 px-4 sm:px-8 py-4">
        <div className="max-w-[1440px] mx-auto flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-[11px] uppercase tracking-[0.08em] text-[#a3a3a0]">
              The Mantis · Quản lý kho hàng
            </p>
            <h1 className="halcy-heading text-[22px] sm:text-[26px] text-[#f6f5f2] mt-0.5">
              Quản trị sản phẩm, danh mục &amp; màu sắc
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {savedNotice && (
              <span className="inline-flex items-center gap-1.5 text-[13px] text-[#a3ae95]">
                <Check className="w-4 h-4" /> Đã tự động lưu
              </span>
            )}
            <button
              type="button"
              onClick={onEnterLiveEdit}
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#6b2230] text-[#f6f5f2] text-[13px] font-semibold rounded-[4px] hover:bg-[#521822] transition-colors"
            >
              <Pencil className="w-4 h-4" />
              Sửa giao diện trực tiếp trên web
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ name: 'home' })}
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#f6f5f2] text-[#17181b] text-[13px] font-semibold rounded-[4px] hover:bg-white transition-colors"
            >
              <Eye className="w-4 h-4" />
              Xem trang web
            </button>
            {onLogout && (
              <button
                type="button"
                onClick={onLogout}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-white/25 text-[#f6f5f2] text-[13px] font-medium rounded-[4px] hover:bg-white/10 transition-colors"
              >
                <LogOut className="w-4 h-4" />
                Đăng xuất
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Layout */}
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Sidebar Navigation */}
        <aside className="lg:col-span-3 space-y-4 lg:sticky lg:top-24">
          <div className="space-y-1 bg-[#eceae6] p-3 rounded-[4px] border border-[#141518]/10">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`w-full px-3.5 py-2.5 text-left text-[14px] font-medium rounded-[3px] flex items-center justify-between transition-colors ${
                  tab === t.id
                    ? 'bg-[#141518] text-[#f6f5f2]'
                    : 'text-[#141518] hover:bg-[#e1ded8]'
                }`}
              >
                <span>{t.label}</span>
                {t.count !== undefined && (
                  <span
                    className={`text-[12px] tabular-nums ${
                      tab === t.id ? 'text-[#f6f5f2]/75' : 'text-[#5e6066]'
                    }`}
                  >
                    {t.count}
                  </span>
                )}
              </button>
            ))}
          </div>

          <div className="p-4 bg-[#eceae6] rounded-[4px] border border-[#141518]/10 space-y-2.5">
            <p className="text-[13px] font-medium text-[#141518]">
              Sửa chữ, ảnh &amp; bố cục web
            </p>
            <p className="text-[12px] text-[#5e6066] leading-relaxed">
              Banner Hero, câu chuyện thương hiệu, đánh giá khách hàng, header và footer có thể bấm sửa trực diện ngay ngoài giao diện web.
            </p>
            <button
              type="button"
              onClick={onEnterLiveEdit}
              className="w-full px-3 py-2 bg-[#141518] text-[#f6f5f2] text-[12px] font-semibold rounded-[3px] hover:bg-[#6b2230] inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <Pencil className="w-3.5 h-3.5" />
              Bật sửa trực tiếp trên web
            </button>
          </div>
        </aside>

        {/* Active Editor Area */}
        <div className="lg:col-span-9 space-y-8">
          {/* 1. PRODUCTS */}
          {tab === 'products' && (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
              {/* Product List */}
              <div className="xl:col-span-4 bg-[#eceae6] p-4 rounded-[4px] border border-[#141518]/10 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-[16px] font-medium">Danh sách sản phẩm</h2>
                  <button
                    type="button"
                    onClick={addProduct}
                    className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#6b2230] text-[#f6f5f2] text-[12px] font-medium rounded-[3px] hover:bg-[#521822]"
                  >
                    <Plus className="w-3.5 h-3.5" /> Thêm mới
                  </button>
                </div>

                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-[#5e6066] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={productQuery}
                    onChange={(e) => setProductQuery(e.target.value)}
                    placeholder="Tìm tên, danh mục, giới tính..."
                    className="w-full bg-[#f6f5f2] border border-[#141518]/14 rounded-[4px] pl-8 pr-3 py-2 text-[13px]"
                  />
                </div>

                <div className="max-h-[580px] overflow-y-auto divide-y divide-[#141518]/10">
                  {filteredProducts.length === 0 ? (
                    <p className="py-8 text-center text-[12px] text-[#5e6066]">
                      Chưa có sản phẩm nào. Bấm “+ Thêm mới” để tạo sản phẩm.
                    </p>
                  ) : (
                    filteredProducts.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setSelectedProductId(p.id)}
                        className={`w-full py-2.5 px-2 flex items-center gap-3 text-left rounded-[3px] transition-colors ${
                          selectedProduct?.id === p.id
                            ? 'bg-[#141518] text-[#f6f5f2]'
                            : 'hover:bg-[#e1ded8]'
                        }`}
                      >
                        <div className="w-10 h-12 bg-[#f6f5f2] rounded-[2px] shrink-0 overflow-hidden flex items-center justify-center">
                          {p.frontImage ? (
                            <img
                              src={p.frontImage}
                              alt=""
                              className="w-full h-full object-contain"
                            />
                          ) : (
                            <span className="text-[9px] text-[#5e6066]">Ảnh</span>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-[13px] font-medium truncate">{p.name}</p>
                          <p
                            className={`text-[11px] tabular-nums ${
                              selectedProduct?.id === p.id ? 'text-[#f6f5f2]/75' : 'text-[#5e6066]'
                            }`}
                          >
                            {GENDER_LABELS[p.gender]} · {getCategoryLabel(content.categories, p.category)} · {formatVnd(p.price)}
                          </p>
                        </div>
                      </button>
                    ))
                  )}
                </div>
              </div>

              {/* Selected Product Form */}
              {selectedProduct ? (
                <div className="xl:col-span-8 bg-[#eceae6] p-6 rounded-[4px] border border-[#141518]/10 space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#141518]/12">
                    <div>
                      <h2 className="text-[20px] font-medium">{selectedProduct.name}</h2>
                      <p className="text-[12px] text-[#5e6066]">Mã SP: {selectedProduct.id}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() =>
                          onNavigate({
                            name: 'product',
                            productId: selectedProduct.id,
                            colourId: selectedProduct.defaultColour,
                          })
                        }
                        className="text-[13px] font-medium text-[#6b2230] hover:underline underline-offset-4"
                      >
                        Xem trang sản phẩm →
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteProduct(selectedProduct.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 border border-[#141518]/20 text-[12px] text-[#6b2230] rounded-[3px] hover:bg-[#6b2230] hover:text-[#f6f5f2]"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Xoá SP
                      </button>
                    </div>
                  </div>

                  {/* Basic Info */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[12px] font-medium mb-1">Tên sản phẩm</label>
                      <input
                        type="text"
                        value={selectedProduct.name}
                        onChange={(e) =>
                          updateProduct(selectedProduct.id, { name: e.target.value })
                        }
                        className="w-full bg-[#f6f5f2] border border-[#141518]/16 rounded-[4px] px-3 py-2 text-[14px]"
                      />
                    </div>
                    <div>
                      <label className="block text-[12px] font-medium mb-1">Giá (VNĐ)</label>
                      <input
                        type="number"
                        min={0}
                        step={1000}
                        value={selectedProduct.price}
                        onChange={(e) =>
                          updateProduct(selectedProduct.id, {
                            price: Number(e.target.value) || 0,
                          })
                        }
                        className="w-full bg-[#f6f5f2] border border-[#141518]/16 rounded-[4px] px-3 py-2 text-[14px] tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-[12px] font-medium mb-1">Giới tính / Nhóm</label>
                      <select
                        value={selectedProduct.gender}
                        onChange={(e) =>
                          updateProduct(selectedProduct.id, {
                            gender: e.target.value as HalcyProduct['gender'],
                          })
                        }
                        className="w-full bg-[#f6f5f2] border border-[#141518]/16 rounded-[4px] px-3 py-2 text-[14px]"
                      >
                        <option value="Men">Nam</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[12px] font-medium mb-1">Danh mục</label>
                      <select
                        value={selectedProduct.category}
                        onChange={(e) =>
                          updateProduct(selectedProduct.id, {
                            category: e.target.value,
                            subCategory: getCategoryLabel(content.categories, e.target.value),
                          })
                        }
                        className="w-full bg-[#f6f5f2] border border-[#141518]/16 rounded-[4px] px-3 py-2 text-[14px]"
                      >
                        {content.categories.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Flags */}
                  <div className="flex flex-wrap gap-6 text-[13px]">
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(selectedProduct.isBestseller)}
                        onChange={(e) =>
                          updateProduct(selectedProduct.id, { isBestseller: e.target.checked })
                        }
                        className="accent-[#6b2230]"
                      />
                      Hiện trong "Được mặc nhiều nhất"
                    </label>
                    <label className="inline-flex items-center gap-2 cursor-pointer font-medium text-[#6b2230]">
                      <input
                        type="checkbox"
                        checked={Boolean(selectedProduct.preserveUploadedImage)}
                        onChange={(e) =>
                          updateProduct(selectedProduct.id, {
                            preserveUploadedImage: e.target.checked,
                          })
                        }
                        className="accent-[#6b2230]"
                      />
                      Giữ nguyên ảnh tải lên không cắt góc
                    </label>
                  </div>

                  {/* Per-colour Images */}
                  {(() => {
                    const activeVarColObj = getColourFromList(content.colours, activeVariantColour);
                    const isEditingDefault = activeVariantColour === selectedProduct.defaultColour;
                    const varEntry = selectedProduct.colourImages?.[activeVariantColour];
                    const currentFront =
                      varEntry?.frontImage ?? (isEditingDefault ? selectedProduct.frontImage : '');
                    const currentBack =
                      varEntry?.backImage ?? (isEditingDefault ? selectedProduct.backImage : '');
                    const currentGallery =
                      varEntry?.galleryImages ??
                      (isEditingDefault ? selectedProduct.galleryImages || [] : []);

                    return (
                      <div className="space-y-4 pt-4 border-t border-[#141518]/12">
                        <div className="space-y-2.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <h3 className="text-[13px] font-semibold text-[#141518]">
                                Ảnh sản phẩm theo từng phối màu
                              </h3>
                              <p className="text-[11px] text-[#5e6066]">
                                Chọn từng phối màu bên dưới để tải ảnh mặt trước, mặt sau và ảnh phụ riêng cho màu đó.
                              </p>
                            </div>
                            {!isEditingDefault && activeVariantColour && (
                              <button
                                type="button"
                                onClick={() => {
                                  const varImg = getProductImagesForColour(
                                    selectedProduct,
                                    activeVariantColour
                                  );
                                  updateProduct(selectedProduct.id, {
                                    defaultColour: activeVariantColour,
                                    ...(varImg.frontImage
                                      ? {
                                          frontImage: varImg.frontImage,
                                          backImage: varImg.backImage,
                                          galleryImages:
                                            selectedProduct.colourImages?.[activeVariantColour]
                                              ?.galleryImages || selectedProduct.galleryImages,
                                        }
                                      : {}),
                                  });
                                }}
                                className="px-2.5 py-1 text-[11px] font-medium border border-[#141518]/20 rounded-[3px] hover:bg-[#141518] hover:text-[#f6f5f2]"
                              >
                                Đặt “{activeVarColObj.name}” làm mặc định
                              </button>
                            )}
                          </div>

                          <div className="flex flex-wrap gap-2">
                            {selectedProduct.colours.map((cid) => {
                              const c = getColourFromList(content.colours, cid);
                              const isActive = cid === activeVariantColour;
                              const isDef = cid === selectedProduct.defaultColour;
                              const varFront =
                                selectedProduct.colourImages?.[cid]?.frontImage?.trim() ||
                                (isDef ? selectedProduct.frontImage : '');

                              return (
                                <button
                                  key={`var-tab-${cid}`}
                                  type="button"
                                  onClick={() => setEditingColourId(cid)}
                                  className={`inline-flex items-center gap-2 px-2.5 py-1.5 rounded-[4px] border text-[12px] transition-all ${
                                    isActive
                                      ? 'bg-[#141518] text-[#f6f5f2] border-[#141518]'
                                      : 'bg-[#f6f5f2] text-[#141518] border-[#141518]/16 hover:border-[#141518]/50'
                                  }`}
                                >
                                  {varFront ? (
                                    <img
                                      src={varFront}
                                      alt={c.name}
                                      className="w-5 h-6 object-contain rounded-[2px] bg-[#eceae6] shrink-0"
                                    />
                                  ) : (
                                    <span
                                      className="w-3.5 h-3.5 rounded-full shrink-0 border border-black/15"
                                      style={{ backgroundColor: c.hex }}
                                    />
                                  )}
                                  <span className="font-medium">{c.name}</span>
                                  {isDef && (
                                    <span
                                      className={`text-[10px] px-1.5 py-0.5 rounded-[2px] ${
                                        isActive
                                          ? 'bg-white/15 text-[#f6f5f2]'
                                          : 'bg-[#eceae6] text-[#5e6066]'
                                      }`}
                                    >
                                      Mặc định
                                    </span>
                                  )}
                                  {!varFront && (
                                    <span
                                      className={`text-[10px] ${
                                        isActive ? 'text-[#f6d3d8]' : 'text-[#6b2230]'
                                      }`}
                                    >
                                      · Chưa có ảnh
                                    </span>
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <ImageField
                          label={`Ảnh chính (Mặt trước) · ${activeVarColObj.name}`}
                          value={currentFront}
                          onChange={(val) =>
                            updateVariantImages(selectedProduct, activeVariantColour, {
                              frontImage: val,
                            })
                          }
                        />
                        <ImageField
                          label={`Ảnh phụ khi rê chuột (Mặt sau) · ${activeVarColObj.name}`}
                          value={currentBack}
                          onChange={(val) =>
                            updateVariantImages(selectedProduct, activeVariantColour, {
                              backImage: val,
                            })
                          }
                        />
                        <ImageField
                          label="Ảnh cận cảnh chất liệu chung (tuỳ chọn)"
                          value={selectedProduct.detailImage || ''}
                          onChange={(val) =>
                            updateProduct(selectedProduct.id, { detailImage: val || undefined })
                          }
                        />

                        {/* Additional gallery images for active colorway */}
                        <div className="space-y-2.5 pt-2">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <label className="text-[12px] font-medium text-[#141518]">
                              Các hình ảnh khác của màu {activeVarColObj.name} (tuỳ chọn)
                            </label>
                            <label className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#6b2230] hover:underline underline-offset-4 cursor-pointer">
                              <Upload className="w-3.5 h-3.5" />
                              Tải thêm nhiều ảnh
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
                                          readFileAsDataUrl(f, resolve);
                                        })
                                    )
                                  ).then((urls) => {
                                    updateVariantImages(selectedProduct, activeVariantColour, {
                                      galleryImages: [...currentGallery, ...urls.filter(Boolean)],
                                    });
                                  });
                                  e.target.value = '';
                                }}
                              />
                            </label>
                          </div>

                          {currentGallery.length > 0 && (
                            <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5">
                              {currentGallery.map((imgUrl, gIdx) => (
                                <div
                                  key={`${selectedProduct.id}-${activeVariantColour}-gal-${gIdx}`}
                                  className="relative group aspect-[3/4] bg-[#f6f5f2] border border-[#141518]/12 rounded-[3px] overflow-hidden"
                                >
                                  <img
                                    src={imgUrl}
                                    alt={`Ảnh khác ${gIdx + 1}`}
                                    className="w-full h-full object-contain p-1"
                                  />
                                  <button
                                    type="button"
                                    aria-label="Xoá ảnh này"
                                    onClick={() =>
                                      updateVariantImages(selectedProduct, activeVariantColour, {
                                        galleryImages: currentGallery.filter((_, idx) => idx !== gIdx),
                                      })
                                    }
                                    className="absolute top-1 right-1 w-5 h-5 rounded-full bg-[#141518] text-[#f6f5f2] flex items-center justify-center opacity-90 hover:bg-[#6b2230]"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}

                          <div className="flex gap-2">
                            <input
                              type="text"
                              placeholder={`Hoặc dán link ảnh cho màu ${activeVarColObj.name} (https://...) rồi bấm Thêm`}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  const val = e.currentTarget.value.trim();
                                  if (val) {
                                    updateVariantImages(selectedProduct, activeVariantColour, {
                                      galleryImages: [...currentGallery, val],
                                    });
                                    e.currentTarget.value = '';
                                  }
                                }
                              }}
                              id="extra-gallery-url-input"
                              className="flex-1 bg-[#f6f5f2] border border-[#141518]/16 rounded-[4px] px-3 py-1.5 text-[12px]"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                const inp = document.getElementById(
                                  'extra-gallery-url-input'
                                ) as HTMLInputElement | null;
                                const val = inp?.value.trim();
                                if (val && inp) {
                                  updateVariantImages(selectedProduct, activeVariantColour, {
                                    galleryImages: [...currentGallery, val],
                                  });
                                  inp.value = '';
                                }
                              }}
                              className="px-3 py-1.5 bg-[#141518] text-[#f6f5f2] text-[12px] font-medium rounded-[4px] hover:bg-[#6b2230]"
                            >
                              Thêm link
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })()}

                  {/* Description & Specs */}
                  <div className="space-y-4 pt-4 border-t border-[#141518]/12">
                    <div>
                      <label className="block text-[12px] font-medium mb-1">Mô tả ngắn</label>
                      <textarea
                        rows={2}
                        value={selectedProduct.shortDescription}
                        onChange={(e) =>
                          updateProduct(selectedProduct.id, { shortDescription: e.target.value })
                        }
                        className="w-full bg-[#f6f5f2] border border-[#141518]/16 rounded-[4px] px-3 py-2 text-[14px]"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[12px] font-medium mb-1">
                          Nhãn chất liệu (VD: Merino-cotton · 12 gauge)
                        </label>
                        <input
                          type="text"
                          value={selectedProduct.fabricBadge}
                          onChange={(e) =>
                            updateProduct(selectedProduct.id, { fabricBadge: e.target.value })
                          }
                          className="w-full bg-[#f6f5f2] border border-[#141518]/16 rounded-[4px] px-3 py-2 text-[13px]"
                        />
                      </div>
                      <div>
                        <label className="block text-[12px] font-medium mb-1">
                          Trọng lượng / Gauge
                        </label>
                        <input
                          type="text"
                          value={selectedProduct.weightOrGauge}
                          onChange={(e) =>
                            updateProduct(selectedProduct.id, { weightOrGauge: e.target.value })
                          }
                          className="w-full bg-[#f6f5f2] border border-[#141518]/16 rounded-[4px] px-3 py-2 text-[13px]"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-[12px] font-medium mb-1">
                          Kích thước (ngăn cách dấu phẩy)
                        </label>
                        <ArrayDraftField
                          itemKey={selectedProduct.id}
                          values={selectedProduct.sizes}
                          separator=","
                          placeholder="S, M, L, XL, XXL"
                          onChange={(sizes) => updateProduct(selectedProduct.id, { sizes })}
                          className="w-full bg-[#f6f5f2] border border-[#141518]/16 rounded-[4px] px-3 py-2 text-[13px]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[12px] font-medium mb-1">
                        Màu sắc áp dụng (bấm chọn thêm màu rồi tải ảnh cho từng phối màu ở trên)
                      </label>
                      <div className="flex flex-wrap gap-2 mt-2">
                        {content.colours.map((c) => {
                          const active = selectedProduct.colours.includes(c.id);
                          return (
                            <button
                              key={c.id}
                              type="button"
                              onClick={() => {
                                const next = active
                                  ? selectedProduct.colours.filter((x) => x !== c.id)
                                  : [...selectedProduct.colours, c.id];
                                if (next.length > 0) {
                                  const nextDefault = next.includes(selectedProduct.defaultColour)
                                    ? selectedProduct.defaultColour
                                    : next[0];
                                  updateProduct(selectedProduct.id, {
                                    colours: next,
                                    defaultColour: nextDefault,
                                  });
                                  if (!active) {
                                    setEditingColourId(c.id);
                                  } else if (editingColourId === c.id) {
                                    setEditingColourId(nextDefault);
                                  }
                                }
                              }}
                              className={`flex items-center gap-1.5 px-2.5 py-1 text-[12px] rounded-[3px] border ${
                                active
                                  ? 'bg-[#141518] text-[#f6f5f2] border-[#141518]'
                                  : 'bg-[#f6f5f2] text-[#141518] border-[#141518]/18'
                              }`}
                            >
                              <span
                                className="w-2.5 h-2.5 rounded-full"
                                style={{ backgroundColor: c.hex }}
                              />
                              <span>{c.name}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <label className="block text-[12px] font-medium mb-1">
                        Thành phần &amp; Bảo quản
                      </label>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <input
                          type="text"
                          value={selectedProduct.composition}
                          onChange={(e) =>
                            updateProduct(selectedProduct.id, { composition: e.target.value })
                          }
                          placeholder="Thành phần vải"
                          className="w-full bg-[#f6f5f2] border border-[#141518]/16 rounded-[4px] px-3 py-2 text-[13px]"
                        />
                        <input
                          type="text"
                          value={selectedProduct.care}
                          onChange={(e) =>
                            updateProduct(selectedProduct.id, { care: e.target.value })
                          }
                          placeholder="Hướng dẫn giặt"
                          className="w-full bg-[#f6f5f2] border border-[#141518]/16 rounded-[4px] px-3 py-2 text-[13px]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[12px] font-medium mb-1">
                        Chi tiết sản phẩm (mỗi dòng 1 ý)
                      </label>
                      <ArrayDraftField
                        itemKey={selectedProduct.id}
                        values={selectedProduct.details}
                        separator={'\n'}
                        rows={3}
                        onChange={(details) => updateProduct(selectedProduct.id, { details })}
                        className="w-full bg-[#f6f5f2] border border-[#141518]/16 rounded-[4px] px-3 py-2 text-[13px]"
                      />
                    </div>
                  </div>
                </div>
              ) : (
                <div className="xl:col-span-8 bg-[#eceae6] p-10 rounded-[4px] border border-[#141518]/10 text-center space-y-4">
                  <h2 className="text-[20px] font-medium text-[#141518]">
                    Chưa có sản phẩm nào trong kho hàng
                  </h2>
                  <p className="text-[14px] text-[#5e6066] max-w-md mx-auto">
                    Bấm nút bên dưới để thêm sản phẩm đầu tiên, nhập giá bằng VNĐ và tải ảnh mặt trước / mặt sau của bạn lên.
                  </p>
                  <button
                    type="button"
                    onClick={addProduct}
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#6b2230] text-[#f6f5f2] text-[13px] font-semibold rounded-[4px] hover:bg-[#521822]"
                  >
                    <Plus className="w-4 h-4" /> Thêm sản phẩm đầu tiên
                  </button>
                </div>
              )}
            </div>
          )}

          {/* 2. CATEGORIES */}
          {tab === 'categories' && (
            <div className="bg-[#eceae6] p-6 rounded-[4px] border border-[#141518]/10 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#141518]/12">
                <div>
                  <h2 className="text-[20px] font-medium">Quản lý Danh mục sản phẩm</h2>
                  <p className="text-[13px] text-[#5e6066] mt-0.5">
                    Thêm mới, đổi tên hoặc thay ảnh đại diện danh mục hiển thị trên menu, bộ lọc cửa hàng và trang chủ.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={addCategory}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#6b2230] text-[#f6f5f2] text-[13px] font-semibold rounded-[4px] hover:bg-[#521822]"
                >
                  <Plus className="w-4 h-4" /> Tạo danh mục mới
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {content.categories.map((cat, idx) => {
                  const productCount = content.products.filter(
                    (p) => p.category === cat.id
                  ).length;
                  return (
                    <div
                      key={cat.id}
                      className="p-4 bg-[#f6f5f2] rounded-[4px] border border-[#141518]/12 space-y-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] uppercase tracking-[0.06em] text-[#5e6066]">
                              {productCount} sản phẩm đang dùng
                            </span>
                            {content.categories.length > 1 && (
                              <button
                                type="button"
                                onClick={() => deleteCategory(cat.id)}
                                className="inline-flex items-center gap-1 text-[12px] text-[#6b2230] hover:underline"
                              >
                                <Trash2 className="w-3.5 h-3.5" /> Xoá
                              </button>
                            )}
                          </div>
                          <div>
                            <label className="block text-[11px] text-[#5e6066] mb-1">
                              Tên danh mục
                            </label>
                            <input
                              type="text"
                              value={cat.name}
                              onChange={(e) =>
                                wrappedUpdate((prev) => ({
                                  ...prev,
                                  categories: prev.categories.map((c, i) =>
                                    i === idx ? { ...c, name: e.target.value } : c
                                  ),
                                }))
                              }
                              className="w-full bg-[#eceae6] border border-[#141518]/14 rounded-[3px] px-3 py-1.5 text-[14px] font-medium"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] text-[#5e6066] mb-1">
                              Nhãn số lượng trên Trang chủ
                            </label>
                            <input
                              type="text"
                              value={cat.countLabel}
                              onChange={(e) =>
                                wrappedUpdate((prev) => ({
                                  ...prev,
                                  categories: prev.categories.map((c, i) =>
                                    i === idx ? { ...c, countLabel: e.target.value } : c
                                  ),
                                }))
                              }
                              className="w-full bg-[#eceae6] border border-[#141518]/14 rounded-[3px] px-3 py-1.5 text-[13px]"
                            />
                          </div>
                        </div>
                      </div>

                      <label className="inline-flex items-center gap-2 text-[13px] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={cat.showOnHome !== false}
                          onChange={(e) =>
                            wrappedUpdate((prev) => ({
                              ...prev,
                              categories: prev.categories.map((c, i) =>
                                i === idx ? { ...c, showOnHome: e.target.checked } : c
                              ),
                            }))
                          }
                          className="accent-[#6b2230]"
                        />
                        Hiển thị thẻ danh mục này ngoài Trang chủ
                      </label>

                      <ImageField
                        label="Ảnh đại diện danh mục"
                        value={cat.image}
                        onChange={(val) =>
                          wrappedUpdate((prev) => ({
                            ...prev,
                            categories: prev.categories.map((c, i) =>
                              i === idx ? { ...c, image: val } : c
                            ),
                          }))
                        }
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 3. COLOURS */}
          {tab === 'colours' && (
            <div className="bg-[#eceae6] p-6 rounded-[4px] border border-[#141518]/10 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#141518]/12">
                <div>
                  <h2 className="text-[20px] font-medium">Quản lý Màu sắc sản phẩm</h2>
                  <p className="text-[13px] text-[#5e6066] mt-0.5">
                    Thêm màu mới, chỉnh mã Hex hoặc bật/tắt hiển thị trong bảng màu và bộ lọc cửa hàng.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={addColour}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#6b2230] text-[#f6f5f2] text-[13px] font-semibold rounded-[4px] hover:bg-[#521822]"
                >
                  <Plus className="w-4 h-4" /> Tạo màu mới
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {content.colours.map((col, idx) => (
                  <div
                    key={col.id}
                    className="p-4 bg-[#f6f5f2] rounded-[4px] border border-[#141518]/12 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 flex-1 min-w-0">
                        <input
                          type="color"
                          value={col.hex}
                          onChange={(e) =>
                            wrappedUpdate((p) => {
                              const next = [...p.colours];
                              next[idx] = { ...next[idx], hex: e.target.value };
                              return { ...p, colours: next };
                            })
                          }
                          className="w-9 h-9 rounded cursor-pointer border-0 bg-transparent shrink-0"
                        />
                        <input
                          type="text"
                          value={col.name}
                          onChange={(e) =>
                            wrappedUpdate((p) => {
                              const next = [...p.colours];
                              next[idx] = { ...next[idx], name: e.target.value };
                              return { ...p, colours: next };
                            })
                          }
                          className="bg-[#eceae6] border border-[#141518]/14 rounded-[3px] px-2.5 py-1.5 text-[14px] font-medium flex-1 min-w-0"
                        />
                      </div>
                      <input
                        type="text"
                        value={col.hex}
                        onChange={(e) =>
                          wrappedUpdate((p) => {
                            const next = [...p.colours];
                            next[idx] = { ...next[idx], hex: e.target.value };
                            return { ...p, colours: next };
                          })
                        }
                        className="bg-[#eceae6] border border-[#141518]/14 rounded-[3px] px-2 py-1.5 text-[12px] font-mono w-24 shrink-0"
                      />
                    </div>

                    <input
                      type="text"
                      value={col.note}
                      placeholder="Mô tả gam màu..."
                      onChange={(e) =>
                        wrappedUpdate((p) => {
                          const next = [...p.colours];
                          next[idx] = { ...next[idx], note: e.target.value };
                          return { ...p, colours: next };
                        })
                      }
                      className="w-full bg-[#eceae6] border border-[#141518]/14 rounded-[3px] px-2.5 py-1.5 text-[12px] text-[#5e6066]"
                    />

                    <div className="flex items-center justify-between pt-1">
                      <label className="inline-flex items-center gap-2 text-[12px] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={col.isCoreNine}
                          onChange={(e) =>
                            wrappedUpdate((p) => {
                              const next = [...p.colours];
                              next[idx] = { ...next[idx], isCoreNine: e.target.checked };
                              return { ...p, colours: next };
                            })
                          }
                          className="accent-[#6b2230]"
                        />
                        Hiện ở bảng màu &amp; bộ lọc chính
                      </label>
                      {content.colours.length > 1 && (
                        <button
                          type="button"
                          onClick={() => deleteColour(col.id)}
                          className="inline-flex items-center gap-1 text-[12px] text-[#6b2230] hover:underline"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Xoá màu
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 4 & 5. ABOUT & SUPPORT PAGE SECTIONS */}
          {(tab === 'about' || tab === 'support') && (() => {
            const isAbout = tab === 'about';
            const headingKey = isAbout ? 'aboutHeadline' : 'helpHeadline';
            const subtitleKey = isAbout ? 'aboutSubtitle' : 'helpSubtitle';
            const sectionsKey = isAbout ? 'aboutSections' : 'helpSections';
            const pageLabel = isAbout ? 'Trang Giới thiệu' : 'Trang Hỗ trợ';
            const pageRoute = isAbout ? { name: 'about' as const } : { name: 'help' as const };
            const sectionItems = content.pages[sectionsKey] || [];

            return (
              <div className="bg-[#eceae6] p-6 rounded-[4px] border border-[#141518]/10 space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#141518]/12">
                  <div>
                    <h2 className="text-[20px] font-medium">Quản lý nội dung {pageLabel}</h2>
                    <p className="text-[13px] text-[#5e6066] mt-0.5">
                      Thêm tiêu đề và nhập nội dung tương ứng cho từng mục trên {pageLabel}.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onNavigate(pageRoute)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#141518]/20 bg-[#f6f5f2] text-[#141518] text-[13px] font-medium rounded-[4px] hover:border-[#141518]"
                    >
                      <Eye className="w-4 h-4" /> Xem {pageLabel}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        wrappedUpdate((prev) => ({
                          ...prev,
                          pages: {
                            ...prev.pages,
                            [sectionsKey]: [
                              ...(prev.pages[sectionsKey] || []),
                              {
                                id: `${tab}-${Date.now()}`,
                                title: 'Tiêu đề mới',
                                content: '',
                              },
                            ],
                          },
                        }))
                      }
                      className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#6b2230] text-[#f6f5f2] text-[13px] font-semibold rounded-[4px] hover:bg-[#521822]"
                    >
                      <Plus className="w-4 h-4" /> Thêm tiêu đề &amp; nội dung
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-[#f6f5f2] rounded-[4px] border border-[#141518]/12">
                  <div>
                    <label className="block text-[12px] font-medium text-[#5e6066] mb-1">
                      Tiêu đề chính của trang
                    </label>
                    <input
                      type="text"
                      value={content.pages[headingKey]}
                      onChange={(e) =>
                        wrappedUpdate((prev) => ({
                          ...prev,
                          pages: { ...prev.pages, [headingKey]: e.target.value },
                        }))
                      }
                      placeholder={isAbout ? 'Giới thiệu' : 'Hỗ trợ'}
                      className="w-full bg-[#eceae6] border border-[#141518]/14 rounded-[3px] px-3 py-2 text-[14px] font-medium"
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] font-medium text-[#5e6066] mb-1">
                      Mô tả ngắn dưới tiêu đề (tuỳ chọn)
                    </label>
                    <input
                      type="text"
                      value={content.pages[subtitleKey]}
                      onChange={(e) =>
                        wrappedUpdate((prev) => ({
                          ...prev,
                          pages: { ...prev.pages, [subtitleKey]: e.target.value },
                        }))
                      }
                      placeholder="Để trống nếu không cần mô tả..."
                      className="w-full bg-[#eceae6] border border-[#141518]/14 rounded-[3px] px-3 py-2 text-[14px]"
                    />
                  </div>
                </div>

                {sectionItems.length === 0 ? (
                  <div className="py-12 px-6 bg-[#f6f5f2] rounded-[4px] border border-dashed border-[#141518]/18 text-center">
                    <p className="text-[15px] font-medium text-[#141518]">
                      Chưa có mục tiêu đề nào trên {pageLabel}
                    </p>
                    <p className="mt-1 text-[13px] text-[#5e6066]">
                      Nhấn &ldquo;Thêm tiêu đề &amp; nội dung&rdquo; ở góc trên để tạo mục đầu tiên.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {sectionItems.map((sec, idx, arr) => (
                      <div
                        key={sec.id}
                        className="p-4 bg-[#f6f5f2] rounded-[4px] border border-[#141518]/12 space-y-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[12px] font-medium text-[#6b2230]">
                            Mục #{idx + 1}
                          </span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() =>
                                wrappedUpdate((prev) => {
                                  const list = [...(prev.pages[sectionsKey] || [])];
                                  const [moved] = list.splice(idx, 1);
                                  list.splice(idx - 1, 0, moved);
                                  return { ...prev, pages: { ...prev.pages, [sectionsKey]: list } };
                                })
                              }
                              className="p-1.5 rounded-[3px] border border-[#141518]/16 text-[#141518] disabled:opacity-30 hover:bg-[#eceae6]"
                              title="Đưa lên"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === arr.length - 1}
                              onClick={() =>
                                wrappedUpdate((prev) => {
                                  const list = [...(prev.pages[sectionsKey] || [])];
                                  const [moved] = list.splice(idx, 1);
                                  list.splice(idx + 1, 0, moved);
                                  return { ...prev, pages: { ...prev.pages, [sectionsKey]: list } };
                                })
                              }
                              className="p-1.5 rounded-[3px] border border-[#141518]/16 text-[#141518] disabled:opacity-30 hover:bg-[#eceae6]"
                              title="Đưa xuống"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                wrappedUpdate((prev) => ({
                                  ...prev,
                                  pages: {
                                    ...prev.pages,
                                    [sectionsKey]: (prev.pages[sectionsKey] || []).filter(
                                      (item) => item.id !== sec.id
                                    ),
                                  },
                                }))
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[3px] text-[12px] font-medium text-[#6b2230] hover:bg-[#6b2230] hover:text-[#f6f5f2] transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" /> Xoá mục
                            </button>
                          </div>
                        </div>

                        <div>
                          <label className="block text-[12px] font-medium text-[#5e6066] mb-1">
                            Tiêu đề
                          </label>
                          <input
                            type="text"
                            value={sec.title}
                            onChange={(e) =>
                              wrappedUpdate((prev) => ({
                                ...prev,
                                pages: {
                                  ...prev.pages,
                                  [sectionsKey]: (prev.pages[sectionsKey] || []).map((item) =>
                                    item.id === sec.id ? { ...item, title: e.target.value } : item
                                  ),
                                },
                              }))
                            }
                            placeholder="Nhập tiêu đề..."
                            className="w-full bg-[#eceae6] border border-[#141518]/14 rounded-[3px] px-3 py-2 text-[14px] font-medium"
                          />
                        </div>

                        <div>
                          <label className="block text-[12px] font-medium text-[#5e6066] mb-1">
                            Nội dung
                          </label>
                          <textarea
                            rows={4}
                            value={sec.content}
                            onChange={(e) =>
                              wrappedUpdate((prev) => ({
                                ...prev,
                                pages: {
                                  ...prev.pages,
                                  [sectionsKey]: (prev.pages[sectionsKey] || []).map((item) =>
                                    item.id === sec.id ? { ...item, content: e.target.value } : item
                                  ),
                                },
                              }))
                            }
                            placeholder="Nhập nội dung cho tiêu đề này..."
                            className="w-full bg-[#eceae6] border border-[#141518]/14 rounded-[3px] px-3 py-2 text-[13px] leading-relaxed"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })()}

          {/* 6. BACKUP & RESET */}
          {tab === 'backup' && (
            <div className="bg-[#eceae6] p-6 rounded-[4px] border border-[#141518]/10 space-y-6">
              <div>
                <h2 className="text-[20px] font-medium">Sao lưu &amp; Khôi phục dữ liệu</h2>
                <p className="mt-2 text-[14px] text-[#5e6066]">
                  Mọi chỉnh sửa sản phẩm, danh mục, màu sắc và nội dung trực tiếp trên web đều tự động lưu trong trình duyệt. Bạn có thể xuất/nhập file JSON hoặc khôi phục lại mặc định ban đầu.
                </p>
              </div>

              {/* Messenger Floating Button Configuration Card */}
              <div className="bg-[#f6f5f2] p-5 rounded-[4px] border border-[#141518]/12 space-y-4">
                <div className="flex items-center gap-3">
                  <div
                    className="w-8 h-8 rounded-full flex items-center justify-center text-white shrink-0"
                    style={{
                      background: 'linear-gradient(135deg, #00B2FF 0%, #006AFF 50%, #A033FF 100%)',
                    }}
                  >
                    <MessageCircle className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-[16px] font-medium text-[#141518]">
                      Cấu hình Nút treo Messenger Facebook
                    </h3>
                    <p className="text-[12px] text-[#5e6066]">
                      Nút nổi cố định theo góc màn hình, tự động bật thẳng ứng dụng Messenger trên điện thoại mà không bắt đăng nhập trên trình duyệt.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                  <div>
                    <label className="block text-[12px] font-medium text-[#5e6066] mb-1">
                      Tên người dùng hoặc ID Fanpage Facebook
                    </label>
                    <input
                      type="text"
                      value={content.brand.messengerUsername || ''}
                      onChange={(e) => {
                        const val = e.target.value;
                        wrappedUpdate((prev) => ({
                          ...prev,
                          brand: {
                            ...prev.brand,
                            messengerUsername: val,
                            socialLinks: {
                              ...(prev.brand.socialLinks || {
                                tiktok: 'https://www.tiktok.com',
                                facebook: 'https://www.facebook.com',
                                zalo: 'https://zalo.me',
                                instagram: 'https://www.instagram.com',
                              }),
                              messenger: val ? `https://m.me/${val.replace(/^https?:\/\/(www\.)?(facebook\.com|m\.me)\//i, '')}` : '',
                            },
                          },
                        }));
                      }}
                      placeholder="Ví dụ: nunwshop hoặc ID số của Fanpage"
                      className="w-full bg-white border border-[#141518]/14 rounded-[3px] px-3.5 py-2 text-[13px] font-mono"
                    />
                    <p className="text-[11px] text-[#5e6066] mt-1.5">
                      Có thể dán link Fanpage (facebook.com/tenpage) hoặc ID số. Hệ thống sẽ tự động tối ưu để mở trực tiếp trong app Messenger.
                    </p>
                  </div>
                </div>
              </div>

              {/* Favicon Configuration Card */}
              <div className="bg-[#f6f5f2] p-5 rounded-[4px] border border-[#141518]/12 space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-[#141518] text-white flex items-center justify-center shrink-0">
                    <Upload className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-[16px] font-medium text-[#141518]">
                      Cấu hình Favicon (Biểu tượng trang web)
                    </h3>
                    <p className="text-[12px] text-[#5e6066]">
                      Tải lên hình ảnh nhỏ hiển thị trên tab trình duyệt (khuyên dùng ảnh vuông .png hoặc .ico).
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-4 pt-2">
                  <div className="w-12 h-12 bg-white rounded border border-[#141518]/20 flex items-center justify-center overflow-hidden shrink-0">
                    {content.brand.favicon ? (
                      <img
                        src={content.brand.favicon}
                        alt="Favicon"
                        className="w-full h-full object-contain p-1"
                      />
                    ) : (
                      <span className="text-[10px] text-[#5e6066]">Icon</span>
                    )}
                  </div>

                  <div className="flex-1 min-w-[240px] space-y-2">
                    <div className="flex flex-wrap gap-2">
                      <label className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#141518] text-[#f6f5f2] text-[13px] font-medium rounded-[4px] hover:bg-[#6b2230] cursor-pointer transition-colors">
                        <Upload className="w-4 h-4" /> Tải ảnh Favicon lên
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              const reader = new FileReader();
                              reader.onload = () => {
                                if (typeof reader.result === 'string') {
                                  wrappedUpdate((prev) => ({
                                    ...prev,
                                    brand: { ...prev.brand, favicon: reader.result as string },
                                  }));
                                }
                              };
                              reader.readAsDataURL(file);
                            }
                            e.target.value = '';
                          }}
                        />
                      </label>

                      {content.brand.favicon && (
                        <button
                          type="button"
                          onClick={() =>
                            wrappedUpdate((prev) => ({
                              ...prev,
                              brand: { ...prev.brand, favicon: '' },
                            }))
                          }
                          className="px-3 py-2.5 border border-[#6b2230]/40 text-[#6b2230] text-[13px] font-medium rounded-[4px] hover:bg-[#6b2230] hover:text-white transition-colors"
                        >
                          Xoá Favicon
                        </button>
                      )}
                    </div>
                    <p className="text-[11px] text-[#5e6066]">
                      Hỗ trợ định dạng PNG, JPG hoặc SVG. Hình ảnh sẽ được áp dụng ngay lập tức cho tab trình duyệt.
                    </p>
                  </div>
                </div>
              </div>

              {/* Admin Account & Password Configuration Card */}
              <div className="bg-[#f6f5f2] p-5 rounded-[4px] border border-[#141518]/12 space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-[#6b2230] text-white flex items-center justify-center shrink-0">
                    <Lock className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-[16px] font-medium text-[#141518]">
                      Tài khoản &amp; Bảo mật Quản trị
                    </h3>
                    <p className="text-[12px] text-[#5e6066]">
                      Đổi tên đăng nhập hoặc mật khẩu truy cập trang Quản trị (để trống mật khẩu mới nếu chỉ đổi tên đăng nhập).
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="block text-[12px] font-medium text-[#5e6066] mb-1">
                      Tên đăng nhập
                    </label>
                    <input
                      type="text"
                      value={authUsername}
                      onChange={(e) => setAuthUsername(e.target.value)}
                      className="w-full bg-white border border-[#141518]/14 rounded-[3px] px-3 py-2 text-[13px]"
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] font-medium text-[#5e6066] mb-1">
                      Mật khẩu hiện tại (bắt buộc)
                    </label>
                    <input
                      type="password"
                      value={authCurrentPass}
                      onChange={(e) => setAuthCurrentPass(e.target.value)}
                      placeholder="Nhập mật khẩu hiện tại"
                      className="w-full bg-white border border-[#141518]/14 rounded-[3px] px-3 py-2 text-[13px]"
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] font-medium text-[#5e6066] mb-1">
                      Mật khẩu mới (tối thiểu 6 ký tự)
                    </label>
                    <input
                      type="password"
                      value={authNewPass}
                      onChange={(e) => setAuthNewPass(e.target.value)}
                      placeholder="Để trống nếu giữ nguyên"
                      className="w-full bg-white border border-[#141518]/14 rounded-[3px] px-3 py-2 text-[13px]"
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] font-medium text-[#5e6066] mb-1">
                      Xác nhận mật khẩu mới
                    </label>
                    <input
                      type="password"
                      value={authConfirmPass}
                      onChange={(e) => setAuthConfirmPass(e.target.value)}
                      placeholder="Nhập lại mật khẩu mới"
                      className="w-full bg-white border border-[#141518]/14 rounded-[3px] px-3 py-2 text-[13px]"
                    />
                  </div>
                </div>

                {authMessage && (
                  <p
                    className={`text-[12px] font-medium ${
                      authMessage.type === 'ok' ? 'text-emerald-700' : 'text-[#6b2230]'
                    }`}
                  >
                    {authMessage.text}
                  </p>
                )}

                <button
                  type="button"
                  disabled={authSaving}
                  onClick={async () => {
                    setAuthMessage(null);
                    if (authNewPass && authNewPass !== authConfirmPass) {
                      setAuthMessage({ type: 'err', text: 'Mật khẩu xác nhận không khớp.' });
                      return;
                    }
                    setAuthSaving(true);
                    try {
                      const res = await updateAdminCredentials(
                        authCurrentPass,
                        authUsername,
                        authNewPass
                      );
                      if (res.ok) {
                        setAuthCurrentPass('');
                        setAuthNewPass('');
                        setAuthConfirmPass('');
                        setAuthMessage({
                          type: 'ok',
                          text: 'Đã cập nhật thông tin đăng nhập quản trị thành công.',
                        });
                        notifySaved();
                      } else {
                        setAuthMessage({
                          type: 'err',
                          text: res.error || 'Không thể cập nhật thông tin đăng nhập.',
                        });
                      }
                    } finally {
                      setAuthSaving(false);
                    }
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-[#141518] text-[#f6f5f2] text-[13px] font-medium rounded-[4px] hover:bg-[#6b2230] transition-colors disabled:opacity-60"
                >
                  <Check className="w-4 h-4" />
                  {authSaving ? 'Đang lưu...' : 'Cập nhật tài khoản Quản trị'}
                </button>
              </div>

              <div className="space-y-4">
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={handleExportJson}
                    className="inline-flex items-center gap-2 px-5 py-3 bg-[#141518] text-[#f6f5f2] text-[14px] font-medium rounded-[4px] hover:bg-[#6b2230]"
                  >
                    <Download className="w-4 h-4" /> Xuất file JSON
                  </button>

                  <button
                    type="button"
                    onClick={() => importRef.current?.click()}
                    className="inline-flex items-center gap-2 px-5 py-3 border border-[#141518]/20 bg-[#f6f5f2] text-[#141518] text-[14px] font-medium rounded-[4px] hover:border-[#141518]"
                  >
                    <Upload className="w-4 h-4" /> Nhập file JSON
                  </button>
                  <input
                    ref={importRef}
                    type="file"
                    accept="application/json"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleImportJson(file);
                      e.target.value = '';
                    }}
                  />

                  {onSyncD1 && (
                    <button
                      type="button"
                      disabled={d1Syncing}
                      onClick={async () => {
                        setD1Syncing(true);
                        setD1Message(null);
                        try {
                          const res = await onSyncD1();
                          setD1Message({ type: res.ok ? 'ok' : 'err', text: res.message });
                        } finally {
                          setD1Syncing(false);
                        }
                      }}
                      className="inline-flex items-center gap-2 px-5 py-3 bg-[#6b2230] text-[#f6f5f2] text-[14px] font-medium rounded-[4px] hover:bg-[#4f1722] disabled:opacity-60"
                    >
                      <Check className="w-4 h-4" />
                      {d1Syncing ? 'Đang đồng bộ D1...' : 'Đồng bộ lên Cloudflare D1'}
                    </button>
                  )}
                </div>

                <div className="text-[12px] text-[#5e6066]">
                  {d1State === 'synced' && 'Kết nối Cloudflare D1 đang hoạt động — thay đổi sẽ hiển thị cho mọi khách truy cập.'}
                  {d1State === 'schema-missing' && 'Đã gắn D1 nhưng chưa chạy file schema.sql — hãy chạy schema.sql trong bảng điều khiển D1.'}
                  {d1State === 'unbound' && 'Chưa gắn Cloudflare D1 (binding "DB") — dữ liệu hiện chỉ lưu trên trình duyệt này. Để mọi khách truy cập đều thấy sản phẩm, hãy gắn D1 binding tên DB trên Cloudflare Pages.'}
                  {d1Message && (
                    <p
                      className={`mt-1.5 font-medium ${
                        d1Message.type === 'ok' ? 'text-emerald-700' : 'text-[#6b2230]'
                      }`}
                    >
                      {d1Message.text}
                    </p>
                  )}
                </div>
              </div>

              <div className="pt-6 border-t border-[#141518]/12 space-y-5">
                <div className="bg-[#f6f5f2] p-5 rounded-[4px] border border-[#141518]/12 space-y-4">
                  <div>
                    <h3 className="text-[16px] font-medium text-[#141518]">
                      Bản mặc định &amp; Khôi phục
                    </h3>
                    <p className="text-[12px] text-[#5e6066] mt-1">
                      Mọi sản phẩm, hình ảnh, màu sắc và nội dung hiện có trên web sẽ được giữ làm bản mặc định. Khi bấm khôi phục, web sẽ quay về đúng trạng thái đã lưu làm mặc định này.
                    </p>
                    {baselineMeta && (
                      <p className="text-[12px] text-[#141518] font-medium mt-2">
                        Bản mặc định đang lưu: {baselineMeta.productCount} sản phẩm · {baselineMeta.categoryCount} danh mục (cập nhật lúc {baselineMeta.savedAt})
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    {onSetDefault && (
                      <button
                        type="button"
                        onClick={() => {
                          const nextMeta = onSetDefault();
                          setBaselineMeta(nextMeta || getBaselineMeta());
                          setBaselineSavedNotice(true);
                          setTimeout(() => setBaselineSavedNotice(false), 2500);
                          notifySaved();
                        }}
                        className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#141518] text-[#f6f5f2] text-[13px] font-medium rounded-[4px] hover:bg-[#6b2230] transition-colors"
                      >
                        <Check className="w-4 h-4" /> Lưu trang hiện tại làm mặc định
                      </button>
                    )}
                    {baselineSavedNotice && (
                      <span className="text-[12px] text-emerald-700 font-medium">
                        Đã lưu toàn bộ web hiện tại làm bản mặc định!
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4">
                  {confirmReset ? (
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="text-[14px] text-[#6b2230] font-medium">
                        {baselineMeta
                          ? 'Xác nhận khôi phục về bản mặc định đã lưu?'
                          : 'Xác nhận khôi phục toàn bộ dữ liệu mặc định?'}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          onReset();
                          setConfirmReset(false);
                          notifySaved();
                        }}
                        className="px-4 py-2 bg-[#6b2230] text-[#f6f5f2] text-[13px] font-medium rounded-[4px]"
                      >
                        Đồng ý khôi phục
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmReset(false)}
                        className="px-4 py-2 border border-[#141518]/20 text-[13px] rounded-[4px]"
                      >
                        Huỷ
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmReset(true)}
                      className="inline-flex items-center gap-2 px-4 py-2.5 border border-[#6b2230]/40 text-[#6b2230] text-[13px] font-medium rounded-[4px] hover:bg-[#6b2230] hover:text-[#f6f5f2] transition-colors"
                    >
                      <RotateCcw className="w-4 h-4" /> Khôi phục bản mặc định
                    </button>
                  )}

                  {onFactoryReset && (
                    <div>
                      {confirmFactoryReset ? (
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[12px] text-[#5e6066]">
                            Xoá trắng toàn bộ dữ liệu?
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              onFactoryReset();
                              setBaselineMeta(null);
                              setConfirmFactoryReset(false);
                              notifySaved();
                            }}
                            className="px-3 py-1.5 bg-[#141518] text-white text-[12px] rounded-[4px]"
                          >
                            Xoá trắng
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmFactoryReset(false)}
                            className="px-3 py-1.5 border border-[#141518]/20 text-[12px] rounded-[4px]"
                          >
                            Huỷ
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmFactoryReset(true)}
                          className="text-[12px] text-[#5e6066] hover:text-[#6b2230] underline underline-offset-4"
                        >
                          Xoá trắng về khung rỗng ban đầu
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
