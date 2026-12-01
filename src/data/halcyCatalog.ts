export type HalcyColourId = string;

export function formatVnd(amount: number): string {
  const rounded = Math.round(Number(amount) || 0);
  return `${rounded.toLocaleString('vi-VN')}₫`;
}

export interface HalcyColour {
  id: HalcyColourId;
  name: string;
  hex: string;
  secondaryHex: string;
  isCoreNine: boolean;
  note: string;
}

export interface HalcyCategoryItem {
  id: string;
  name: string;
  image: string;
  countLabel: string;
  showOnHome: boolean;
}

export const CATEGORY_LABELS: Record<string, string> = {
  All: 'Tất cả',
  Knitwear: 'Đồ len',
  Shirts: 'Áo sơ mi & Thun',
  Trousers: 'Quần âu',
  Denim: 'Đồ Denim',
  Outerwear: 'Áo khoác',
};

export const DEFAULT_CATEGORIES: HalcyCategoryItem[] = [
  {
    id: 'Knitwear',
    name: 'Đồ len',
    countLabel: '0 sản phẩm',
    image:
      'https://framerusercontent.com/images/Eu70EkL2voAV0DNdSfoq4KR2AMM.jpg?width=1024&height=1536',
    showOnHome: true,
  },
  {
    id: 'Shirts',
    name: 'Áo sơ mi & Thun',
    countLabel: '0 sản phẩm',
    image:
      'https://framerusercontent.com/images/uunGzQiBtddlVZUsswkmq8Umk.jpg?width=1024&height=1536',
    showOnHome: true,
  },
  {
    id: 'Trousers',
    name: 'Quần âu',
    countLabel: '0 sản phẩm',
    image:
      'https://framerusercontent.com/images/soSYtfZ6WNZTjLTxFzdGkTnGDo.jpg?width=1024&height=1536',
    showOnHome: true,
  },
  {
    id: 'Outerwear',
    name: 'Áo khoác',
    countLabel: '0 sản phẩm',
    image:
      'https://framerusercontent.com/images/eKwLcyd2rthw53TnswGrHPND8o.jpg?width=1024&height=1536',
    showOnHome: true,
  },
  {
    id: 'Denim',
    name: 'Đồ Denim',
    countLabel: '0 sản phẩm',
    image:
      'https://framerusercontent.com/images/Hcsz4TB6Jau8on8DJa86DfftP0.jpg?width=1000&height=1500',
    showOnHome: false,
  },
];

export function getCategoryLabel(
  categories: HalcyCategoryItem[] | undefined,
  categoryId: string
): string {
  if (categoryId === 'All') return 'Tất cả';
  const found = categories?.find((c) => c.id === categoryId);
  if (found) return found.name;
  return CATEGORY_LABELS[categoryId] || categoryId;
}

export const GENDER_LABELS: Record<'All' | 'Men', string> = {
  All: 'Tất cả',
  Men: 'Nam',
};

