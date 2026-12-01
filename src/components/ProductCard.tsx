import React, { useState } from 'react';
import {
  HalcyColour,
  HalcyColourId,
  HalcyProduct,
  formatVnd,
  getProductImagesForColour,
} from '../data/halcyCatalog';
import { getColourFromList } from '../data/halcySiteStore';
import { EditableImage, EditableText } from './LiveVisualEditor';

interface ProductCardProps {
  product: HalcyProduct & { preserveUploadedImage?: boolean };
  colours: HalcyColour[];
  initialColour?: HalcyColourId;
  onOpenProduct: (productId: string, colourId: HalcyColourId) => void;
  darkBackdrop?: boolean;
  editMode?: boolean;
  onUpdateProduct?: (
    productId: string,
    patch: Partial<HalcyProduct & { preserveUploadedImage?: boolean }>
  ) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  colours,
  initialColour,
  onOpenProduct,
  darkBackdrop = false,
  editMode = false,
  onUpdateProduct,
}) => {
  const [selectedColour, setSelectedColour] = useState<HalcyColourId>(
    initialColour && product.colours.includes(initialColour)
      ? initialColour
      : product.defaultColour
  );

  const activeColourObj = getColourFromList(colours, selectedColour);
  const preserveFit = product.preserveUploadedImage;
  const activeImgs = getProductImagesForColour(product, selectedColour);
  const activeFront = activeImgs.frontImage;
  const activeBack = activeImgs.backImage;

  const updateActiveColourImg = (field: 'frontImage' | 'backImage', url: string) => {
    if (!onUpdateProduct) return;
    const prevMap = product.colourImages || {};
    const isDef = selectedColour === product.defaultColour;
    const prevVar = prevMap[selectedColour] || {
      frontImage: isDef ? product.frontImage : '',
      backImage: isDef ? product.backImage : '',
      galleryImages: isDef ? product.galleryImages || [] : [],
    };
    const nextVar = { ...prevVar, [field]: url };
    onUpdateProduct(product.id, {
      ...(isDef ? { [field]: url } : {}),
      colourImages: { ...prevMap, [selectedColour]: nextVar },
    });
  };

  return (
    <article className="group flex flex-col">
      <div
        onClick={() => {
          if (!editMode) onOpenProduct(product.id, selectedColour);
        }}
        className={`relative block w-full aspect-[1000/1491] overflow-hidden text-left rounded-[4px] ${
          !editMode ? 'cursor-pointer' : ''
        } ${darkBackdrop ? 'bg-[#1e1f23]' : 'bg-[#eceae6]'}`}
      >
        {editMode && onUpdateProduct ? (
          <EditableImage
            editMode={true}
            src={activeFront}
            alt={`${product.name} · ${activeColourObj.name}`}
            label={`${product.name} (${activeColourObj.name})`}
            onChange={(url) => updateActiveColourImg('frontImage', url)}
            secondarySrc={activeBack}
            secondaryLabel={`Ảnh mặt sau (${activeColourObj.name})`}
            onSecondaryChange={(url) => updateActiveColourImg('backImage', url)}
            preserveFit={preserveFit}
            onTogglePreserveFit={(val) =>
              onUpdateProduct(product.id, { preserveUploadedImage: val })
            }
            className={`w-full h-full ${
              preserveFit ? 'object-contain p-2' : 'object-cover object-top'
            }`}
          />
        ) : activeFront ? (
          <>
            <img
              src={activeFront}
              alt={`${product.name}, màu ${activeColourObj.name}, mặt trước`}
              loading="lazy"
              className={`absolute inset-0 w-full h-full transition-opacity duration-500 ease-out group-hover:opacity-0 ${
                preserveFit ? 'object-contain p-2' : 'object-cover object-top'
              }`}
            />
            <img
              src={activeBack || activeFront}
              alt={`${product.name}, màu ${activeColourObj.name}, mặt sau`}
              loading="lazy"
              className={`absolute inset-0 w-full h-full opacity-0 transition-opacity duration-500 ease-out group-hover:opacity-100 ${
                preserveFit ? 'object-contain p-2' : 'object-cover object-top'
              }`}
            />
          </>
        ) : (
          <div className="absolute inset-0 flex items-center justify-center text-[12px] text-[#5e6066]">
            Chưa có ảnh
          </div>
        )}

      </div>

      <div className="pt-3 flex items-baseline justify-between gap-3">
        <div className="min-w-0 flex-1">
          {editMode && onUpdateProduct ? (
            <EditableText
              editMode={true}
              value={product.name}
              label="Tên sản phẩm"
              onChange={(val) => onUpdateProduct(product.id, { name: val })}
              className={`text-left text-[15px] font-medium leading-snug tracking-[-0.01em] block ${
                darkBackdrop ? 'text-[#f6f5f2]' : 'text-[#141518]'
              }`}
            />
          ) : (
            <button
              type="button"
              onClick={() => onOpenProduct(product.id, selectedColour)}
              className={`text-left text-[15px] font-medium leading-snug tracking-[-0.01em] hover:text-[#6b2230] transition-colors ${
                darkBackdrop ? 'text-[#f6f5f2]' : 'text-[#141518]'
              }`}
            >
              {product.name}
            </button>
          )}
        </div>

        {editMode && onUpdateProduct ? (
          <EditableText
            editMode={true}
            value={String(product.price)}
            label="Giá (VNĐ)"
            onChange={(val) => {
              const num = Number(val.replace(/[^0-9]/g, ''));
              if (!Number.isNaN(num) && num >= 0) {
                onUpdateProduct(product.id, { price: num });
              }
            }}
            className={`shrink-0 text-[14px] font-normal tabular-nums ${
              darkBackdrop ? 'text-[#f6f5f2]' : 'text-[#5e6066]'
            }`}
          />
        ) : (
          <span
            className={`shrink-0 text-[14px] font-normal tabular-nums ${
              darkBackdrop ? 'text-[#f6f5f2]' : 'text-[#5e6066]'
            }`}
          >
            {formatVnd(product.price)}
          </span>
        )}
      </div>

      {/* Swatch row + quick detail link in editMode */}
      <div className="mt-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5" aria-label="Bảng màu hiện có">
          {product.colours.map((cid) => {
            const c = getColourFromList(colours, cid);
            const isSelected = cid === selectedColour;
            return (
              <button
                key={cid}
                type="button"
                onClick={() => setSelectedColour(cid)}
                title={c.name}
                aria-label={`Chọn màu ${c.name} cho ${product.name}`}
                className={`h-3 w-3 rounded-full transition-transform ${
                  isSelected
                    ? darkBackdrop
                      ? 'ring-1 ring-offset-2 ring-[#f6f5f2] ring-offset-[#17181b] scale-105'
                      : 'ring-1 ring-offset-2 ring-[#141518] ring-offset-[#f6f5f2] scale-105'
                    : 'opacity-80 hover:opacity-100 hover:scale-110'
                } ${cid === 'chalk' || cid === 'ecru' ? 'border border-[#141518]/25' : ''}`}
                style={{ backgroundColor: c.hex }}
              />
            );
          })}
        </div>

        {editMode && (
          <button
            type="button"
            onClick={() => onOpenProduct(product.id, selectedColour)}
            className="text-[11px] font-medium text-[#6b2230] hover:underline underline-offset-4 whitespace-nowrap"
          >
            Sửa chi tiết SP →
          </button>
        )}
      </div>
    </article>
  );
};
