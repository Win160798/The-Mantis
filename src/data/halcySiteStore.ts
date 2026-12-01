import { useEffect, useState } from 'react';
import {
  DEFAULT_CATEGORIES,
  GarmentCategory,
  HALCY_COLOURS,
  HALCY_MEDIA,
  HALCY_MILLS,
  HALCY_PRODUCTS,
  HALCY_TESTIMONIALS,
  HERO_LOOK_ITEMS,
  HalcyCategoryItem,
  HalcyColour,
  HalcyColourId,
  HalcyMill,
  HalcyProduct,
  HalcyTestimonial,
  LookHotspotItem,
  WEEK_LOOK_ITEMS,
} from './halcyCatalog';
import { getAdminAuthHeaders, isAdminAuthenticated } from '../utils/adminAuth';

export interface CategoryCardItem {
  category: GarmentCategory;
  countLabel: string;
  image: string;
}

export interface DeliveryRow {
  region: string;
  time: string;
  cost: string;
}

export interface FaqEntry {
  q: string;
  a: string;
}

export interface HelpSectionItem {
  id: string;
  title: string;
  content: string;
}

export interface HalcySiteContent {
  brand: {
    announcementText: string;
    navMen: string;
    navNewIn: string;
    navColours: string;
    navOurMills: string;
    navAbout: string;
    studioAddress: string;
    studioHours: string;
    email: string;
    phone: string;
    newsletterHeading: string;
    newsletterSubheading: string;
    studioFooterImage: string;
    copyrightText: string;
    footerLogoImage?: string;
    footerTagline?: string;
    favicon?: string;
    socialLinks?: {
      tiktok: string;
      facebook: string;
      zalo: string;
      instagram: string;
      messenger?: string;
    };
    messengerUsername?: string;
  };
  hero: {
    headline: string;
    subheadline: string;
    primaryCta: string;
    lookHeading: string;
    lookPriceLabel: string;
    heroPlateImage: string;
    heroForegroundCutoutImage: string;
    heroWordmarkImage: string;
    showWordmarkBehindPeople: boolean;
    heroLookItems: LookHotspotItem[];
    statementPrefix: string;
    statementAccent: string;
  };
  sections: {
    newInTitle: string;
    newInSubtitle: string;
    categoryTitle: string;
    categorySubtitle: string;
    categoryCta: string;
    shopByColourTitle?: string;
    shopByColourSubtitle?: string;
    categories: CategoryCardItem[];
    oxbloodTitle: string;
    oxbloodBody: string;
    oxbloodButtonLabel: string;
    oxbloodCountNote: string;
    oxbloodFeaturedProductId: string;
    oxbloodTramImage: string;
    oxbloodArmchairImage: string;
    oxbloodCafeImage: string;
    craftTitle: string;
    craftSubtitle: string;
    craftProductId: string;
    craftNote: string;
    craftSpecs: { value: string; label: string }[];
    craftPillars: { title: string; copy: string }[];
    craftGallery: { src: string; label: string }[];
    mostWornTitle: string;
    mostWornSubtitle: string;
    mostWornCta: string;
    testimonialsTitle: string;
    millsTitle: string;
    millsSubtitle: string;
    millsCta: string;
    millDoorwayImage: string;
    millDoorwayCaption: string;
    millRepairImage: string;
    millRepairLabel: string;
    weekTitle: string;
    weekSubtitle: string;
    weekCtaLabel: string;
    weekHeroImage: string;
    weekItems: (LookHotspotItem & { day: string; cardImage: string })[];
  };
  pages: {
    ourMillsHeadline: string;
    ourMillsIntro1: string;
    ourMillsIntro2: string;
    sweaterSteps: { step: string; title: string; copy: string }[];
    repairTitle: string;
    repairBody: string;
    aboutHeadline: string;
    aboutSubtitle: string;
    aboutPara1: string;
    aboutPara2: string;
    aboutNineTitle: string;
    aboutNineSubtitle: string;
    aboutPromisesTitle: string;
    aboutPromises: { title: string; body: string }[];
    aboutStudioTitle: string;
    aboutStudioBody: string;
    aboutSections: HelpSectionItem[];
    helpHeadline: string;
    helpSubtitle: string;
    deliveryIntro: string;
    deliveryRows: DeliveryRow[];
    returnsIntro: string;
    returnsSteps: { n: string; title: string; body: string }[];
    careBody: string;
    faqs: FaqEntry[];
    helpSections: HelpSectionItem[];
    privacySections: { heading: string; body: string }[];
    termsSections: { heading: string; body: string }[];
  };
  categories: HalcyCategoryItem[];
  colours: HalcyColour[];
  mills: HalcyMill[];
  testimonials: HalcyTestimonial[];
  products: (HalcyProduct & { preserveUploadedImage?: boolean })[];
}

