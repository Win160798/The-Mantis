import React, { useState, useEffect } from 'react';
import { MessageCircle, Settings, Check, X, ExternalLink } from 'lucide-react';
import { HalcySiteContent } from '../data/halcySiteStore';

interface FloatingMessengerButtonProps {
  content: HalcySiteContent;
  editMode?: boolean;
  onUpdateContent?: (updater: (prev: HalcySiteContent) => HalcySiteContent) => void;
}

/**
 * Normalizes any Facebook or Messenger input (URL, username, or page ID)
 * into a clean identifier suitable for deep-linking.
 */
export function extractMessengerIdentifier(raw?: string): string {
  if (!raw || !raw.trim()) return 'nunwshop';
  let str = raw.trim();

  // Strip protocol and domain
  str = str.replace(/^https?:\/\/(www\.|m\.)?(facebook\.com|messenger\.com|m\.me)\//i, '');
  // Strip messages/t/ or profile.php?id= prefixes
  str = str.replace(/^messages\/t\//i, '');
  str = str.replace(/^profile\.php\?id=/i, '');
  // Strip trailing slashes, queries, hashes
  str = str.split(/[?#/]/)[0].trim();

  return str || 'nunwshop';
}

/**
 * Triggers native Facebook Messenger app on mobile without requiring browser login.
 * On desktop, opens m.me / messenger.com in a new tab.
 */
export function openDirectMessenger(identifierRaw: string) {
  const identifier = extractMessengerIdentifier(identifierRaw);
  const userAgent = navigator.userAgent || '';
  const isAndroid = /Android/i.test(userAgent);
  const isIOS = /iPhone|iPad|iPod/i.test(userAgent);
  const isMobile = isAndroid || isIOS || /Mobile|webOS|BlackBerry|IEMobile|Opera Mini/i.test(userAgent);

  const webFallbackUrl = `https://m.me/${identifier}`;

  if (!isMobile) {
    // Desktop: open web messenger in new window/tab
    window.open(webFallbackUrl, '_blank', 'noopener,noreferrer');
    return;
  }

  if (isAndroid) {
    // Chrome / Browser on Android Intent format:
    // Forces launch of package com.facebook.orca (native Messenger app)
    // and directly enters the user-thread chat.
    // If not installed, Chrome gracefully navigates to S.browser_fallback_url.
    const intentUrl = `intent://user-thread/${identifier}#Intent;package=com.facebook.orca;scheme=fb-messenger;S.browser_fallback_url=${encodeURIComponent(
      webFallbackUrl
    )};end`;

    try {
      window.location.href = intentUrl;
    } catch {
      window.location.href = `fb-messenger://user-thread/${identifier}`;
    }
    return;
  }

  if (isIOS) {
    // iOS Safari / WebKit:
    // fb-messenger://user-thread/{identifier} prompts the user: "Open in 'Messenger'?"
    // and launches the native Messenger application without demanding web login.
    const start = Date.now();
    const appUri = `fb-messenger://user-thread/${identifier}`;

    window.location.href = appUri;

    // Fallback if app is not installed (page stays active in browser)
    setTimeout(() => {
      if (!document.hidden && Date.now() - start < 2500) {
        window.location.href = webFallbackUrl;
      }
    }, 1500);
    return;
  }

  // Generic mobile fallback
  window.location.href = `fb-messenger://user-thread/${identifier}`;
  setTimeout(() => {
    if (!document.hidden) {
      window.location.href = webFallbackUrl;
    }
  }, 1500);
}

export const FloatingMessengerButton: React.FC<FloatingMessengerButtonProps> = ({
  content,
  editMode,
  onUpdateContent,
}) => {
  const [showBubble, setShowBubble] = useState(true);
  const [isConfigOpen, setIsConfigOpen] = useState(false);
  const [tempId, setTempId] = useState('');
  const [copiedNotification, setCopiedNotification] = useState(false);

  const messengerTarget =
    content.brand.messengerUsername ||
    content.brand.socialLinks?.messenger ||
    content.brand.socialLinks?.facebook ||
    'nunwshop';

  const cleanIdentifier = extractMessengerIdentifier(messengerTarget);

  useEffect(() => {
    setTempId(content.brand.messengerUsername || cleanIdentifier);
  }, [content.brand.messengerUsername, cleanIdentifier]);

  // Auto-hide callout bubble after 8 seconds on initial load, or if user scrolls heavily
  useEffect(() => {
    const timer = setTimeout(() => {
      setShowBubble(false);
    }, 8000);
    return () => clearTimeout(timer);
  }, []);

  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    openDirectMessenger(messengerTarget);
  };

  const handleSaveConfig = () => {
    const cleaned = extractMessengerIdentifier(tempId);
    onUpdateContent?.((prev) => ({
      ...prev,
      brand: {
        ...prev.brand,
        messengerUsername: cleaned,
        socialLinks: {
          ...(prev.brand.socialLinks || {
            tiktok: 'https://www.tiktok.com',
            facebook: 'https://www.facebook.com',
            zalo: 'https://zalo.me',
            instagram: 'https://www.instagram.com',
          }),
          messenger: `https://m.me/${cleaned}`,
        },
      },
    }));
    setIsConfigOpen(false);
    setCopiedNotification(true);
    setTimeout(() => setCopiedNotification(false), 3000);
  };

  return (
    <>
      <div
        className="fixed bottom-6 right-6 sm:bottom-8 sm:right-8 z-40 flex flex-col items-end select-none print:hidden"
        style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
        aria-label="Liên hệ qua Facebook Messenger"
      >
        {/* Subtle greeting bubble above button */}
        {showBubble && (
          <div className="mb-3 max-w-[220px] bg-white text-[#141518] px-3.5 py-2.5 rounded-2xl rounded-br-sm shadow-xl border border-[#141518]/10 text-[12px] leading-snug animate-in fade-in slide-in-from-bottom-2 duration-300 relative group">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setShowBubble(false);
              }}
              className="absolute -top-1.5 -left-1.5 w-4 h-4 bg-[#141518]/10 hover:bg-[#141518] hover:text-white rounded-full flex items-center justify-center text-[10px] text-[#5e6066] transition-colors"
              title="Đóng"
            >
              <X className="w-2.5 h-2.5" />
            </button>
            <p className="font-medium text-[#141518]">Chat với The Mantis</p>
            <p className="text-[#5e6066] text-[11px] mt-0.5">
              Tư vấn phối đồ &amp; hỗ trợ đặt hàng qua Messenger 24/7.
            </p>
          </div>
        )}

        {/* Floating Action Button */}
        <div className="relative group flex items-center">
          {/* Tooltip on Desktop hover */}
          <div className="hidden lg:flex items-center opacity-0 group-hover:opacity-100 pointer-events-none transition-all duration-200 translate-x-2 group-hover:translate-x-0 mr-3">
            <span className="bg-[#141518] text-[#f6f5f2] text-[12px] font-medium py-1.5 px-3 rounded-full shadow-lg whitespace-nowrap">
              Nhắn tin qua Messenger
            </span>
          </div>

          <button
            type="button"
            onClick={handleClick}
            className="relative flex items-center justify-center w-13 h-13 sm:w-14 sm:h-14 rounded-full bg-[#6b2230] text-[#f6f5f2] shadow-[0_8px_24px_rgba(107,34,48,0.35)] hover:shadow-[0_12px_32px_rgba(107,34,48,0.5)] hover:bg-[#521822] active:scale-95 hover:scale-105 transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-[#6b2230] focus:ring-offset-2"
            style={{}}
            title="Chat ngay qua Facebook Messenger"
          >
            {/* Authentic Messenger Icon (SVG) */}
            <svg
              className="w-6 h-6 sm:w-7 sm:h-7 text-white drop-shadow-sm"
              viewBox="0 0 28 28"
              fill="currentColor"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path d="M14 2C7.373 2 2 7.086 2 13.36c0 3.57 1.74 6.758 4.47 8.847v3.793a1 1 0 0 0 1.54.842l4.02-2.378c.642.1 1.3.156 1.97.156 6.627 0 12-5.086 12-11.36C26 7.086 20.627 2 14 2zm1.24 15.344-3.13-3.34-6.11 3.34 6.72-7.135 3.19 3.34 6.05-3.34-6.72 7.135z" />
            </svg>

            {/* Online Pulse Indicator */}
            <span className="absolute top-0 right-0 flex h-4 w-4">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-4 w-4 bg-emerald-500 border-2 border-white shadow-sm"></span>
            </span>
          </button>

          {/* Edit Mode Shortcut Gear for Admin */}
          {editMode && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIsConfigOpen(true);
              }}
              className="absolute -top-2 -left-2 w-7 h-7 bg-[#141518] hover:bg-[#6b2230] text-white rounded-full flex items-center justify-center shadow-md transition-colors"
              title="Cài đặt ID Messenger"
            >
              <Settings className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Admin / Live Edit Modal to set Messenger Page ID / Link */}
      {isConfigOpen && (
        <div className="fixed inset-0 z-50 bg-[#141518]/60 flex items-center justify-center p-4 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-[#f6f5f2] rounded-lg max-w-md w-full p-6 shadow-2xl border border-[#141518]/12 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#141518]/10">
              <div className="flex items-center gap-2">
                <div
                  className="w-7 h-7 rounded-full flex items-center justify-center text-white"
                  style={{
                    background:
                      'linear-gradient(135deg, #00B2FF 0%, #006AFF 50%, #A033FF 100%)',
                  }}
                >
                  <MessageCircle className="w-4 h-4" />
                </div>
                <h3 className="font-medium text-[16px]">Cài đặt Facebook Messenger</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsConfigOpen(false)}
                className="text-[#5e6066] hover:text-[#141518]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-[13px]">
              <div>
                <label className="block text-[12px] font-medium text-[#5e6066] uppercase tracking-wider mb-1">
                  ID hoặc Tên người dùng Fanpage Facebook
                </label>
                <input
                  type="text"
                  value={tempId}
                  onChange={(e) => setTempId(e.target.value)}
                  placeholder="Ví dụ: nunwshop hoặc 1000123456789"
                  className="w-full px-3.5 py-2.5 bg-white border border-[#141518]/20 rounded focus:outline-none focus:border-[#006AFF] font-mono text-[13px]"
                />
                <p className="text-[11px] text-[#5e6066] mt-1.5 leading-normal">
                  Bạn có thể dán link Fanpage (<code>facebook.com/tenfanpage</code>) hoặc link <code>m.me/...</code>. Hệ thống sẽ tự động lọc lấy ID để kích hoạt mở trực tiếp app Messenger trên điện thoại.
                </p>
              </div>

              <div className="bg-[#eceae6] p-3 rounded text-[12px] space-y-1">
                <p className="font-medium text-[#141518]">Cơ chế mở trên di động:</p>
                <p className="text-[#5e6066]">
                  • Android: Kích hoạt Intent trực tiếp vào ứng dụng Messenger (không qua web).
                </p>
                <p className="text-[#5e6066]">
                  • iOS (iPhone): Kích hoạt giao thức <code>fb-messenger://user-thread/</code> vào phòng chat ngay lập tức, không yêu cầu đăng nhập trên trình duyệt.
                </p>
              </div>

              <div className="pt-2 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => openDirectMessenger(tempId)}
                  className="inline-flex items-center gap-1.5 text-[12px] text-[#006AFF] hover:underline"
                >
                  <ExternalLink className="w-3.5 h-3.5" /> Thử mở Messenger ngay
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsConfigOpen(false)}
                    className="px-3.5 py-2 text-[13px] border border-[#141518]/20 rounded hover:bg-white"
                  >
                    Hủy
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveConfig}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#141518] hover:bg-[#6b2230] text-white rounded text-[13px] font-medium transition-colors"
                  >
                    <Check className="w-4 h-4" /> Lưu cấu hình
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {copiedNotification && (
        <div className="fixed bottom-24 right-6 z-50 bg-[#141518] text-white text-[12px] px-4 py-2 rounded-full shadow-lg animate-in fade-in slide-in-from-bottom-2">
          Đã lưu thông tin Messenger thành công!
        </div>
      )}
    </>
  );
};