export const HALCY_COLOURS: HalcyColour[] = [
  {
    id: 'oxblood',
    name: 'Đỏ rượu vang',
    hex: '#6b2230',
    secondaryHex: '#4f1722',
    isCoreNine: true,
    note: 'Sắc đỏ vang trầm ấm — điểm nhấn duy nhất nổi bật giữa bảng màu trung tính.',
  },
  {
    id: 'chalk',
    name: 'Trắng phấn',
    hex: '#f1eee7',
    secondaryHex: '#ded9ce',
    isCoreNine: true,
    note: 'Sắc trắng ngà mộc chưa tẩy trắng, êm dịu hơn trắng tinh.',
  },
  {
    id: 'ecru',
    name: 'Kem mộc',
    hex: '#e6dcc8',
    secondaryHex: '#d2c5ad',
    isCoreNine: true,
    note: 'Màu bông thô tự nhiên với ánh hạt sợi nhẹ nhàng.',
  },
  {
    id: 'oat',
    name: 'Yến mạch',
    hex: '#d4c3a6',
    secondaryHex: '#bda988',
    isCoreNine: true,
    note: 'Tông be hạt rang ấm áp được nhuộm đúng công thức qua từng mùa thu.',
  },
  {
    id: 'sage',
    name: 'Xanh xô thơm',
    hex: '#a3ae95',
    secondaryHex: '#879379',
    isCoreNine: true,
    note: 'Sắc lá ô-liu dịu mắt, dễ phối cùng xám đá và xanh cảng biển.',
  },
  {
    id: 'stone',
    name: 'Xám đá',
    hex: '#b8b4ac',
    secondaryHex: '#9c988f',
    isCoreNine: true,
    note: 'Xám đá hoa cương miền bắc Bồ Đào Nha pha sắc ấm nhẹ.',
  },
  {
    id: 'harbour',
    name: 'Xanh cảng biển',
    hex: '#2b3446',
    secondaryHex: '#1d2433',
    isCoreNine: true,
    note: 'Xanh navy Đại Tây Dương — trầm hơn denim và dịu hơn đen mực.',
  },
  {
    id: 'cocoa',
    name: 'Nâu ca cao',
    hex: '#5a3f31',
    secondaryHex: '#422d22',
    isCoreNine: true,
    note: 'Nâu hạt dẻ rang sưởi ấm cho trắng phấn và yến mạch.',
  },
  {
    id: 'ink',
    name: 'Đen mực',
    hex: '#17181b',
    secondaryHex: '#0d0e10',
    isCoreNine: true,
    note: 'Đen than sâu lắng không bóng gắt sợi tổng hợp.',
  },
  {
    id: 'grey-marl',
    name: 'Xám tiêu',
    hex: '#a6a49e',
    secondaryHex: '#8b8982',
    isCoreNine: false,
    note: 'Sợi nỉ da cá pha trộn giữa sợi nhuộm và sợi cotton nguyên bản.',
  },
  {
    id: 'mid-wash',
    name: 'Xanh wash vừa',
    hex: '#5e7899',
    secondaryHex: '#455c7a',
    isCoreNine: false,
    note: 'Denim hữu cơ xử lý bằng công nghệ ozone, không dùng hoá chất độc hại.',
  },
  {
    id: 'dark-wash',
    name: 'Xanh chàm đậm',
    hex: '#2e3a52',
    secondaryHex: '#1f283b',
    isCoreNine: false,
    note: 'Chàm wash nhẹ giữ nếp phai tự nhiên theo dáng người mặc.',
  },
  {
    id: 'natural',
    name: 'Vải mộc',
    hex: '#e8dfcc',
    secondaryHex: '#d5c9b0',
    isCoreNine: false,
    note: 'Vải canvas cotton thô dày 14 oz chưa qua tẩy nhuộm.',
  },
];

export const CORE_NINE_COLOURS = HALCY_COLOURS.filter((c) => c.isCoreNine);

export function getColourById(id: string): HalcyColour {
  return HALCY_COLOURS.find((c) => c.id === id) || HALCY_COLOURS[0];
}

export const HALCY_MEDIA = {
  heroPlate: 'https://framerusercontent.com/images/d5RrairYKerwkw5YdjLyJrnerXk.jpg?width=3311&height=2304',
  heroForegroundCutout: 'https://framerusercontent.com/images/Bl7kwkdgGL1AH2wlpHrlxzHkuKQ.webp?width=3311&height=2304',
  heroWordmarkFull: 'https://framerusercontent.com/images/5bc7A6H3hY7gDVJ7G154X88Ow.svg?width=2760&height=920',
  oxbloodTram: 'https://framerusercontent.com/images/coMvZyXy7FfKmPBEqpvcolDPdE.jpg?width=1024&height=1536',
  oxbloodArmchair: 'https://framerusercontent.com/images/jhx5voUcHWjQzB9asQkjXfAzjR0.jpg?width=1024&height=1536',
  oxbloodCafe: 'https://framerusercontent.com/images/YOIgFZwmpSp9weqGf6Ra5pAKHbw.jpg?width=1024&height=1536',
  craftOatFront: 'https://framerusercontent.com/images/FvUCisuTtDJXtF5fu3eYiTZkWAg.jpg?width=1000&height=1491',
  craftOatCloseup: 'https://framerusercontent.com/images/hyt9NEmZBYc4v6J9XvOa0h6JOg.jpg?width=1000&height=1241',
  craftOxbloodCloseup: 'https://framerusercontent.com/images/7rGkyNONlLyNQOg8u377ODf4Z80.jpg?width=1000&height=1241',
  craftVariants: [
    'https://framerusercontent.com/images/5p2VY6AFlMZt99UT6F2UpGuQ.jpg?width=1000&height=1491',
    'https://framerusercontent.com/images/QrYwtioSkmYpIfihocpCCTuKu0.jpg?width=1000&height=1491',
    'https://framerusercontent.com/images/XkJAp5tvGAbmzvCMu7KrWt0tn4U.jpg?width=1000&height=1491',
    'https://framerusercontent.com/images/xQjXY37QTOa0mYqZvuzE4dmKybo.jpg?width=1000&height=1241',
    'https://framerusercontent.com/images/SbH3WZTmtTkRiKQ33RJQtJ39NaY.jpg?width=1000&height=1241',
    'https://framerusercontent.com/images/Y4g7RQK33dUEzqDNNk2uAgkuCAc.jpg?width=1000&height=1241',
  ],
  millDoorway: 'https://framerusercontent.com/images/d1Ffbrh4DQGi8iS3TKzy0J4gfJE.jpg?width=1536&height=1024',
  millRepair: 'https://framerusercontent.com/images/ysenU5jMHf62kuVnRnJTALKjvPk.jpg?width=1024&height=1536',
  weekRibeira: 'https://framerusercontent.com/images/NoQvjHPjVSMExltXtkvTDXu3Hcc.jpg?width=1536&height=1024',
  studioFooter: 'https://framerusercontent.com/images/kzRw7WSXjYj2OvegdzipBHpKW8.jpg?width=1536&height=1024',
};