export const DEFAULT_SITE_CONTENT: HalcySiteContent = {
  brand: {
    announcementText: 'Miễn phí vận chuyển cho đơn từ 1.500.000₫ · Đổi trả trong 30 ngày',
    navMen: 'Sản phẩm',
    navNewIn: 'Hàng mới',
    navColours: 'Bảng màu',
    navOurMills: 'Xưởng dệt',
    navAbout: 'Giới thiệu',
    studioAddress: '23 Đinh Châu, Cẩm Lệ, Đà Nẵng',
    studioHours: '24/7 Thứ 2 đến Chủ Nhật',
    email: 'nunwshop@gmail.com',
    phone: '0777.52.53.54',
    newsletterHeading: 'Thư gửi từ các xưởng dệt',
    newsletterSubheading:
      'Cập nhật bảng màu mới sớm nhất và những chuyến ghé thăm sáu xưởng gia đình. Tối đa hai lần mỗi tháng.',
    studioFooterImage: HALCY_MEDIA.studioFooter,
    copyrightText: '© 2026 The Mantis Clothing, Lda. Sản xuất tại Bồ Đào Nha.',
    footerLogoImage: '',
    footerTagline: 'Trang phục tối giản, sắc màu dịu nhẹ dễ phối hợp hằng ngày.',
    favicon: '',
    messengerUsername: 'nunwshop',
    socialLinks: {
      tiktok: 'https://www.tiktok.com',
      facebook: 'https://www.facebook.com',
      zalo: 'https://zalo.me',
      instagram: 'https://www.instagram.com',
      messenger: 'https://m.me/nunwshop',
    },
  },
  hero: {
    headline: 'Trang phục bền vững,\nsắc màu dịu nhẹ',
    subheadline:
      'Thiết kế mặc hằng ngày được cắt may cùng sáu xưởng dệt gia đình tại miền bắc Bồ Đào Nha.',
    primaryCta: 'Xem bộ sưu tập Thu',
    lookHeading: 'Mua cả set',
    lookPriceLabel: '5 món · 5.500.000₫',
    heroPlateImage: HALCY_MEDIA.heroPlate,
    heroForegroundCutoutImage: HALCY_MEDIA.heroForegroundCutout,
    heroWordmarkImage: HALCY_MEDIA.heroWordmarkFull,
    showWordmarkBehindPeople: true,
    heroLookItems: HERO_LOOK_ITEMS,
    statementPrefix:
      'Các gam màu được nhuộm đúng một công thức qua từng năm, dệt tại sáu xưởng gia đình gần Porto,',
    statementAccent: 'để món nào cũng dễ dàng phối hợp cùng nhau.',
  },
  sections: {
    newInTitle: 'Mới mùa thu này',
    newInSubtitle: 'Ra mắt nhỏ giọt từng đợt, ngay khi các xưởng vừa hoàn thiện.',
    categoryTitle: 'Mua sắm theo danh mục',
    categorySubtitle:
      'Đồ len từ Barcelos, áo sơ mi từ Famalicão và áo khoác may hoàn thiện tại Porto.',
    categoryCta: 'Xem tất cả sản phẩm',
    shopByColourTitle: 'Mua sắm theo màu sắc',
    shopByColourSubtitle:
      'Các gam màu được pha nhuộm đồng nhất — chọn một sắc độ để khám phá các thiết kế dễ dàng phối hợp cùng nhau.',
    categories: [
      {
        category: 'Knitwear',
        countLabel: '0 sản phẩm',
        image:
          'https://framerusercontent.com/images/Eu70EkL2voAV0DNdSfoq4KR2AMM.jpg?width=1024&height=1536',
      },
      {
        category: 'Shirts',
        countLabel: '0 sản phẩm',
        image:
          'https://framerusercontent.com/images/uunGzQiBtddlVZUsswkmq8Umk.jpg?width=1024&height=1536',
      },
      {
        category: 'Trousers',
        countLabel: '0 sản phẩm',
        image:
          'https://framerusercontent.com/images/soSYtfZ6WNZTjLTxFzdGkTnGDo.jpg?width=1024&height=1536',
      },
      {
        category: 'Outerwear',
        countLabel: '0 sản phẩm',
        image:
          'https://framerusercontent.com/images/eKwLcyd2rthw53TnswGrHPND8o.jpg?width=1024&height=1536',
      },
    ],
    oxbloodTitle: 'Sắc màu dịu nhẹ,\nmột điểm nhấn Đỏ rượu vang',
    oxbloodBody:
      'Các gam màu nhuộm theo đúng một công thức qua nhiều năm, để bất kỳ món nào bạn chọn đều hài hoà với phần còn lại.',
    oxbloodButtonLabel: 'Xem tông Đỏ rượu vang',
    oxbloodCountNote: 'Đỏ rượu vang · 5 sản phẩm',
    oxbloodFeaturedProductId: 'merino-cotton-crew-men',
    oxbloodTramImage: HALCY_MEDIA.oxbloodTram,
    oxbloodArmchairImage: HALCY_MEDIA.oxbloodArmchair,
    oxbloodCafeImage: HALCY_MEDIA.oxbloodCafe,
    craftTitle: 'Dệt định hình,\nnối mũi thủ công',
    craftSubtitle:
      'Thiết kế được ưa chuộng nhất của chúng tôi, sản xuất tại Malhas Vilar (Barcelos) và nhuộm đúng một công thức quanh năm.',
    craftProductId: 'merino-cotton-crew-men',
    craftNote: 'Vá sửa miễn phí trọn đời cho mọi sản phẩm len.',
    craftSpecs: [
      { value: '60/40', label: 'Len Merino, cotton' },
      { value: '12 gg', label: 'Mũi dệt mịn' },
      { value: '340 g', label: 'Trọng lượng Size M' },
    ],
    craftPillars: [
      {
        title: 'Dệt định hình nguyên mảng',
        copy: 'Từng thân áo rời khỏi máy dệt đã mang sẵn phom dáng hoàn chỉnh, không cắt vải thừa gây xổ sợi.',
      },
      {
        title: 'Nối từng mũi thủ công',
        copy: 'Vai áo và sườn áo được ghép trên máy nối mũi riêng biệt. Đường nối nằm phẳng mịn và không bao giờ gây cộm ngứa.',
      },
      {
        title: 'Một công thức, mọi mùa',
        copy: 'Áo mua mùa thu này vẫn đồng điệu hoàn hảo với chiếc áo bạn đã mua từ ba mùa đông trước.',
      },
    ],
    craftGallery: [
      { src: HALCY_MEDIA.craftOatFront, label: 'Yến mạch · Mặt trước' },
      { src: HALCY_MEDIA.craftOatCloseup, label: 'Yến mạch · Dệt 12 gg' },
      { src: HALCY_MEDIA.craftOxbloodCloseup, label: 'Đỏ rượu vang · Đường nối' },
      { src: HALCY_MEDIA.craftVariants[0], label: 'Xanh xô thơm · Mặt trước' },
    ],
    mostWornTitle: 'Được mặc nhiều nhất',
    mostWornSubtitle:
      'Những thiết kế khách hàng luôn quay lại mua thêm trong các gam màu yêu thích nhất.',
    mostWornCta: 'Tất cả sản phẩm bán chạy',
    testimonialsTitle: 'Mặc bền qua nhiều năm, không chỉ một mùa',
    millsTitle: 'Sáu xưởng gia đình,\ncách Porto một giờ xe',
    millsSubtitle:
      'Vẫn là sáu xưởng ấy qua mọi mùa, hầu hết được tiếp nối bởi thế hệ thứ hai hoặc thứ ba.',
    millsCta: 'Gặp gỡ các xưởng dệt',
    millDoorwayImage: HALCY_MEDIA.millDoorway,
    millDoorwayCaption: 'Malhas Vilar, Barcelos',
    millRepairImage: HALCY_MEDIA.millRepair,
    millRepairLabel: 'Vá sửa trọn đời →',
    weekTitle: 'Một tuần mặc đẹp nhẹ nhàng',
    weekSubtitle: 'Sáu món đồ kết hợp trọn vẹn suốt cả tuần theo đúng kích cỡ của bạn.',
    weekCtaLabel: 'Mua trọn bộ tuần · 5.750.000₫',
    weekHeroImage: HALCY_MEDIA.weekRibeira,
    weekItems: WEEK_LOOK_ITEMS,
  },
  pages: {
    ourMillsHeadline: 'Sáu xưởng gia đình,\ncách Porto một giờ xe',
    ourMillsIntro1:
      'Mỗi trang phục của The Mantis đều được làm tại một trong sáu xưởng gia đình ở miền bắc Bồ Đào Nha. Chúng tôi gắn bó với họ từ mùa đầu tiên và trực tiếp đến thăm từng xưởng mỗi tháng.',
    ourMillsIntro2:
      'Sản xuất từng lô nhỏ, trả công xứng đáng và không vận chuyển đường hàng không. Tên xưởng sản xuất được in rõ trên nhãn áo.',
    sweaterSteps: [
      {
        step: '01',
        title: 'Kéo sợi',
        copy: 'Len merino từ các trang trại đạt chuẩn Responsible Wool Standard, pha cùng cotton hữu cơ và kéo sợi gần Covilhã.',
      },
      {
        step: '02',
        title: 'Dệt định hình',
        copy: 'Từng mảnh thân áo được dệt định hình trực tiếp trên máy phẳng tại Barcelos để không có mép cắt gây tưa sợi và gần như không có vải thừa.',
      },
      {
        step: '03',
        title: 'Nối mũi thủ công',
        copy: 'Phần vai và hai bên sườn được ghép từng mũi một trên máy nối chuyên dụng theo cách truyền thống giúp đường may phẳng êm.',
      },
      {
        step: '04',
        title: 'Hoàn thiện',
        copy: 'Giặt xả, là hơi và kiểm tra bằng tay từng chiếc, sau đó gấp gọn trong túi giấy tại Porto để gửi đến bạn.',
      },
    ],
    repairTitle: 'Mặc sờn rách? Hãy gửi về xưởng.',
    repairBody:
      'Lỗ thủng, mòn khuỷu tay hay sờn cổ tay trên bất kỳ sản phẩm len The Mantis nào đều được sửa chữa miễn phí ngay tại chính xưởng đã dệt ra nó, trọn đời sản phẩm. Bạn chỉ trả cước gửi một chiều, phần sửa và gửi lại do chúng tôi chi trả.',
    aboutHeadline: 'Giới thiệu',
    aboutSubtitle: '',
    aboutPara1: '',
    aboutPara2: '',
    aboutNineTitle: '',
    aboutNineSubtitle: '',
    aboutPromisesTitle: '',
    aboutPromises: [],
    aboutStudioTitle: '',
    aboutStudioBody: '',
    aboutSections: [],
    helpHeadline: 'Hỗ trợ',
    helpSubtitle: '',
    deliveryIntro: '',
    deliveryRows: [],
    returnsIntro: '',
    returnsSteps: [],
    careBody: '',
    faqs: [],
    helpSections: [],
    privacySections: [
      {
        heading: 'Chúng tôi là ai',
        body: 'The Mantis vận hành cửa hàng tại 23 Đinh Châu, Cẩm Lệ, Đà Nẵng.',
      },
      {
        heading: 'Dữ liệu thu thập',
        body: 'Thông tin bạn cung cấp khi đặt hàng hoặc liên hệ (tên, email, địa chỉ giao hàng, số điện thoại) cùng lịch sử đơn hàng và yêu cầu sửa chữa.',
      },
      {
        heading: 'Mục đích sử dụng',
        body: 'Để xử lý giao nhận đơn hàng, thực hiện đổi trả/vá sửa, phản hồi tin nhắn và gửi bản tin bạn đăng ký. Chúng tôi không bao giờ bán dữ liệu của bạn.',
      },
      {
        heading: 'Liên hệ',
        body: 'Vui lòng gửi thư về nunwshop@gmail.com hoặc gọi 0777.52.53.54 nếu bạn có bất kỳ câu hỏi nào về chính sách bảo mật.',
      },
    ],
    termsSections: [
      {
        heading: 'Giá bán và thanh toán',
        body: 'Giá được hiển thị bằng Việt Nam Đồng (₫) và đã bao gồm thuế. Thanh toán được xác nhận ngay khi bạn đặt hàng.',
      },
      {
        heading: 'Vận chuyển',
        body: 'Đơn đặt trước 14:00 sẽ được đóng gói gửi đi trong cùng ngày làm việc. Miễn phí giao hàng cho đơn từ 1.500.000₫.',
      },
      {
        heading: 'Đổi trả và hoàn tiền',
        body: 'Bạn có thể gửi trả sản phẩm chưa qua sử dụng còn nguyên trạng trong vòng 30 ngày kể từ khi nhận hàng để hoàn tiền 100% hoặc đổi size.',
      },
      {
        heading: 'Chính sách vá sửa trọn đời',
        body: 'Chúng tôi miễn phí sửa chữa lỗ thủng, mòn khuỷu tay hay sờn cổ tay trên đồ len The Mantis suốt thời gian bạn sử dụng sản phẩm.',
      },
    ],
  },
  categories: DEFAULT_CATEGORIES,
  colours: HALCY_COLOURS,
  mills: HALCY_MILLS,
  testimonials: HALCY_TESTIMONIALS,
  products: HALCY_PRODUCTS,
};

