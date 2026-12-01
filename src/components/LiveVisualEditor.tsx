import React, { useEffect, useRef, useState } from 'react';
import { Check, ImagePlus, Pencil, Upload, X } from 'lucide-react';

interface EditableTextProps {
  editMode: boolean;
  value: string;
  onChange: (nextValue: string) => void;
  multiline?: boolean;
  className?: string;
  as?: 'span' | 'p' | 'h1' | 'h2' | 'h3' | 'div';
  label?: string;
}

export const EditableText: React.FC<EditableTextProps> = ({
  editMode,
  value,
  onChange,
  multiline = false,
  className = '',
  as = 'span',
  label,
}) => {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const inputRef = useRef<HTMLInputElement | HTMLTextAreaElement>(null);

  useEffect(() => {
    setDraft(value);
  }, [value]);

  useEffect(() => {
    if (editing) {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [editing]);

  if (!editMode) {
    const Tag = as;
    return <Tag className={className}>{value}</Tag>;
  }

  const commit = () => {
    setEditing(false);
    if (draft !== value) {
      onChange(draft);
    }
  };

  if (editing) {
    return (
      <span
        onClick={(e) => {
          e.stopPropagation();
          e.preventDefault();
        }}
        className="inline-block w-full min-w-[140px] bg-[#f6f5f2] text-[#141518] p-2 rounded-[4px] border-2 border-[#6b2230] shadow-md z-30 relative"
      >
        {label && (
          <span className="block text-[10px] uppercase tracking-[0.06em] text-[#6b2230] font-semibold mb-1">
            Đang sửa: {label}
          </span>
        )}
        {multiline ? (
          <textarea
            ref={inputRef as React.RefObject<HTMLTextAreaElement>}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                setDraft(value);
                setEditing(false);
              }
              if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                commit();
              }
            }}
            rows={Math.min(6, Math.max(2, draft.split('\n').length))}
            className="w-full bg-white border border-[#141518]/20 rounded-[3px] px-2.5 py-1.5 text-[14px] font-normal leading-relaxed text-[#141518] focus:outline-none focus:border-[#6b2230]"
          />
        ) : (
          <input
            ref={inputRef as React.RefObject<HTMLInputElement>}
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                commit();
              }
              if (e.key === 'Escape') {
                setDraft(value);
                setEditing(false);
              }
            }}
            className="w-full bg-white border border-[#141518]/20 rounded-[3px] px-2.5 py-1.5 text-[14px] font-normal text-[#141518] focus:outline-none focus:border-[#6b2230]"
          />
        )}
        <span className="mt-1.5 flex items-center justify-end gap-1.5">
          <button
            type="button"
            onClick={() => {
              setDraft(value);
              setEditing(false);
            }}
            className="px-2 py-1 text-[11px] bg-[#eceae6] text-[#141518] rounded-[3px] hover:bg-[#dedbd5]"
          >
            Huỷ
          </button>
          <button
            type="button"
            onClick={commit}
            className="px-2.5 py-1 text-[11px] font-semibold bg-[#6b2230] text-[#f6f5f2] rounded-[3px] hover:bg-[#521822] inline-flex items-center gap-1"
          >
            <Check className="w-3 h-3" /> Lưu chữ
          </button>
        </span>
      </span>
    );
  }

  const Tag = as;
  return (
    <Tag
      title={label ? `Bấm để sửa: ${label}` : 'Bấm để sửa chữ'}
      onClick={(e: React.MouseEvent) => {
        e.stopPropagation();
        e.preventDefault();
        setEditing(true);
      }}
      className={`${className} cursor-text rounded-[3px] outline-dashed outline-1 outline-[#6b2230]/55 hover:outline-2 hover:outline-[#6b2230] hover:bg-[#6b2230]/[0.06] transition-colors relative`}
    >
      {value || '(Trống — bấm để nhập)'}
    </Tag>
  );
};

interface EditableImageProps {
  editMode: boolean;
  src: string;
  alt: string;
  onChange: (nextSrc: string) => void;
  className?: string;
  containerClassName?: string;
  label?: string;
  preserveFit?: boolean;
  onTogglePreserveFit?: (next: boolean) => void;
  secondarySrc?: string;
  secondaryLabel?: string;
  onSecondaryChange?: (nextSrc: string) => void;
  loading?: 'lazy' | 'eager';
}