export type MillId = string;

export interface HalcyMill {
  id: MillId;
  name: string;
  town: string;
  distanceFromPorto: string;
  since: number;
  teamSize: number;
  generation: string;
  specialty: string;
  summary: string;
  story: string;
}

export const HALCY_MILLS: HalcyMill[] = [
  {
    id: 'malhas-vilar',
    name: 'Malhas Vilar',
    town: 'Barcelos',
    distanceFromPorto: 'Cách bắc 45 km',
    since: 1974,
    teamSize: 38,
    generation: 'Thế hệ thứ hai',
    specialty: 'Đồ len Merino-cotton và lông cừu non',
    summary: 'Đồ len Merino-cotton và lông cừu non. Thế hệ thứ hai từ năm 1974.',
    story:
      'Được thành lập bởi António Vilar với bốn khung dệt tay. Ngày nay con gái ông là Catarina vận hành hệ thống máy dệt định hình 12-gauge và xưởng nối mũi từng đường vai, cổ áo hoàn toàn thủ công.',
  },
  {
    id: 'fiacao-couto',
    name: 'Fiação Couto',
    town: 'Guimarães',
    distanceFromPorto: 'Cách đông bắc 52 km',
    since: 1961,
    teamSize: 52,
    generation: 'Thế hệ thứ ba',
    specialty: 'Vải nỉ da cá và thun cotton hữu cơ',
    summary: 'Vải nỉ da cá và thun cotton hữu cơ. Thế hệ thứ ba từ năm 1961.',
    story:
      'Xưởng dệt kim tròn vận hành máy dệt tốc độ chậm giúp giảm tối đa độ căng trên vải nỉ 380 gsm và thun 190 gsm, để cổ áo không bao giờ bị vặn xoắn sau khi giặt.',
  },
  {
    id: 'tecelagem-brito',
    name: 'Tecelagem Brito',
    town: 'Vila Nova de Famalicão',
    distanceFromPorto: 'Cách bắc 36 km',
    since: 1983,
    teamSize: 24,
    generation: 'Thế hệ thứ hai',
    specialty: 'Áo sơ mi Poplin, Oxford và cotton chải bông',
    summary: 'Áo sơ mi Poplin, Oxford và cotton chải bông. Thế hệ thứ hai từ năm 1983.',
    story:
      'Xưởng dệt may gia đình 24 người thợ sử dụng sợi cotton dài xoắn đôi, nút xà cừ tự nhiên và đường may cuốn sườn đơn kiểu Pháp tinh xảo.',
  },
  {
    id: 'confeccoes-lima',
    name: 'Confecções Lima',
    town: 'Guimarães',
    distanceFromPorto: 'Cách đông bắc 44 km',
    since: 1990,
    teamSize: 31,
    generation: 'Nhà sáng lập điều hành',
    specialty: 'Quần âu, vải twill và nhung tăm',
    summary: 'Quần âu, vải twill và nhung tăm. Hoạt động từ năm 1990.',
    story:
      'Quần may đo mặc hằng ngày bởi 31 thợ cắt rập và thợ may lành nghề. Mọi cạp quần đều được lót dựng tỉ mỉ như quần tây may đo để giữ phom rũ chuẩn mực.',
  },
  {
    id: 'denim-ave',
    name: 'Denim Ave',
    town: 'Vila Nova de Famalicão',
    distanceFromPorto: 'Cách bắc 40 km',
    since: 1979,
    teamSize: 45,
    generation: 'Thế hệ thứ hai',
    specialty: 'Denim hữu cơ và denim dệt biên',
    summary: 'Denim hữu cơ và denim dệt biên. Thế hệ thứ hai từ năm 1979.',
    story:
      'Vải denim cotton hữu cơ 13.5 oz nhuộm dây thừng và giặt trong lồng ozone khép kín tái chế 94% lượng nước, hoàn toàn không tẩy mài hoá chất mạnh.',
  },
  {
    id: 'atelier-douro',
    name: 'Atelier Douro',
    town: 'Porto',
    distanceFromPorto: 'Cách studio 12 phút',
    since: 2002,
    teamSize: 16,
    generation: 'Nhà sáng lập điều hành',
    specialty: 'Áo khoác dạ, măng tô và đồ vải canvas',
    summary: 'Áo khoác dạ, măng tô và đồ vải canvas. Thành lập năm 2002.',
    story:
      'Mười sáu thợ may áo khoác tại phía đông Porto chuyên gia công len Manteco tái chế dày dặn, vải gabardine trượt nước và canvas mộc 14 oz.',
  },
];