const STORAGE_KEY = 'halcy_cms_content_v4';
const BASELINE_KEY = 'halcy_cms_default_baseline_v1';
const BASELINE_META_KEY = 'halcy_cms_default_baseline_meta_v1';
const EVENT_NAME = 'halcy-cms-updated';

export interface BaselineMeta {
  savedAt: string;
  productCount: number;
  categoryCount: number;
}

function cloneDefault(): HalcySiteContent {
  return JSON.parse(JSON.stringify(DEFAULT_SITE_CONTENT));
}

function normalizeLoadedContent(parsed: Partial<HalcySiteContent>): {
  loaded: HalcySiteContent;
  needsPersist: boolean;
} {
  const base = cloneDefault();

  const normalizedNavMen =
    !parsed.brand?.navMen ||
    parsed.brand.navMen === 'Thời trang Nam' ||
    parsed.brand.navMen === 'Thời trang nam' ||
    parsed.brand.navMen.toLowerCase().includes('thời trang')
      ? 'Sản phẩm'
      : parsed.brand.navMen;

  const normalizedFooterTagline =
    parsed.brand?.footerTagline === 'Trang phục nam tối giản, sắc màu dịu nhẹ dễ phối hợp hằng ngày.'
      ? 'Trang phục tối giản, sắc màu dịu nhẹ dễ phối hợp hằng ngày.'
      : parsed.brand?.footerTagline || base.brand.footerTagline;

  const loaded: HalcySiteContent = {
    ...base,
    ...parsed,
    brand: {
      ...base.brand,
      ...(parsed.brand || {}),
      navMen: normalizedNavMen,
      footerTagline: normalizedFooterTagline,
      messengerUsername:
        parsed.brand?.messengerUsername || base.brand.messengerUsername || 'nunwshop',
      studioAddress:
        !parsed.brand?.studioAddress ||
        parsed.brand.studioAddress === 'Rua do Almada 214, 4050-032 Porto, Bồ Đào Nha'
          ? base.brand.studioAddress
          : parsed.brand.studioAddress,
      studioHours:
        !parsed.brand?.studioHours ||
        parsed.brand.studioHours === 'Thứ Ba đến Thứ Bảy, 11:00 – 19:00' ||
        parsed.brand.studioHours === 'Thứ Hai – Chủ Nhật, 09:00 – 21:00'
          ? base.brand.studioHours
          : parsed.brand.studioHours,
      phone:
        !parsed.brand?.phone || parsed.brand.phone === '+351 220 555 014'
          ? base.brand.phone
          : parsed.brand.phone,
      email:
        !parsed.brand?.email || parsed.brand.email === 'hello@halcy.com'
          ? base.brand.email
          : parsed.brand.email,
    },
    hero: {
      ...base.hero,
      ...(parsed.hero || {}),
      statementPrefix:
        !parsed.hero?.statementPrefix ||
        parsed.hero.statementPrefix.startsWith('Chín gam màu')
          ? base.hero.statementPrefix
          : parsed.hero.statementPrefix,
    },
    sections: {
      ...base.sections,
      ...(parsed.sections || {}),
      shopByColourSubtitle:
        !parsed.sections?.shopByColourSubtitle ||
        parsed.sections.shopByColourSubtitle.startsWith('Chín gam màu')
          ? base.sections.shopByColourSubtitle
          : parsed.sections.shopByColourSubtitle,
    },
    pages: {
      ...base.pages,
      ...(parsed.pages || {}),
      aboutHeadline:
        !parsed.pages?.aboutHeadline ||
        parsed.pages.aboutHeadline.includes('Ít hơn, nhưng tốt hơn')
          ? base.pages.aboutHeadline
          : parsed.pages.aboutHeadline,
      aboutSubtitle:
        typeof parsed.pages?.aboutSubtitle === 'string'
          ? parsed.pages.aboutSubtitle
          : base.pages.aboutSubtitle,
      aboutSections: Array.isArray(parsed.pages?.aboutSections)
        ? parsed.pages.aboutSections
        : [],
      helpHeadline:
        !parsed.pages?.helpHeadline ||
        parsed.pages.helpHeadline === 'Chúng tôi có thể giúp gì cho bạn?'
          ? base.pages.helpHeadline
          : parsed.pages.helpHeadline,
      helpSubtitle:
        !parsed.pages?.helpSubtitle ||
        parsed.pages.helpSubtitle.includes('studio Porto')
          ? base.pages.helpSubtitle
          : parsed.pages.helpSubtitle,
      helpSections: Array.isArray(parsed.pages?.helpSections)
        ? parsed.pages.helpSections
        : [],
    },
    categories:
      Array.isArray(parsed.categories) && parsed.categories.length > 0
        ? parsed.categories.filter((c) => c.id !== 'Accessories')
        : base.categories,
    colours: Array.isArray(parsed.colours) && parsed.colours.length > 0 ? parsed.colours : base.colours,
    mills: Array.isArray(parsed.mills) && parsed.mills.length > 0 ? parsed.mills : base.mills,
    testimonials:
      Array.isArray(parsed.testimonials) && parsed.testimonials.length > 0
        ? parsed.testimonials
        : base.testimonials,
    products: Array.isArray(parsed.products)
      ? parsed.products.filter(
          (p) =>
            (p.gender as string) !== 'Women' &&
            (p.gender as string) !== 'Accessories' &&
            p.category !== 'Accessories'
        )
      : base.products,
  };

  const needsPersist =
    Boolean(parsed.brand?.navMen && parsed.brand.navMen !== normalizedNavMen) ||
    Boolean(parsed.brand?.footerTagline && parsed.brand.footerTagline !== normalizedFooterTagline);

  return { loaded, needsPersist };
}