export const EditableImage: React.FC<EditableImageProps> = ({
  editMode,
  src,
  alt,
  onChange,
  className = 'w-full h-full object-cover',
  containerClassName = 'relative w-full h-full',
  label = 'Hình ảnh',
  preserveFit,
  onTogglePreserveFit,
  secondarySrc,
  secondaryLabel = 'Ảnh mặt sau',
  onSecondaryChange,
  loading,
}) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [urlDraft, setUrlDraft] = useState(src);
  const [secUrlDraft, setSecUrlDraft] = useState(secondarySrc || '');
  const fileRef = useRef<HTMLInputElement>(null);
  const secFileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setUrlDraft(src);
  }, [src]);

  useEffect(() => {
    setSecUrlDraft(secondarySrc || '');
  }, [secondarySrc]);

  if (!editMode) {
    return <img src={src} alt={alt} loading={loading} className={className} />;
  }

  const handleFilePick = (
    e: React.ChangeEvent<HTMLInputElement>,
    cb: (dataUrl: string) => void,
    setLocal: (val: string) => void
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setLocal(reader.result);
        cb(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <>
      <div
        onClick={(e) => {
          e.stopPropagation();
          e.preventDefault();
          setModalOpen(true);
        }}
        title={`Bấm để đổi ảnh: ${label}`}
        className={`${containerClassName} group/editimg cursor-pointer`}
      >
        <img src={src} alt={alt} loading={loading} className={className} />
        <div className="absolute inset-0 bg-[#141518]/0 group-hover/editimg:bg-[#141518]/28 transition-colors flex items-center justify-center pointer-events-none">
          <span className="opacity-95 bg-[#141518]/88 text-[#f6f5f2] px-2.5 py-1.5 rounded-[4px] text-[11px] font-medium inline-flex items-center gap-1.5 shadow-sm">
            <ImagePlus className="w-3.5 h-3.5" />
            Đổi ảnh
          </span>
        </div>
      </div>

      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            e.stopPropagation();
            if (e.target === e.currentTarget) setModalOpen(false);
          }}
          className="fixed inset-0 z-[70] bg-[#141518]/60 flex items-center justify-center p-4"
        >
          <div className="bg-[#f6f5f2] text-[#141518] w-full max-w-lg border border-[#141518]/20 rounded-[4px] p-5 sm:p-6 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-[#141518]/12">
              <div className="flex items-center gap-2">
                <Pencil className="w-4 h-4 text-[#6b2230]" />
                <h3 className="text-[16px] font-semibold">Chỉnh sửa ảnh · {label}</h3>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-[#5e6066] hover:text-[#141518]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Primary Image */}
            <div className="space-y-3">
              <div className="flex items-center gap-4">
                <div className="w-24 h-28 bg-[#eceae6] border border-[#141518]/12 rounded-[4px] overflow-hidden shrink-0 flex items-center justify-center">
                  {src ? (
                    <img src={src} alt={alt} className="w-full h-full object-contain" />
                  ) : (
                    <span className="text-[11px] text-[#5e6066]">Chưa có ảnh</span>
                  )}
                </div>
                <div className="flex-1 space-y-2">
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="w-full px-4 py-2.5 bg-[#141518] text-[#f6f5f2] text-[13px] font-semibold rounded-[4px] hover:bg-[#6b2230] inline-flex items-center justify-center gap-2"
                  >
                    <Upload className="w-4 h-4" />
                    Tải ảnh từ máy lên
                  </button>
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleFilePick(e, onChange, setUrlDraft)}
                    className="hidden"
                  />
                  <p className="text-[11px] text-[#5e6066]">
                    Hoặc dán đường dẫn URL ảnh ở ô bên dưới:
                  </p>
                </div>
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={urlDraft}
                  onChange={(e) => setUrlDraft(e.target.value)}
                  placeholder="https://... hoặc data:image/..."
                  className="flex-1 bg-[#eceae6] border border-[#141518]/16 rounded-[4px] px-3 py-2 text-[12px] text-[#141518] focus:outline-none focus:border-[#6b2230]"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (urlDraft.trim()) onChange(urlDraft.trim());
                  }}
                  className="px-3.5 py-2 bg-[#eceae6] hover:bg-[#141518] hover:text-[#f6f5f2] text-[12px] font-medium rounded-[4px] transition-colors"
                >
                  Áp dụng URL
                </button>
              </div>
            </div>

            {onTogglePreserveFit && (
              <label className="flex items-start gap-2.5 p-3 bg-[#eceae6] rounded-[4px] text-[13px] cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(preserveFit)}
                  onChange={(e) => onTogglePreserveFit(e.target.checked)}
                  className="mt-0.5 accent-[#6b2230]"
                />
                <span>
                  <strong className="font-medium block">Giữ nguyên ảnh gốc không cắt góc</strong>
                  <span className="text-[12px] text-[#5e6066]">
                    Hiển thị toàn bộ ảnh sản phẩm của bạn mà không phóng to hay cắt xén chi tiết.
                  </span>
                </span>
              </label>
            )}

            {/* Optional Secondary Image (e.g., Product Back Photo) */}
            {onSecondaryChange && (
              <div className="pt-4 border-t border-[#141518]/12 space-y-3">
                <p className="text-[13px] font-semibold">{secondaryLabel}</p>
                <div className="flex items-center gap-4">
                  <div className="w-20 h-24 bg-[#eceae6] border border-[#141518]/12 rounded-[4px] overflow-hidden shrink-0 flex items-center justify-center">
                    {secondarySrc ? (
                      <img src={secondarySrc} alt="" className="w-full h-full object-contain" />
                    ) : (
                      <span className="text-[11px] text-[#5e6066]">Trống</span>
                    )}
                  </div>
                  <div className="flex-1 space-y-2">
                    <button
                      type="button"
                      onClick={() => secFileRef.current?.click()}
                      className="px-3.5 py-2 bg-[#eceae6] border border-[#141518]/18 text-[#141518] text-[12px] font-medium rounded-[4px] hover:border-[#141518] inline-flex items-center gap-1.5"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      Tải {secondaryLabel.toLowerCase()}
                    </button>
                    <input
                      ref={secFileRef}
                      type="file"
                      accept="image/*"
                      onChange={(e) =>
                        handleFilePick(e, onSecondaryChange, setSecUrlDraft)
                      }
                      className="hidden"
                    />
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={secUrlDraft}
                        onChange={(e) => setSecUrlDraft(e.target.value)}
                        placeholder="URL ảnh mặt sau..."
                        className="flex-1 bg-[#eceae6] border border-[#141518]/16 rounded-[4px] px-2.5 py-1.5 text-[12px]"
                      />
                      <button
                        type="button"
                        onClick={() => onSecondaryChange(secUrlDraft.trim())}
                        className="px-3 py-1.5 bg-[#eceae6] text-[12px] rounded-[4px] hover:bg-[#141518] hover:text-[#f6f5f2]"
                      >
                        Lưu
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-5 py-2.5 bg-[#6b2230] text-[#f6f5f2] text-[13px] font-semibold rounded-[4px] hover:bg-[#521822]"
              >
                Xong
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