export type GarmentCategory = string;

export interface ColourVariantImages {
  frontImage: string;
  backImage?: string;
  galleryImages?: string[];
}

export interface HalcyProduct {
  id: string;
  slug: string;
  name: string;
  gender: 'Men';
  category: GarmentCategory;
  subCategory: string;
  price: number;
  isNew?: boolean;
  isBestseller?: boolean;
  shortDescription: string;
  fabricBadge: string;
  weightOrGauge: string;
  composition: string;
  care: string;
  millId: MillId;
  modelNote: string;
  frontImage: string;
  backImage: string;
  detailImage?: string;
  galleryImages?: string[];
  colourImages?: Record<HalcyColourId, ColourVariantImages>;
  preserveUploadedImage?: boolean;
  colours: HalcyColourId[];
  defaultColour: HalcyColourId;
  sizes: string[];
  details: string[];
}

export function getProductImagesForColour(
  product: HalcyProduct,
  colourId?: HalcyColourId
): {
  frontImage: string;
  backImage: string;
  extraImages: string[];
  hasOwnVariantImages: boolean;
} {
  const cid = colourId || product.defaultColour;
  const variant = product.colourImages?.[cid];
  const hasOwnFront = Boolean(variant?.frontImage?.trim());
  const hasOwnBack = Boolean(variant?.backImage?.trim());
  const hasOwnGallery = Boolean(variant?.galleryImages && variant.galleryImages.length > 0);

  const frontImage = (variant?.frontImage || '').trim() || product.frontImage;
  const backImage =
    (variant?.backImage || '').trim() ||
    (hasOwnFront ? frontImage : product.backImage || frontImage);

  const seen = new Set<string>();
  if (frontImage) seen.add(frontImage);
  if (backImage) seen.add(backImage);

  const rawExtras = hasOwnGallery
    ? variant?.galleryImages || []
    : hasOwnFront && cid !== product.defaultColour
      ? []
      : [product.detailImage, ...(product.galleryImages || [])];

  const extraImages: string[] = [];
  for (const url of rawExtras) {
    const trimmed = url?.trim();
    if (trimmed && !seen.has(trimmed)) {
      seen.add(trimmed);
      extraImages.push(trimmed);
    }
  }

  return {
    frontImage,
    backImage,
    extraImages,
    hasOwnVariantImages: hasOwnFront || hasOwnBack || hasOwnGallery,
  };
}

export function getProductExtraImages(product: HalcyProduct): string[] {
  return getProductImagesForColour(product, product.defaultColour).extraImages;
}

export const HALCY_PRODUCTS: HalcyProduct[] = [];

export interface LookHotspotItem {
  productId: string;
  label: string;
  colourId: HalcyColourId;
  colourName: string;
  price: number;
  cutoutImage: string;
}

export const HERO_LOOK_ITEMS: LookHotspotItem[] = [];

export const WEEK_LOOK_ITEMS: (LookHotspotItem & { day: string; cardImage: string })[] = [];

export interface HalcyTestimonial {
  quote: string;
  author: string;
  city: string;
  garment: string;
  colourId: HalcyColourId;
  productId: string;
  portraitImage: string;
  thumbImage: string;
}

export const HALCY_TESTIMONIALS: HalcyTestimonial[] = [];

export const CATEGORY_SUMMARY: {
  category: GarmentCategory;
  countLabel: string;
  image: string;
}[] = [
  {
    category: 'Knitwear',
    countLabel: '0 sản phẩm',
    image: 'https://framerusercontent.com/images/Eu70EkL2voAV0DNdSfoq4KR2AMM.jpg?width=1024&height=1536',
  },
  {
    category: 'Shirts',
    countLabel: '0 sản phẩm',
    image: 'https://framerusercontent.com/images/uunGzQiBtddlVZUsswkmq8Umk.jpg?width=1024&height=1536',
  },
  {
    category: 'Trousers',
    countLabel: '0 sản phẩm',
    image: 'https://framerusercontent.com/images/soSYtfZ6WNZTjLTxFzdGkTnGDo.jpg?width=1024&height=1536',
  },
  {
    category: 'Outerwear',
    countLabel: '0 sản phẩm',
    image: 'https://framerusercontent.com/images/eKwLcyd2rthw53TnswGrHPND8o.jpg?width=1024&height=1536',
  },
];