export function loadSiteContent(): HalcySiteContent {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const baselineRaw = localStorage.getItem(BASELINE_KEY);
      if (baselineRaw) {
        const parsedBaseline = JSON.parse(baselineRaw) as Partial<HalcySiteContent>;
        return normalizeLoadedContent(parsedBaseline).loaded;
      }
      return cloneDefault();
    }
    const parsed = JSON.parse(raw) as Partial<HalcySiteContent>;
    const { loaded, needsPersist } = normalizeLoadedContent(parsed);
    if (needsPersist) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(loaded));
      } catch {
        // ignore
      }
    }
    return loaded;
  } catch {
    return cloneDefault();
  }
}

export function saveSiteContent(content: HalcySiteContent): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(content));
    window.dispatchEvent(new CustomEvent(EVENT_NAME));
  } catch (err) {
    console.error('Failed to save Halcy content:', err);
  }
}

let inMemoryBaseline: HalcySiteContent | null = null;
const IDB_NAME = 'halcy_cms_baseline_db';
const IDB_STORE = 'snapshots';

function idbSaveBaseline(snapshot: HalcySiteContent, meta: BaselineMeta): void {
  if (typeof indexedDB === 'undefined') return;
  try {
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = () => {
      const db = req.result;
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(snapshot, 'baseline');
      tx.objectStore(IDB_STORE).put(meta, 'meta');
    };
  } catch {
    // ignore
  }
}

