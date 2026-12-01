import React, { useRef, useState } from 'react';
import { ExternalLink, MapPin, Upload, X } from 'lucide-react';
import { HalcySiteContent } from '../data/halcySiteStore';
import { PageView } from '../types/navigation';
import { HalcyWordmark } from './HalcyLogo';
import { EditableText } from './LiveVisualEditor';

interface HalcyFooterProps {
  content: HalcySiteContent;
  editMode?: boolean;
  onUpdateContent?: (updater: (prev: HalcySiteContent) => HalcySiteContent) => void;
  onNavigate: (route: PageView) => void;
}

const TikTokIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1V9.01a6.27 6.27 0 0 0-.79-.05 6.34 6.34 0 0 0-6.34 6.34 6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.33-6.34V8.7a8.18 8.18 0 0 0 4.77 1.52V6.77a4.85 4.85 0 0 1-1-.08Z" />
  </svg>
);

const FacebookIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4v-8.5Z" />
  </svg>
);

const ZaloIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M12 2.5C6.48 2.5 2 6.46 2 11.35c0 2.74 1.4 5.19 3.61 6.82-.15 1.15-.65 2.41-1.36 3.31-.2.26.02.63.34.57 1.54-.27 3.24-.97 4.29-1.66 1 .24 2.04.37 3.12.37 5.52 0 10-3.96 10-8.85S17.52 2.5 12 2.5Z"
      fill="currentColor"
    />
    <path
      d="M7.2 8.7h4.3l-4.1 5.1h4.3M13.3 10.6c-.9 0-1.5.7-1.5 1.6s.6 1.6 1.5 1.6 1.5-.7 1.5-1.6-.6-1.6-1.5-1.6Zm1.5-2.1v5.3m1.9-5.3v5.3m1.7-3.2c-.9 0-1.5.7-1.5 1.6s.6 1.6 1.5 1.6 1.5-.7 1.5-1.6-.6-1.6-1.5-1.6Z"
      stroke="#f6f5f2"
      strokeWidth="1.25"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const InstagramIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" className={className} aria-hidden="true">
    <rect x="3" y="3" width="18" height="18" rx="5" />
    <circle cx="12" cy="12" r="4" />
    <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
  </svg>
);

