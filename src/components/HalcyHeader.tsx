import React, { useState, useRef, useEffect } from 'react';
import { Check, Menu, Pencil, Search, ShoppingBag, SlidersHorizontal, X } from 'lucide-react';
import { HalcySiteContent } from '../data/halcySiteStore';
import { PageView } from '../types/navigation';
import { HalcyWordmark } from './HalcyLogo';
import { EditableText } from './LiveVisualEditor';

interface HalcyHeaderProps {
  content: HalcySiteContent;
  currentRoute: PageView;
  bagCount: number;
  editMode: boolean;
  onToggleEditMode: () => void;
  onUpdateContent: (updater: (prev: HalcySiteContent) => HalcySiteContent) => void;
  onNavigate: (route: PageView) => void;
  onOpenSearch: () => void;
  onOpenBag: () => void;
}

type DropdownKey = 'men' | null;

export const HalcyHeader: React.FC<HalcyHeaderProps> = ({
  content,
  currentRoute,
  bagCount,
  editMode,
  onToggleEditMode,
  onUpdateContent,
  onNavigate,
  onOpenSearch,
  onOpenBag,
}) => {
  const [openDropdown, setOpenDropdown] = useState<DropdownKey>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setOpenDropdown(null);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenDropdown(null);
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const go = (route: PageView) => {
    setOpenDropdown(null);
    setMobileMenuOpen(false);
    onNavigate(route);
  };

  const isLiveEdit = editMode && currentRoute.name !== 'admin';

  const navMenLabel =
    !content.brand.navMen ||
    content.brand.navMen === 'Thời trang Nam' ||
    content.brand.navMen === 'Thời trang nam' ||
    content.brand.navMen.toLowerCase().includes('thời trang')
      ? 'Sản phẩm'
      : content.brand.navMen;

  return (
    <header
      ref={headerRef}
      className="sticky top-0 z-40 w-full bg-[#f6f5f2]/95 backdrop-blur-md border-b border-[#141518]/12"
    >
      {/* Visual Edit Mode Bar */}
      {isLiveEdit && (
        <div className="bg-[#6b2230] text-[#f6f5f2] px-4 sm:px-9 py-2 flex flex-wrap items-center justify-between gap-2 text-[12px]">
          <div className="flex items-center gap-2">
            <Pencil className="w-3.5 h-3.5 shrink-0" />
            <span>
              <strong>Chế độ sửa trực tiếp:</strong> Bấm thẳng vào bất kỳ chữ, ảnh, nút hoặc thẻ nào trên trang để sửa ngay. Quản lý sản phẩm/danh mục/màu tại mục Quản trị SP.
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">

            <button
              type="button"
              onClick={onToggleEditMode}
              className="px-3 py-1 bg-[#f6f5f2] text-[#141518] hover:bg-white rounded-[3px] font-semibold inline-flex items-center gap-1"
            >
              <Check className="w-3.5 h-3.5" /> Xong
            </button>
          </div>
        </div>
      )}



      {/* Main 3-Zone Nav */}
      <div className="max-w-[1440px] mx-auto px-4 sm:px-9 h-14 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="lg:hidden p-1.5 -ml-1.5 text-[#141518] hover:text-[#6b2230]"
            aria-label={mobileMenuOpen ? 'Đóng menu' : 'Mở menu'}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <button
            type="button"
            onClick={() => go({ name: 'home' })}
            aria-label="The Mantis trang chủ"
            className="text-[#141518] hover:text-[#6b2230] transition-colors py-1"
          >
            <HalcyWordmark className="h-[15px] sm:h-[18px] w-auto" />
          </button>
        </div>

        <nav className="hidden lg:flex items-center gap-7" aria-label="Điều hướng chính">
          <button
            type="button"
            onClick={() => {
              if (!isLiveEdit) go({ name: 'about' });
            }}
            className={`text-[14px] font-medium whitespace-nowrap shrink-0 transition-colors ${
              currentRoute.name === 'about'
                ? 'text-[#6b2230]'
                : 'text-[#141518] hover:text-[#6b2230]'
            }`}
          >
            <EditableText
              editMode={isLiveEdit}
              value={content.brand.navAbout}
              label="Menu Giới thiệu"
              onChange={(val) =>
                onUpdateContent((prev) => ({
                  ...prev,
                  brand: { ...prev.brand, navAbout: val },
                }))
              }
            />
          </button>

          <button
            type="button"
            onClick={() => {
              if (!isLiveEdit) {
                go({
                  name: 'shop',
                  gender: 'Men',
                  heading: 'Sản phẩm',
                  subheading: 'Trang phục mặc hằng ngày, gam màu dịu nhẹ dễ phối đồ.',
                });
              }
            }}
            className={`text-[14px] font-medium whitespace-nowrap shrink-0 transition-colors ${
              currentRoute.name === 'shop' && currentRoute.gender === 'Men'
                ? 'text-[#6b2230]'
                : 'text-[#141518] hover:text-[#6b2230]'
            }`}
          >
            <EditableText
              editMode={isLiveEdit}
              value={navMenLabel}
              label="Menu Sản phẩm"
              onChange={(val) =>
                onUpdateContent((prev) => ({
                  ...prev,
                  brand: { ...prev.brand, navMen: val },
                }))
              }
            />
          </button>


          <button
            type="button"
            onClick={() => {
              if (!isLiveEdit) go({ name: 'help' });
            }}
            className={`text-[14px] font-medium whitespace-nowrap shrink-0 transition-colors ${
              currentRoute.name === 'help'
                ? 'text-[#6b2230]'
                : 'text-[#141518] hover:text-[#6b2230]'
            }`}
          >
            Hỗ trợ
          </button>
        </nav>

        <div className="flex items-center gap-3 sm:gap-4 shrink-0">
          <button
            type="button"
            onClick={() => {
              setOpenDropdown(null);
              onOpenSearch();
            }}
            className="flex items-center gap-1.5 text-[14px] font-medium text-[#141518] hover:text-[#6b2230] transition-colors whitespace-nowrap shrink-0"
          >
            <Search className="w-4 h-4 stroke-[1.6]" />
            <span className="hidden md:inline">Tìm kiếm</span>
          </button>








          <button
            type="button"
            onClick={() => {
              setOpenDropdown(null);
              onOpenBag();
            }}
            className="flex items-center gap-1.5 text-[14px] font-medium text-[#141518] hover:text-[#6b2230] transition-colors whitespace-nowrap shrink-0"
          >
            <ShoppingBag className="w-4 h-4 stroke-[1.6]" />
            <span className="hidden sm:inline">Giỏ hàng</span>
            <span className="tabular-nums text-[13px] text-[#5e6066]">({bagCount})</span>
          </button>
        </div>
      </div>

      {/* Desktop Mega Dropdowns */}

      {openDropdown === 'men' && (
        <div className="hidden lg:block border-t border-[#141518]/12 bg-[#f6f5f2]">
          <div className="max-w-[1440px] mx-auto px-9 py-7">
            <p className="text-[11px] uppercase tracking-[0.08em] text-[#5e6066] mb-3.5">
              Sản phẩm
            </p>
            <div className="flex flex-wrap items-center gap-x-8 gap-y-2.5">
              <button
                type="button"
                onClick={() =>
                  go({
                    name: 'shop',
                    gender: 'Men',
                    category: 'All',
                    heading: 'Sản phẩm',
                    subheading: 'Trang phục mặc hằng ngày, gam màu dịu nhẹ dễ phối đồ.',
                  })
                }
                className="text-[15px] font-medium text-[#141518] hover:text-[#6b2230] transition-colors"
              >
                Tất cả sản phẩm
              </button>
              {content.categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() =>
                    go({
                      name: 'shop',
                      gender: 'Men',
                      category: cat.id,
                      heading: `Sản phẩm · ${cat.name}`,
                      subheading: 'Trang phục mặc hằng ngày, gam màu dịu nhẹ dễ phối đồ.',
                    })
                  }
                  className="text-[15px] text-[#141518] hover:text-[#6b2230] transition-colors"
                >
                  {cat.name}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-[#141518]/12 bg-[#f6f5f2] px-6 py-8 space-y-6">
          <button
            type="button"
            onClick={() => go({ name: 'about' })}
            className="w-full text-left py-3 text-[20px] sm:text-[22px] font-normal text-[#141518] hover:text-[#6b2230] border-b border-[#141518]/10 transition-colors"
          >
            {content.brand.navAbout}
          </button>
          <button
            type="button"
            onClick={() =>
              go({
                name: 'shop',
                gender: 'Men',
                heading: 'Sản phẩm',
                subheading: 'Trang phục mặc hằng ngày, gam màu dịu nhẹ dễ phối đồ.',
              })
            }
            className="w-full text-left py-3 text-[20px] sm:text-[22px] font-normal text-[#141518] hover:text-[#6b2230] border-b border-[#141518]/10 transition-colors"
          >
            {navMenLabel}
          </button>
          <button
            type="button"
            onClick={() => go({ name: 'help' })}
            className="w-full text-left py-3 text-[20px] sm:text-[22px] font-normal text-[#141518] hover:text-[#6b2230] transition-colors"
          >
            Hỗ trợ
          </button>
        </div>
      )}
    </header>
  );
};