function idbLoadBaseline(cb: (snapshot: HalcySiteContent | null) => void): void {
  if (typeof indexedDB === 'undefined') return;
  try {
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = () => {
      const db = req.result;
      const tx = db.transaction(IDB_STORE, 'readonly');
      const getReq = tx.objectStore(IDB_STORE).get('baseline');
      getReq.onsuccess = () => {
        cb((getReq.result as HalcySiteContent | undefined) || null);
      };
    };
  } catch {
    // ignore
  }
}

function idbClearBaseline(): void {
  if (typeof indexedDB === 'undefined') return;
  try {
    const req = indexedDB.open(IDB_NAME, 1);
    req.onsuccess = () => {
      const db = req.result;
      if (db.objectStoreNames.contains(IDB_STORE)) {
        const tx = db.transaction(IDB_STORE, 'readwrite');
        tx.objectStore(IDB_STORE).delete('baseline');
        tx.objectStore(IDB_STORE).delete('meta');
      }
    };
  } catch {
    // ignore
  }
}

export function getBaselineMeta(): BaselineMeta | null {
  try {
    const raw = localStorage.getItem(BASELINE_META_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as BaselineMeta;
  } catch {
    return null;
  }
}

export function saveAsDefaultBaseline(content: HalcySiteContent): BaselineMeta | null {
  const snapshot = JSON.parse(JSON.stringify(content)) as HalcySiteContent;
  const meta: BaselineMeta = {
    savedAt: new Date().toLocaleString('vi-VN'),
    productCount: snapshot.products.length,
    categoryCount: snapshot.categories.length,
  };
  inMemoryBaseline = snapshot;
  idbSaveBaseline(snapshot, meta);
  try {
    localStorage.setItem(BASELINE_META_KEY, JSON.stringify(meta));
    localStorage.setItem(BASELINE_KEY, JSON.stringify(snapshot));
    window.dispatchEvent(new CustomEvent(EVENT_NAME));
    return meta;
  } catch (err) {
    console.warn('localStorage quota tight for baseline copy, stored in IndexedDB fallback:', err);
    window.dispatchEvent(new CustomEvent(EVENT_NAME));
    return meta;
  }
}

export function resetSiteContent(): HalcySiteContent {
  try {
    const baselineRaw = localStorage.getItem(BASELINE_KEY);
    if (baselineRaw) {
      const parsedBaseline = JSON.parse(baselineRaw) as Partial<HalcySiteContent>;
      const restored = normalizeLoadedContent(parsedBaseline).loaded;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(restored));
      window.dispatchEvent(new CustomEvent(EVENT_NAME));
      return restored;
    }
  } catch {
    // fallback below
  }

  if (inMemoryBaseline) {
    const restored = normalizeLoadedContent(
      JSON.parse(JSON.stringify(inMemoryBaseline)) as Partial<HalcySiteContent>
    ).loaded;
    saveSiteContent(restored);
    return restored;
  }

  const fresh = cloneDefault();
  try {
    localStorage.removeItem(STORAGE_KEY);
    window.dispatchEvent(new CustomEvent(EVENT_NAME));
  } catch {
    // ignore
  }
  return fresh;
}