export const HalcyFooter: React.FC<HalcyFooterProps> = ({
  content,
  editMode = false,
  onUpdateContent,
  onNavigate,
}) => {
  const logoInputRef = useRef<HTMLInputElement>(null);
  const [editingSocial, setEditingSocial] = useState<
    'tiktok' | 'facebook' | 'zalo' | 'instagram' | null
  >(null);
  const isLiveEdit = editMode && Boolean(onUpdateContent);
  const storeAddress = content.brand.studioAddress || '23 Đinh Châu, Cẩm Lệ, Đà Nẵng';
  const encodedMapQuery = encodeURIComponent(storeAddress);
  const socialLinks = content.brand.socialLinks || {
    tiktok: 'https://www.tiktok.com',
    facebook: 'https://www.facebook.com',
    zalo: 'https://zalo.me',
    instagram: 'https://www.instagram.com',
  };

  const handleLogoUpload = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUpdateContent?.((prev) => ({
          ...prev,
          brand: { ...prev.brand, footerLogoImage: reader.result as string },
        }));
      }
    };
    reader.readAsDataURL(file);
  };

  const socials = [
    {
      key: 'tiktok' as const,
      label: 'TikTok',
      url: socialLinks.tiktok,
      delay: '0ms',
      hoverStyle: 'hover:bg-[#141518] hover:text-[#f6f5f2] hover:border-[#141518]',
      icon: <TikTokIcon className="w-5 h-5 transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6" />,
    },
    {
      key: 'facebook' as const,
      label: 'Facebook',
      url: socialLinks.facebook,
      delay: '250ms',
      hoverStyle: 'hover:bg-[#1877F2] hover:text-white hover:border-[#1877F2]',
      icon: <FacebookIcon className="w-5 h-5 transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6" />,
    },
    {
      key: 'zalo' as const,
      label: 'Zalo',
      url: socialLinks.zalo,
      delay: '500ms',
      hoverStyle: 'hover:bg-[#0068FF] hover:text-white hover:border-[#0068FF]',
      icon: <ZaloIcon className="w-5 h-5 transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6" />,
    },
    {
      key: 'instagram' as const,
      label: 'Instagram',
      url: socialLinks.instagram,
      delay: '750ms',
      hoverStyle: 'hover:bg-[#6b2230] hover:text-[#f6f5f2] hover:border-[#6b2230]',
      icon: <InstagramIcon className="w-5 h-5 transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6" />,
    },
  ];

  return (
    <footer className="bg-[#f6f5f2] border-t border-[#141518]/14 text-[#141518]">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-9 pt-14 pb-10">
        {/* Top Row: Brand Logo (Left) + 4 Animated Social Icons (Right) */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-8 pb-12 border-b border-[#141518]/12">
          {/* Left: Brand Logo */}
          <div className="space-y-3 max-w-md">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  if (isLiveEdit) {
                    logoInputRef.current?.click();
                  } else {
                    onNavigate({ name: 'home' });
                  }
                }}
                aria-label="Logo thương hiệu"
                className={`group relative inline-flex items-center text-[#141518] ${
                  isLiveEdit
                    ? 'p-2 rounded-[4px] border border-dashed border-[#6b2230] bg-[#eceae6]/70 hover:bg-[#eceae6]'
                    : ''
                }`}
              >
                {content.brand.footerLogoImage ? (
                  <img
                    src={content.brand.footerLogoImage}
                    alt="Logo thương hiệu"
                    className="h-11 sm:h-13 w-auto object-contain"
                  />
                ) : (
                  <HalcyWordmark className="h-9 sm:h-11 w-auto" />
                )}
                {isLiveEdit && (
                  <span className="ml-3 inline-flex items-center gap-1 px-2 py-1 rounded-[3px] bg-[#141518] text-[#f6f5f2] text-[11px] font-medium">
                    <Upload className="w-3 h-3" /> Đổi logo
                  </span>
                )}
              </button>

              {isLiveEdit && content.brand.footerLogoImage && (
                <button
                  type="button"
                  onClick={() =>
                    onUpdateContent?.((prev) => ({
                      ...prev,
                      brand: { ...prev.brand, footerLogoImage: '' },
                    }))
                  }
                  title="Dùng chữ The Mantis mặc định"
                  className="p-1.5 rounded-[3px] border border-[#141518]/20 text-[#5e6066] hover:text-[#6b2230]"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}

              <input
                ref={logoInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleLogoUpload(file);
                  e.target.value = '';
                }}
              />
            </div>

            <p className="text-[14px] text-[#5e6066] leading-relaxed">
              <EditableText
                editMode={isLiveEdit}
                value={
                  content.brand.footerTagline ||
                  'Trang phục nam tối giản, sắc màu dịu nhẹ dễ phối hợp hằng ngày.'
                }
                label="Khẩu hiệu chân trang"
                onChange={(val) =>
                  onUpdateContent?.((prev) => ({
                    ...prev,
                    brand: { ...prev.brand, footerTagline: val },
                  }))
                }
              />
            </p>
          </div>

          {/* Right: 4 Animated Social Media Icons */}
          <div className="flex flex-col md:items-end gap-3">
            <p className="text-[11px] uppercase tracking-[0.08em] text-[#5e6066]">
              Kết nối với chúng tôi
            </p>
            <div className="flex flex-wrap items-center gap-3">
              {socials.map((item) =>
                isLiveEdit ? (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() =>
                      setEditingSocial((cur) => (cur === item.key ? null : item.key))
                    }
                    style={{ animationDelay: item.delay }}
                    className={`social-float-btn group relative overflow-hidden inline-flex items-center gap-2.5 px-4 py-2.5 rounded-[4px] bg-[#eceae6] border border-[#141518]/14 text-[#141518] text-[13px] font-medium transition-all duration-300 hover:shadow-md ${item.hoverStyle}`}
                  >
                    <span className="social-shimmer" />
                    {item.icon}
                    <span>{item.label}</span>
                  </button>
                ) : (
                  <a
                    key={item.key}
                    href={item.url || '#'}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={item.label}
                    style={{ animationDelay: item.delay }}
                    className={`social-float-btn group relative overflow-hidden inline-flex items-center gap-2.5 px-4 py-2.5 rounded-[4px] bg-[#eceae6] border border-[#141518]/14 text-[#141518] text-[13px] font-medium transition-all duration-300 hover:shadow-md ${item.hoverStyle}`}
                  >
                    <span className="social-shimmer" />
                    {item.icon}
                    <span>{item.label}</span>
                  </a>
                )
              )}
            </div>

            {isLiveEdit && editingSocial && (
              <div className="flex items-center gap-2 bg-[#eceae6] border border-[#141518]/18 rounded-[4px] px-3 py-1.5 w-full md:w-80">
                <span className="text-[11px] font-semibold uppercase text-[#6b2230] shrink-0">
                  {editingSocial}:
                </span>
                <input
                  type="url"
                  value={socialLinks[editingSocial]}
                  onChange={(e) =>
                    onUpdateContent?.((prev) => ({
                      ...prev,
                      brand: {
                        ...prev.brand,
                        socialLinks: {
                          ...(prev.brand.socialLinks || {
                            tiktok: 'https://www.tiktok.com',
                            facebook: 'https://www.facebook.com',
                            zalo: 'https://zalo.me',
                            instagram: 'https://www.instagram.com',
                          }),
                          [editingSocial]: e.target.value,
                        },
                      },
                    }))
                  }
                  placeholder="https://..."
                  className="flex-1 bg-transparent text-[12px] text-[#141518] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setEditingSocial(null)}
                  className="text-[11px] font-medium text-[#141518] hover:text-[#6b2230]"
                >
                  Xong
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Store Location & Google Map Row */}
        <div className="py-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch border-b border-[#141518]/12">
          <div className="lg:col-span-5 flex flex-col justify-between gap-6 rounded-[4px] bg-[#eceae6]/75 border border-[#141518]/12 p-6 sm:p-7">
            <div>
              <p className="text-[11px] uppercase tracking-[0.12em] text-[#6b2230] font-semibold">
                Địa chỉ cửa hàng
              </p>
              <div className="mt-3 flex items-start gap-2.5">
                <MapPin className="w-5 h-5 text-[#6b2230] shrink-0 mt-1" />
                <h3 className="halcy-heading text-[22px] sm:text-[26px] text-[#141518]">
                  <EditableText
                    editMode={isLiveEdit}
                    multiline
                    value={storeAddress}
                    label="Địa chỉ cửa hàng (Google Maps)"
                    onChange={(val) =>
                      onUpdateContent?.((prev) => ({
                        ...prev,
                        brand: { ...prev.brand, studioAddress: val },
                      }))
                    }
                  />
                </h3>
              </div>

              <div className="mt-4 space-y-1.5 text-[14px] text-[#5e6066]">
                <p>
                  <EditableText
                    editMode={isLiveEdit}
                    value={content.brand.studioHours}
                    label="Giờ mở cửa"
                    onChange={(val) =>
                      onUpdateContent?.((prev) => ({
                        ...prev,
                        brand: { ...prev.brand, studioHours: val },
                      }))
                    }
                  />
                </p>
                <p>
                  <EditableText
                    editMode={isLiveEdit}
                    value={content.brand.phone}
                    label="Số điện thoại"
                    onChange={(val) =>
                      onUpdateContent?.((prev) => ({
                        ...prev,
                        brand: { ...prev.brand, phone: val },
                      }))
                    }
                  />
                </p>
                <p>
                  <EditableText
                    editMode={isLiveEdit}
                    value={content.brand.email}
                    label="Email liên hệ"
                    onChange={(val) =>
                      onUpdateContent?.((prev) => ({
                        ...prev,
                        brand: { ...prev.brand, email: val },
                      }))
                    }
                  />
                </p>
              </div>
            </div>

            <div>
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${encodedMapQuery}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[4px] bg-[#141518] text-[#f6f5f2] text-[13px] font-medium hover:bg-[#6b2230] transition-colors"
              >
                <span>Mở trên Google Maps</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>

          <div className="lg:col-span-7 rounded-[4px] overflow-hidden border border-[#141518]/14 bg-[#eceae6] min-h-[260px] sm:min-h-[300px]">
            <iframe
              title={`Bản đồ Google Maps — ${storeAddress}`}
              src={`https://maps.google.com/maps?q=${encodedMapQuery}&t=&z=16&ie=UTF8&iwloc=&output=embed`}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className="w-full h-full min-h-[260px] sm:min-h-[300px] border-0"
            />
          </div>
        </div>

        {/* Middle Row: Navigation Columns (Giới thiệu, Sản phẩm, Hỗ trợ) */}
        {(() => {
          const aboutSections = content.pages.aboutSections || [];
          const helpSections = content.pages.helpSections || [];
          return (
            <div className="py-12 grid grid-cols-1 sm:grid-cols-3 gap-8 border-b border-[#141518]/12">
              {/* 1. GIỚI THIỆU */}
              <div>
                <button
                  type="button"
                  onClick={() => onNavigate({ name: 'about' })}
                  className="text-[12px] uppercase tracking-[0.08em] text-[#5e6066] hover:text-[#141518] mb-4 text-left block font-normal transition-colors"
                >
                  Giới thiệu
                </button>
                {aboutSections.length > 0 && (
                  <ul className="space-y-2.5 text-[14px]">
                    {aboutSections.map((sec) => (
                      <li key={sec.id}>
                        <button
                          type="button"
                          onClick={() => onNavigate({ name: 'about', section: sec.id })}
                          className="hover:text-[#6b2230] text-left"
                        >
                          {sec.title}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* 2. SẢN PHẨM */}
              <div>
                <p className="text-[12px] uppercase tracking-[0.08em] text-[#5e6066] mb-4">
                  Sản phẩm
                </p>
                <ul className="space-y-2.5 text-[14px]">
                  <li>
                    <button
                      type="button"
                      onClick={() =>
                        onNavigate({
                          name: 'shop',
                          heading: 'Tất cả sản phẩm',
                          subheading: 'Mọi thiết kế đều nằm trong các gam màu hài hoà với nhau.',
                        })
                      }
                      className="hover:text-[#6b2230] text-left font-medium"
                    >
                      Tất cả sản phẩm
                    </button>
                  </li>
                  {content.categories.map((cat) => (
                    <li key={cat.id}>
                      <button
                        type="button"
                        onClick={() =>
                          onNavigate({
                            name: 'shop',
                            category: cat.id,
                            heading: cat.name,
                            subheading: `Danh mục ${cat.name} của The Mantis.`,
                          })
                        }
                        className="hover:text-[#6b2230] text-left"
                      >
                        {cat.name}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>

              {/* 3. HỖ TRỢ */}
              <div>
                <p className="text-[12px] uppercase tracking-[0.08em] text-[#5e6066] mb-4">
                  Hỗ trợ
                </p>
                <ul className="space-y-2.5 text-[14px]">
                  {helpSections.length > 0 ? (
                    helpSections.map((sec) => (
                      <li key={sec.id}>
                        <button
                          type="button"
                          onClick={() => onNavigate({ name: 'help', section: sec.id })}
                          className="hover:text-[#6b2230] text-left"
                        >
                          {sec.title}
                        </button>
                      </li>
                    ))
                  ) : (
                    <li>
                      <button
                        type="button"
                        onClick={() => onNavigate({ name: 'help' })}
                        className="hover:text-[#6b2230] text-left"
                      >
                        Chính sách bán hàng
                      </button>
                    </li>
                  )}
                </ul>
              </div>
            </div>
          );
        })()}

        <div className="pt-8 text-[#141518]">
          <HalcyWordmark className="w-full h-auto" />
        </div>
      </div>
    </footer>
  );
};
