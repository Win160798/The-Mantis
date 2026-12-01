import React, { useMemo, useState } from 'react';
import { Check, Download, MessageCircle, Minus, Plus, Search, Trash2, X } from 'lucide-react';
import {
  GENDER_LABELS,
  HalcyColourId,
  formatVnd,
  getCategoryLabel,
  getProductImagesForColour,
} from '../data/halcyCatalog';
import { HalcySiteContent, getColourFromList } from '../data/halcySiteStore';
import { CartItem, PageView } from '../types/navigation';

interface SearchModalProps {
  content: HalcySiteContent;
  open: boolean;
  onClose: () => void;
  onNavigate: (route: PageView) => void;
}

export const SearchModal: React.FC<SearchModalProps> = ({
  content,
  open,
  onClose,
  onNavigate,
}) => {
  const [query, setQuery] = useState('');
  const { products, colours, categories } = content;
  const coreNine = colours.filter((c) => c.isCoreNine);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return products.slice(0, 6);
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        getCategoryLabel(categories, p.category).toLowerCase().includes(q) ||
        p.shortDescription.toLowerCase().includes(q) ||
        p.colours.some((c) => getColourFromList(colours, c).name.toLowerCase().includes(q))
    );
  }, [query, products, colours, categories]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Tìm kiếm sản phẩm The Mantis"
      className="fixed inset-0 z-50 bg-[#141518]/50 flex items-start justify-center pt-16 sm:pt-24 px-4"
    >
      <div className="bg-[#f6f5f2] w-full max-w-3xl border border-[#141518]/18 rounded-[4px] p-6 sm:p-8 max-h-[80vh] flex flex-col">
        <div className="flex items-center gap-3 pb-4 border-b border-[#141518]/14">
          <Search className="w-5 h-5 text-[#5e6066]" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm áo len merino, đỏ rượu vang, sơ mi khoác ngoài, jean..."
            className="flex-1 bg-transparent text-[16px] text-[#141518] placeholder:text-[#5e6066] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng tìm kiếm"
            className="p-1 text-[#5e6066] hover:text-[#141518]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="py-3 border-b border-[#141518]/10 flex flex-wrap items-center gap-2">
          <span className="text-[11px] uppercase tracking-[0.06em] text-[#5e6066] mr-1">
            Theo màu:
          </span>
          {coreNine.map((col) => (
            <button
              key={col.id}
              type="button"
              onClick={() => {
                onClose();
                onNavigate({
                  name: 'shop',
                  colour: col.id,
                  heading: col.name,
                  subheading: col.note,
                });
              }}
              className="flex items-center gap-1.5 text-[12px] text-[#141518] hover:text-[#6b2230] px-2 py-0.5 bg-[#eceae6] rounded-[3px]"
            >
              <span
                className="w-2.5 h-2.5 rounded-full"
                style={{ backgroundColor: col.hex }}
              />
              <span>{col.name}</span>
            </button>
          ))}
        </div>

        <div className="mt-4 overflow-y-auto divide-y divide-[#141518]/10">
          {results.length === 0 ? (
            <p className="py-10 text-center text-[14px] text-[#5e6066]">
              {products.length === 0
                ? 'Chưa có sản phẩm nào trong cửa hàng.'
                : `Không tìm thấy sản phẩm cho “${query}”.`}
            </p>
          ) : (
            results.map((prod) => (
              <button
                key={prod.id}
                type="button"
                onClick={() => {
                  onClose();
                  onNavigate({
                    name: 'product',
                    productId: prod.id,
                    colourId: prod.defaultColour,
                  });
                }}
                className="w-full py-3.5 flex items-center justify-between gap-4 text-left hover:bg-[#eceae6]/70 px-2 transition-colors"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <div className="w-12 h-16 bg-[#eceae6] shrink-0 overflow-hidden rounded-[3px] flex items-center justify-center">
                    {(() => {
                      const img = getProductImagesForColour(prod, prod.defaultColour).frontImage;
                      return img ? (
                        <img
                          src={img}
                          alt={prod.name}
                          className={`w-full h-full ${
                            prod.preserveUploadedImage ? 'object-contain p-1' : 'object-cover'
                          }`}
                        />
                      ) : (
                        <span className="text-[9px] text-[#5e6066]">Ảnh</span>
                      );
                    })()}
                  </div>
                  <div className="min-w-0">
                    <p className="text-[15px] font-medium text-[#141518] truncate">
                      {prod.name}
                    </p>
                    <p className="text-[12px] text-[#5e6066]">
                      {GENDER_LABELS[prod.gender]} · {getCategoryLabel(categories, prod.category)} · {prod.fabricBadge}
                    </p>
                  </div>
                </div>
                <span className="text-[14px] tabular-nums text-[#141518] shrink-0">
                  {formatVnd(prod.price)}
                </span>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

interface BagDrawerProps {
  content: HalcySiteContent;
  open: boolean;
  items: CartItem[];
  onClose: () => void;
  onUpdateQty: (productId: string, colourId: HalcyColourId, size: string, delta: number) => void;
  onClearBag: () => void;
  onNavigate: (route: PageView) => void;
}

export const BagDrawer: React.FC<BagDrawerProps> = ({
  content,
  open,
  items,
  onClose,
  onUpdateQty,
  onClearBag,
  onNavigate,
}) => {
  const [checkoutDone, setCheckoutDone] = useState(false);
  const { products, colours, brand } = content;

  if (!open) return null;

  const subtotal = items.reduce((acc, item) => {
    const prod = products.find((p) => p.id === item.productId);
    return acc + (prod ? prod.price * item.quantity : 0);
  }, 0);

  const handleCheckout = () => {
    setCheckoutDone(true);
    onClearBag();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Giỏ hàng"
      className="fixed inset-0 z-50 bg-[#141518]/45 flex justify-end"
    >
      <div className="w-full max-w-md bg-[#f6f5f2] h-full flex flex-col border-l border-[#141518]/15">
        <div className="px-6 py-5 border-b border-[#141518]/12 flex items-center justify-between">
          <h2 className="text-[18px] font-medium text-[#141518]">Giỏ hàng của bạn</h2>
          <button
            type="button"
            onClick={() => {
              setCheckoutDone(false);
              onClose();
            }}
            aria-label="Đóng giỏ hàng"
            className="p-1 text-[#5e6066] hover:text-[#141518]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {checkoutDone ? (
            <div className="py-12 text-center space-y-4">
              <div className="w-10 h-10 mx-auto bg-[#6b2230] text-[#f6f5f2] rounded-full flex items-center justify-center">
                <Check className="w-5 h-5" />
              </div>
              <h3 className="text-[22px] font-medium text-[#141518]">Đã xác nhận đơn hàng</h3>
              <p className="text-[14px] text-[#5e6066] leading-relaxed">
                Được đóng gói bằng giấy không nhựa tại {brand.studioAddress}. Gửi đi trong vòng một ngày làm việc.
              </p>
              <button
                type="button"
                onClick={() => {
                  setCheckoutDone(false);
                  onClose();
                }}
                className="mt-4 px-6 py-3 bg-[#141518] text-[#f6f5f2] text-[13px] font-medium rounded-[4px]"
              >
                Tiếp tục xem đồ
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className="py-16 text-center space-y-4">
              <p className="text-[16px] text-[#141518]">Giỏ hàng hiện đang trống.</p>
              <p className="text-[13px] text-[#5e6066]">
                Mọi thiết kế đều nằm trong các gam màu dịu nhẹ để dễ dàng phối hợp cùng nhau.
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onNavigate({
                    name: 'shop',
                    heading: 'Tất cả sản phẩm',
                    subheading: 'Mọi thiết kế trong các gam màu hài hoà với nhau.',
                  });
                }}
                className="px-6 py-3 bg-[#141518] text-[#f6f5f2] text-[13px] font-medium rounded-[4px] hover:bg-[#6b2230]"
              >
                Xem sản phẩm
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-[#141518]/12">
              {items.map((item) => {
                const prod = products.find((p) => p.id === item.productId);
                if (!prod) return null;
                const col = getColourFromList(colours, item.colourId);
                return (
                  <li
                    key={`${item.productId}-${item.colourId}-${item.size}`}
                    className="py-4 flex gap-4"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onNavigate({
                          name: 'product',
                          productId: prod.id,
                          colourId: item.colourId,
                        });
                      }}
                      className="w-20 h-26 bg-[#eceae6] shrink-0 overflow-hidden rounded-[3px] flex items-center justify-center"
                    >
                      {(() => {
                        const img = getProductImagesForColour(prod, item.colourId).frontImage;
                        return img ? (
                          <img
                            src={img}
                            alt={prod.name}
                            className={`w-full h-full ${
                              prod.preserveUploadedImage ? 'object-contain p-1' : 'object-cover'
                            }`}
                          />
                        ) : (
                          <span className="text-[10px] text-[#5e6066]">Chưa có ảnh</span>
                        );
                      })()}
                    </button>

                    <div className="flex-1 min-w-0 flex flex-col justify-between">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-[14px] font-medium text-[#141518]">{prod.name}</p>
                          <p className="text-[12px] text-[#5e6066] mt-0.5">
                            {col.name} · Size {item.size}
                          </p>
                        </div>
                        <span className="text-[14px] tabular-nums text-[#141518]">
                          {formatVnd(prod.price * item.quantity)}
                        </span>
                      </div>

                      <div className="mt-3 flex items-center justify-between">
                        <div className="inline-flex items-center border border-[#141518]/18 rounded-[3px]">
                          <button
                            type="button"
                            aria-label="Giảm số lượng"
                            onClick={() =>
                              onUpdateQty(item.productId, item.colourId, item.size, -1)
                            }
                            className="w-7 h-7 flex items-center justify-center text-[#141518] hover:bg-[#eceae6]"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="w-8 text-center text-[12px] tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            aria-label="Tăng số lượng"
                            onClick={() =>
                              onUpdateQty(item.productId, item.colourId, item.size, 1)
                            }
                            className="w-7 h-7 flex items-center justify-center text-[#141518] hover:bg-[#eceae6]"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>

                        <button
                          type="button"
                          aria-label="Xoá sản phẩm"
                          onClick={() =>
                            onUpdateQty(item.productId, item.colourId, item.size, -item.quantity)
                          }
                          className="text-[#5e6066] hover:text-[#6b2230]"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {!checkoutDone && items.length > 0 && (
          <div className="p-6 border-t border-[#141518]/14 bg-[#eceae6] space-y-4">
            <div className="flex items-center justify-between text-[15px] font-medium text-[#141518]">
              <span>Tạm tính</span>
              <span className="tabular-nums">{formatVnd(subtotal)}</span>
            </div>
            <p className="text-[12px] text-[#5e6066]">
              Đã bao gồm thuế · Đổi trả miễn phí trong 30 ngày.
            </p>

            <div className="space-y-2 pt-1">
              {/* Nút Nhắn Fanpage Chốt Đơn */}
              <button
                type="button"
                onClick={() => {
                  const messengerTarget =
                    brand.messengerUsername ||
                    brand.socialLinks?.messenger ||
                    brand.socialLinks?.facebook ||
                    'nunwshop';
                  const cleanId = messengerTarget
                    .replace(/^https?:\/\/(www\.|m\.)?(facebook\.com|messenger\.com|m\.me)\//i, '')
                    .split(/[?#/]/)[0]
                    .trim() || 'nunwshop';

                  const summaryText = encodeURIComponent(
                    `Xin chào The Mantis, mình muốn chốt đơn giỏ hàng gồm:\n` +
                      items
                        .map((it) => {
                          const p = products.find((prod) => prod.id === it.productId);
                          const col = getColourFromList(colours, it.colourId);
                          return `- ${p?.name || it.productId} (${col.name}, Size ${it.size}) x${it.quantity}: ${formatVnd((p?.price || 0) * it.quantity)}`;
                        })
                        .join('\n') +
                      `\nTổng cộng: ${formatVnd(subtotal)}. Nhờ shop tư vấn giúp mình nhé!`
                  );

                  const userAgent = navigator.userAgent || '';
                  const isMobile = /Android|iPhone|iPad|iPod|Mobile/i.test(userAgent);
                  const webUrl = `https://m.me/${cleanId}`;

                  if (isMobile) {
                    window.location.href = `fb-messenger://user-thread/${cleanId}`;
                    setTimeout(() => {
                      if (!document.hidden) window.location.href = webUrl;
                    }, 1500);
                  } else {
                    window.open(webUrl, '_blank', 'noopener,noreferrer');
                  }
                }}
                className="w-full py-3.5 bg-[#006AFF] text-white text-[14px] font-semibold rounded-[4px] hover:bg-[#0056cc] transition-colors inline-flex items-center justify-center gap-2 shadow-sm"
              >
                <MessageCircle className="w-4 h-4" /> Nhắn Fanpage Chốt Đơn
              </button>

              {/* Nút Tải ảnh giỏ hàng (Canvas Composite) */}
              <button
                type="button"
                onClick={async () => {
                  try {
                    const canvas = document.createElement('canvas');
                    canvas.width = 800;
                    canvas.height = 200 + items.length * 110;
                    const ctx = canvas.getContext('2d');
                    if (!ctx) return;

                    ctx.fillStyle = '#f6f5f2';
                    ctx.fillRect(0, 0, canvas.width, canvas.height);

                    ctx.fillStyle = '#141518';
                    ctx.font = '700 24px system-ui, sans-serif';
                    ctx.fillText('THE MANTIS · ĐƠN HÀNG GIỎ HÀNG', 36, 48);

                    ctx.font = '14px system-ui, sans-serif';
                    ctx.fillStyle = '#5e6066';
                    ctx.fillText(`Ngày: ${new Date().toLocaleDateString('vi-VN')} · Cửa hàng 23 Đinh Châu, Đà Nẵng`, 36, 76);

                    let y = 110;
                    for (const item of items) {
                      const prod = products.find((p) => p.id === item.productId);
                      const col = getColourFromList(colours, item.colourId);
                      const imgUrl = prod ? getProductImagesForColour(prod, item.colourId).frontImage : '';

                      ctx.fillStyle = '#eceae6';
                      ctx.fillRect(36, y, 728, 90);

                      if (imgUrl) {
                        try {
                          const img = new Image();
                          img.crossOrigin = 'anonymous';
                          await new Promise((resolve) => {
                            img.onload = resolve;
                            img.onerror = resolve;
                            img.src = imgUrl;
                          });
                          ctx.drawImage(img, 46, y + 10, 50, 70);
                        } catch {
                          // skip image if load fails
                        }
                      }

                      ctx.fillStyle = '#141518';
                      ctx.font = '600 15px system-ui, sans-serif';
                      ctx.fillText(prod?.name || item.productId, 116, y + 32);

                      ctx.font = '13px system-ui, sans-serif';
                      ctx.fillStyle = '#5e6066';
                      ctx.fillText(`Màu: ${col.name} · Size: ${item.size} · Số lượng: ${item.quantity}`, 116, y + 56);

                      ctx.fillStyle = '#141518';
                      ctx.font = '600 15px system-ui, sans-serif';
                      ctx.textAlign = 'right';
                      ctx.fillText(formatVnd((prod?.price || 0) * item.quantity), 744, y + 45);
                      ctx.textAlign = 'left';

                      y += 105;
                    }

                    ctx.fillStyle = '#141518';
                    ctx.fillRect(36, y + 10, 728, 1);

                    ctx.font = '700 18px system-ui, sans-serif';
                    ctx.fillStyle = '#141518';
                    ctx.fillText('Tổng cộng:', 36, y + 44);
                    ctx.textAlign = 'right';
                    ctx.fillText(formatVnd(subtotal), 744, y + 44);
                    ctx.textAlign = 'left';

                    const dataUrl = canvas.toDataURL('image/png');
                    const link = document.createElement('a');
                    link.download = `Don-Hang-The-Mantis-${Date.now()}.png`;
                    link.href = dataUrl;
                    link.click();
                  } catch (err) {
                    console.error('Failed to export cart image:', err);
                  }
                }}
                className="w-full py-3 bg-white border border-[#141518]/20 text-[#141518] text-[13px] font-medium rounded-[4px] hover:border-[#141518] transition-colors inline-flex items-center justify-center gap-2"
              >
                <Download className="w-4 h-4" /> Tải ảnh giỏ hàng gửi Fanpage
              </button>
            </div>

            <button
              type="button"
              onClick={handleCheckout}
              className="w-full py-3.5 bg-[#141518] text-[#f6f5f2] text-[14px] font-semibold rounded-[4px] hover:bg-[#6b2230] transition-colors"
            >
              Thanh toán nhanh · {formatVnd(subtotal)}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