export function factoryResetSiteContent(): HalcySiteContent {
  inMemoryBaseline = null;
  idbClearBaseline();
  const fresh = cloneDefault();
  try {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(BASELINE_KEY);
    localStorage.removeItem(BASELINE_META_KEY);
    window.dispatchEvent(new CustomEvent(EVENT_NAME));
  } catch {
    // ignore
  }
  return fresh;
}

export function getColourFromList(colours: HalcyColour[], id: HalcyColourId | string): HalcyColour {
  return colours.find((c) => c.id === id) || colours[0] || HALCY_COLOURS[0];
}

export type D1SyncState =
  | 'checking'
  | 'synced'
  | 'saving'
  | 'unbound'
  | 'schema-missing'
  | 'error';

export async function pushSiteContentToD1(
  content: HalcySiteContent
): Promise<{ ok: boolean; state: D1SyncState; message: string }> {
  try {
    const res = await fetch('/api/site-content', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        ...getAdminAuthHeaders(),
      },
      body: JSON.stringify({ content }),
    });
    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      d1Bound?: boolean;
      error?: string;
      productCount?: number;
    };

    if (res.status === 503 || data.d1Bound === false) {
      return {
        ok: false,
        state: 'unbound',
        message: 'Chưa gắn Database D1 (binding "DB") trên Cloudflare Pages.',
      };
    }
    if (!res.ok || !data.ok) {
      return {
        ok: false,
        state: 'error',
        message: data.error || 'Không thể đồng bộ lên Cloudflare D1.',
      };
    }
    return {
      ok: true,
      state: 'synced',
      message: `Đã lưu ${data.productCount ?? content.products.length} sản phẩm lên Cloudflare D1.`,
    };
  } catch {
    return {
      ok: false,
      state: 'unbound',
      message: 'Đang chạy ở chế độ lưu cục bộ (trình duyệt).',
    };
  }
}

async function loadStaticDefaultJson(): Promise<HalcySiteContent | null> {
  try {
    const res = await fetch('/default-site.json');
    const ct = res.headers.get('content-type') || '';
    if (!res.ok || !ct.includes('application/json')) return null;
    const parsed = (await res.json()) as Partial<HalcySiteContent>;
    if (!parsed || !Array.isArray(parsed.products) || !parsed.hero) return null;
    return normalizeLoadedContent(parsed).loaded;
  } catch {
    return null;
  }
}

export async function saveBaselineToD1(content: HalcySiteContent): Promise<void> {
  if (!isAdminAuthenticated()) return;
  try {
    await fetch('/api/site-content', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getAdminAuthHeaders(),
      },
      body: JSON.stringify({ action: 'save-baseline', content }),
    });
  } catch {
    // ignore offline/unbound D1
  }
}

export async function restoreBaselineFromD1(): Promise<HalcySiteContent | null> {
  if (!isAdminAuthenticated()) return null;
  try {
    const res = await fetch('/api/site-content', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getAdminAuthHeaders(),
      },
      body: JSON.stringify({ action: 'restore-baseline' }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      ok?: boolean;
      hasBaseline?: boolean;
      content?: Partial<HalcySiteContent>;
    };
    if (data.ok && data.hasBaseline && data.content) {
      return normalizeLoadedContent(data.content).loaded;
    }
    return null;
  } catch {
    return null;
  }
}

export function useHalcyStore() {
  const [d1State, setD1State] = useState<D1SyncState>('checking');
  const [content, setContent] = useState<HalcySiteContent>(() => {
    const initial = loadSiteContent();
    // Auto-capture current web state as default baseline if none has been saved yet
    try {
      const existingRaw = localStorage.getItem(STORAGE_KEY);
      const hasBaseline =
        Boolean(localStorage.getItem(BASELINE_KEY)) ||
        Boolean(localStorage.getItem(BASELINE_META_KEY));
      if (existingRaw && !hasBaseline) {
        saveAsDefaultBaseline(initial);
      }
    } catch {
      // ignore storage quota errors
    }
    return initial;
  });

  useEffect(() => {
    let active = true;
    idbLoadBaseline((snap) => {
      if (snap && !inMemoryBaseline) {
        inMemoryBaseline = snap;
      }
    });

    const applyStaticDefaultIfNeeded = async () => {
      const staticSnap = await loadStaticDefaultJson();
      if (!active || !staticSnap) return;
      if (!inMemoryBaseline) {
        inMemoryBaseline = staticSnap;
      }
      const existingRaw = (() => {
        try {
          return localStorage.getItem(STORAGE_KEY);
        } catch {
          return null;
        }
      })();
      if (!existingRaw) {
        setContent(staticSnap);
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(staticSnap));
          localStorage.setItem(BASELINE_KEY, JSON.stringify(staticSnap));
        } catch {
          // ignore
        }
      }
    };

    // Bootstrap shared data from Cloudflare D1 (single batch API) if D1 is configured
    fetch('/api/site-content')
      .then(async (res) => {
        if (!active) return;
        const ct = res.headers.get('content-type') || '';
        if (!res.ok || !ct.includes('application/json')) {
          setD1State('unbound');
          await applyStaticDefaultIfNeeded();
          return;
        }
        const data = (await res.json()) as {
          ok?: boolean;
          d1Bound?: boolean;
          schemaReady?: boolean;
          hasData?: boolean;
          content?: Partial<HalcySiteContent> | null;
        };

        if (!active) return;
        if (!data.d1Bound) {
          setD1State('unbound');
          await applyStaticDefaultIfNeeded();
          return;
        }
        if (data.schemaReady === false) {
          setD1State('schema-missing');
          await applyStaticDefaultIfNeeded();
          return;
        }

        setD1State('synced');
        if (data.hasData && data.content) {
          const { loaded } = normalizeLoadedContent(data.content);
          setContent(loaded);
          try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(loaded));
          } catch {
            // ignore
          }
        } else {
          await applyStaticDefaultIfNeeded();
        }
      })
      .catch(async () => {
        if (active) setD1State('unbound');
        await applyStaticDefaultIfNeeded();
      });

    const sync = () => setContent(loadSiteContent());
    window.addEventListener(EVENT_NAME, sync);
    window.addEventListener('storage', sync);
    return () => {
      active = false;
      window.removeEventListener(EVENT_NAME, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const scheduleD1Sync = (next: HalcySiteContent) => {
    if (!isAdminAuthenticated()) return;
    if (d1State === 'unbound') return;
    setD1State('saving');
    void pushSiteContentToD1(next).then((res) => {
      setD1State(res.state);
    });
  };

  const updateContent = (updater: (prev: HalcySiteContent) => HalcySiteContent) => {
    setContent((prev) => {
      const next = updater(prev);
      saveSiteContent(next);
      scheduleD1Sync(next);
      return next;
    });
  };

  const resetAll = () => {
    const localHasBaseline = (() => {
      try {
        return Boolean(localStorage.getItem(BASELINE_KEY)) || Boolean(inMemoryBaseline);
      } catch {
        return Boolean(inMemoryBaseline);
      }
    })();

    if (localHasBaseline) {
      const fresh = resetSiteContent();
      setContent(fresh);
      scheduleD1Sync(fresh);
      return;
    }

    // Try D1 baseline or static /default-site.json if no local baseline exists on this device
    void (async () => {
      const remoteBaseline = (await restoreBaselineFromD1()) || (await loadStaticDefaultJson());
      const target = remoteBaseline || resetSiteContent();
      saveSiteContent(target);
      setContent(target);
      scheduleD1Sync(target);
    })();
  };

  const setCurrentAsDefault = () => {
    const meta = saveAsDefaultBaseline(content);
    void saveBaselineToD1(content);
    return meta;
  };

  const factoryResetAll = () => {
    const fresh = factoryResetSiteContent();
    setContent(fresh);
    scheduleD1Sync(fresh);
  };

  const syncNowToD1 = async () => {
    setD1State('saving');
    const res = await pushSiteContentToD1(content);
    if (res.ok) {
      await saveBaselineToD1(content);
    }
    setD1State(res.state);
    return res;
  };

  return {
    content,
    d1State,
    syncNowToD1,
    updateContent,
    resetAll,
    setCurrentAsDefault,
    factoryResetAll,
  };
}
