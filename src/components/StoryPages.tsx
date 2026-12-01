import React, { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { HalcySiteContent, HelpSectionItem } from '../data/halcySiteStore';
import { PageView } from '../types/navigation';
import { EditableImage, EditableText } from './LiveVisualEditor';

interface StoryProps {
  content: HalcySiteContent;
  editMode: boolean;
  onUpdateContent: (updater: (prev: HalcySiteContent) => HalcySiteContent) => void;
  onNavigate: (route: PageView) => void;
}

export const OurMillsPage: React.FC<StoryProps> = ({
  content,
  editMode,
  onUpdateContent,
  onNavigate,
}) => {
  const [repairSent, setRepairSent] = useState(false);
  const { pages, mills, sections } = content;

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-9 py-10 sm:py-16">
      <nav aria-label="Breadcrumb" className="text-[12px] text-[#5e6066] mb-6 flex items-center gap-2">
        <button type="button" onClick={() => onNavigate({ name: 'home' })} className="hover:text-[#141518]">
          Trang chủ
        </button>
        <span>/</span>
        <span className="text-[#141518]">Xưởng dệt của chúng tôi</span>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-end pb-12 border-b border-[#141518]/12">
        <div className="lg:col-span-7">
          <h1 className="halcy-display text-[40px] sm:text-[58px] text-[#141518] whitespace-pre-line">
            <EditableText
              editMode={editMode}
              multiline
              value={pages.ourMillsHeadline}
              label="Tiêu đề trang Xưởng dệt"
              onChange={(val) =>
                onUpdateContent((prev) => ({
                  ...prev,
                  pages: { ...prev.pages, ourMillsHeadline: val },
                }))
              }
            />
          </h1>
        </div>
        <div className="lg:col-span-5 space-y-3 text-[15px] text-[#5e6066] leading-relaxed">
          <p>
            <EditableText
              editMode={editMode}
              multiline
              value={pages.ourMillsIntro1}
              label="Giới thiệu xưởng đoạn 1"
              onChange={(val) =>
                onUpdateContent((prev) => ({
                  ...prev,
                  pages: { ...prev.pages, ourMillsIntro1: val },
                }))
              }
            />
          </p>
          <p className="text-[#141518] font-medium">
            <EditableText
              editMode={editMode}
              multiline
              value={pages.ourMillsIntro2}
              label="Giới thiệu xưởng đoạn 2"
              onChange={(val) =>
                onUpdateContent((prev) => ({
                  ...prev,
                  pages: { ...prev.pages, ourMillsIntro2: val },
                }))
              }
            />
          </p>
        </div>
      </div>

      <section className="py-14 border-b border-[#141518]/12">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <h2 className="halcy-heading text-[28px] sm:text-[34px]">Ai làm công đoạn nào</h2>
          <p className="text-[14px] text-[#5e6066]">
            {mills.length} xưởng gia đình trong bán kính một giờ quanh studio Porto.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {mills.map((mill, idx) => (
            <div
              key={mill.id}
              className="p-6 bg-[#eceae6] rounded-[4px] border border-[#141518]/10 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="text-[20px] font-medium text-[#141518]">
                    <EditableText
                      editMode={editMode}
                      value={mill.name}
                      label="Tên xưởng"
                      onChange={(val) =>
                        onUpdateContent((prev) => ({
                          ...prev,
                          mills: prev.mills.map((m, i) => (i === idx ? { ...m, name: val } : m)),
                        }))
                      }
                    />
                  </h3>
                  <span className="text-[12px] text-[#6b2230] font-medium">{mill.town}</span>
                </div>
                <p className="mt-1 text-[13px] text-[#5e6066]">
                  <EditableText
                    editMode={editMode}
                    value={mill.specialty}
                    label="Chuyên môn"
                    onChange={(val) =>
                      onUpdateContent((prev) => ({
                        ...prev,
                        mills: prev.mills.map((m, i) => (i === idx ? { ...m, specialty: val } : m)),
                      }))
                    }
                  />
                </p>
                <p className="mt-4 text-[14px] text-[#141518]/90 leading-relaxed">
                  <EditableText
                    editMode={editMode}
                    multiline
                    value={mill.story}
                    label="Câu chuyện xưởng"
                    onChange={(val) =>
                      onUpdateContent((prev) => ({
                        ...prev,
                        mills: prev.mills.map((m, i) => (i === idx ? { ...m, story: val } : m)),
                      }))
                    }
                  />
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-[#141518]/12 flex items-center justify-between text-[12px] text-[#5e6066] tabular-nums">
                <span>Từ {mill.since}</span>
                <span>
                  {mill.teamSize} thợ · {mill.generation}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="py-14 border-b border-[#141518]/12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-5">
            <div className="aspect-[1000/1241] bg-[#eceae6] overflow-hidden rounded-[4px]">
              <EditableImage
                editMode={editMode}
                src={sections.craftGallery[2]?.src || sections.craftGallery[0]?.src}
                alt="Cận cảnh mũi dệt len"
                label="Ảnh quy trình dệt len"
                onChange={(url) =>
                  onUpdateContent((prev) => ({
                    ...prev,
                    sections: {
                      ...prev.sections,
                      craftGallery: prev.sections.craftGallery.map((g, i) =>
                        i === (prev.sections.craftGallery[2] ? 2 : 0) ? { ...g, src: url } : g
                      ),
                    },
                  }))
                }
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          <div className="lg:col-span-7">
            <h2 className="halcy-heading text-[28px] sm:text-[36px]">Một chiếc áo len ra đời thế nào</h2>
            <p className="mt-2.5 text-[15px] text-[#5e6066]">
              Mẫu áo Merino-Cotton đi qua bốn đôi bàn tay lành nghề trước khi đến với bạn.
            </p>

            <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-6">
              {pages.sweaterSteps.map((s, idx) => (
                <div key={s.step} className="pt-4 border-t border-[#141518]/14">
                  <span className="text-[11px] text-[#6b2230] font-medium tabular-nums">
                    {s.step}
                  </span>
                  <h3 className="mt-1 text-[17px] font-medium text-[#141518]">
                    <EditableText
                      editMode={editMode}
                      value={s.title}
                      label={`Bước ${s.step}`}
                      onChange={(val) =>
                        onUpdateContent((prev) => ({
                          ...prev,
                          pages: {
                            ...prev.pages,
                            sweaterSteps: prev.pages.sweaterSteps.map((st, i) =>
                              i === idx ? { ...st, title: val } : st
                            ),
                          },
                        }))
                      }
                    />
                  </h3>
                  <p className="mt-1.5 text-[14px] text-[#5e6066] leading-relaxed">
                    <EditableText
                      editMode={editMode}
                      multiline
                      value={s.copy}
                      label={`Nội dung bước ${s.step}`}
                      onChange={(val) =>
                        onUpdateContent((prev) => ({
                          ...prev,
                          pages: {
                            ...prev.pages,
                            sweaterSteps: prev.pages.sweaterSteps.map((st, i) =>
                              i === idx ? { ...st, copy: val } : st
                            ),
                          },
                        }))
                      }
                    />
                  </p>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() =>
                onNavigate({
                  name: 'shop',
                  category: 'Knitwear',
                  heading: 'Đồ len',
                  subheading: 'Len Merino-cotton và lông cừu non dệt tại Barcelos.',
                })
              }
              className="mt-8 px-6 py-3.5 bg-[#141518] text-[#f6f5f2] text-[14px] font-semibold rounded-[4px] hover:bg-[#6b2230] transition-colors"
            >
              Xem bộ sưu tập đồ len
            </button>
          </div>
        </div>
      </section>

      <section className="py-14 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-7">
          <h2 className="halcy-heading text-[28px] sm:text-[38px]">
            <EditableText
              editMode={editMode}
              value={pages.repairTitle}
              label="Tiêu đề Vá sửa trọn đời"
              onChange={(val) =>
                onUpdateContent((prev) => ({
                  ...prev,
                  pages: { ...prev.pages, repairTitle: val },
                }))
              }
            />
          </h2>
          <p className="mt-3 text-[16px] text-[#5e6066] leading-relaxed max-w-xl">
            <EditableText
              editMode={editMode}
              multiline
              value={pages.repairBody}
              label="Nội dung Vá sửa trọn đời"
              onChange={(val) =>
                onUpdateContent((prev) => ({
                  ...prev,
                  pages: { ...prev.pages, repairBody: val },
                }))
              }
            />
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => onNavigate({ name: 'help', section: 'care' })}
              className="px-6 py-3.5 bg-[#6b2230] text-[#f6f5f2] text-[14px] font-semibold rounded-[4px] hover:bg-[#521822] transition-colors"
            >
              Quy trình vá sửa
            </button>
            <button
              type="button"
              onClick={() => setRepairSent(true)}
              className="px-6 py-3.5 border border-[#141518]/20 text-[#141518] text-[14px] font-medium rounded-[4px] hover:border-[#141518]"
            >
              {repairSent ? 'Đã gửi hướng dẫn phiếu sửa đồ qua email ✓' : 'Yêu cầu phiếu gửi sửa đồ'}
            </button>
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="aspect-[1024/1200] bg-[#eceae6] overflow-hidden rounded-[4px]">
            <EditableImage
              editMode={editMode}
              src={sections.millRepairImage}
              alt="Áo len được vá lại tinh tế"
              label="Ảnh vá sửa áo len"
              onChange={(url) =>
                onUpdateContent((prev) => ({
                  ...prev,
                  sections: { ...prev.sections, millRepairImage: url },
                }))
              }
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>
    </div>
  );
};

interface CustomSectionsConfig {
  breadcrumbLabel: string;
  headlineKey: 'aboutHeadline' | 'helpHeadline';
  subtitleKey: 'aboutSubtitle' | 'helpSubtitle';
  sectionsKey: 'aboutSections' | 'helpSections';
  idPrefix: string;
  emptyTitle: string;
  formHeading: string;
  titlePlaceholder: string;
  initialSection?: string;
}

const CustomSectionsPage: React.FC<StoryProps & CustomSectionsConfig> = ({
  content,
  editMode,
  onUpdateContent,
  onNavigate,
  breadcrumbLabel,
  headlineKey,
  subtitleKey,
  sectionsKey,
  idPrefix,
  emptyTitle,
  formHeading,
  titlePlaceholder,
  initialSection,
}) => {
  const { pages } = content;
  const sections = pages[sectionsKey] || [];
  const headline = pages[headlineKey];
  const subtitle = pages[subtitleKey];
  const [showAddForm, setShowAddForm] = useState(false);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftContent, setDraftContent] = useState('');

  useEffect(() => {
    if (!initialSection) return;
    const timer = window.setTimeout(() => {
      const el = document.getElementById(`section-${initialSection}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 60);
    return () => window.clearTimeout(timer);
  }, [initialSection, sections.length]);

  const handleAddSection = (e: React.FormEvent) => {
    e.preventDefault();
    const title = draftTitle.trim();
    const body = draftContent.trim();
    if (!title && !body) return;
    const newItem: HelpSectionItem = {
      id: `${idPrefix}-${Date.now()}`,
      title: title || 'Tiêu đề mới',
      content: body,
    };
    onUpdateContent((prev) => ({
      ...prev,
      pages: {
        ...prev.pages,
        [sectionsKey]: [...(prev.pages[sectionsKey] || []), newItem],
      },
    }));
    setDraftTitle('');
    setDraftContent('');
    setShowAddForm(false);
  };

  const handleUpdateSection = (id: string, patch: Partial<HelpSectionItem>) => {
    onUpdateContent((prev) => ({
      ...prev,
      pages: {
        ...prev.pages,
        [sectionsKey]: (prev.pages[sectionsKey] || []).map((item) =>
          item.id === id ? { ...item, ...patch } : item
        ),
      },
    }));
  };

  const handleDeleteSection = (id: string) => {
    onUpdateContent((prev) => ({
      ...prev,
      pages: {
        ...prev.pages,
        [sectionsKey]: (prev.pages[sectionsKey] || []).filter((item) => item.id !== id),
      },
    }));
  };

  const handleMoveSection = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= sections.length) return;
    onUpdateContent((prev) => {
      const list = [...(prev.pages[sectionsKey] || [])];
      const [moved] = list.splice(index, 1);
      list.splice(target, 0, moved);
      return {
        ...prev,
        pages: {
          ...prev.pages,
          [sectionsKey]: list,
        },
      };
    });
  };

  return (
    <div className="max-w-[1160px] mx-auto px-4 sm:px-9 py-10 sm:py-16">
      <nav aria-label="Breadcrumb" className="text-[12px] text-[#5e6066] mb-6 flex items-center gap-2">
        <button type="button" onClick={() => onNavigate({ name: 'home' })} className="hover:text-[#141518]">
          Trang chủ
        </button>
        <span>/</span>
        <span className="text-[#141518]">{breadcrumbLabel}</span>
      </nav>

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="halcy-display text-[40px] sm:text-[54px] text-[#141518]">
            <EditableText
              editMode={editMode}
              value={headline}
              label={`Tiêu đề trang ${breadcrumbLabel}`}
              onChange={(val) =>
                onUpdateContent((prev) => ({
                  ...prev,
                  pages: { ...prev.pages, [headlineKey]: val },
                }))
              }
            />
          </h1>
          {(subtitle || editMode) && (
            <p className="mt-3 text-[16px] text-[#5e6066] max-w-2xl">
              <EditableText
                editMode={editMode}
                multiline
                value={subtitle || (editMode ? 'Thêm mô tả ngắn (tuỳ chọn)...' : '')}
                label={`Phụ đề trang ${breadcrumbLabel}`}
                onChange={(val) =>
                  onUpdateContent((prev) => ({
                    ...prev,
                    pages: { ...prev.pages, [subtitleKey]: val },
                  }))
                }
              />
            </p>
          )}
        </div>

        {!showAddForm && (
          <button
            type="button"
            onClick={() => setShowAddForm(true)}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#141518] text-[#f6f5f2] text-[13px] font-semibold rounded-[4px] hover:bg-[#6b2230] transition-colors"
          >
            <Plus className="w-4 h-4" />
            Thêm tiêu đề &amp; nội dung
          </button>
        )}
      </div>

      {showAddForm && (
        <form
          onSubmit={handleAddSection}
          className="mt-10 p-6 bg-[#eceae6] rounded-[4px] border border-[#141518]/14 space-y-4"
        >
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-[16px] font-medium text-[#141518]">{formHeading}</h2>
          </div>
          <div>
            <label className="block text-[12px] font-medium text-[#5e6066] mb-1.5">
              Tiêu đề
            </label>
            <input
              type="text"
              required
              autoFocus
              value={draftTitle}
              onChange={(e) => setDraftTitle(e.target.value)}
              placeholder={titlePlaceholder}
              className="w-full bg-[#f6f5f2] border border-[#141518]/16 rounded-[4px] px-4 py-2.5 text-[15px] text-[#141518] focus:outline-none focus:border-[#6b2230]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-medium text-[#5e6066] mb-1.5">
              Nội dung
            </label>
            <textarea
              required
              rows={5}
              value={draftContent}
              onChange={(e) => setDraftContent(e.target.value)}
              placeholder="Nhập nội dung chi tiết cho tiêu đề này..."
              className="w-full bg-[#f6f5f2] border border-[#141518]/16 rounded-[4px] px-4 py-2.5 text-[14px] text-[#141518] leading-relaxed focus:outline-none focus:border-[#6b2230]"
            />
          </div>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="submit"
              className="px-6 py-2.5 bg-[#6b2230] text-[#f6f5f2] text-[13px] font-semibold rounded-[4px] hover:bg-[#521822] transition-colors"
            >
              Lưu mục này
            </button>
            <button
              type="button"
              onClick={() => {
                setShowAddForm(false);
                setDraftTitle('');
                setDraftContent('');
              }}
              className="px-5 py-2.5 border border-[#141518]/20 text-[13px] font-medium text-[#141518] rounded-[4px] hover:border-[#141518]"
            >
              Huỷ
            </button>
          </div>
        </form>
      )}

      {sections.length === 0 && !showAddForm ? (
        <div className="mt-12 py-16 px-6 bg-[#eceae6]/65 border border-dashed border-[#141518]/18 rounded-[4px] text-center">
          <p className="text-[16px] text-[#141518] font-medium">{emptyTitle}</p>
          <p className="mt-1.5 text-[14px] text-[#5e6066]">
            Nhấn nút bên dưới để tự thêm tiêu đề và nội dung tương ứng cho từng mục.
          </p>
          <button
            type="button"
            onClick={() => setShowAddForm(true)}
            className="mt-5 inline-flex items-center gap-2 px-6 py-3 bg-[#141518] text-[#f6f5f2] text-[13px] font-semibold rounded-[4px] hover:bg-[#6b2230] transition-colors"
          >
            <Plus className="w-4 h-4" />
            Thêm tiêu đề đầu tiên
          </button>
        </div>
      ) : (
        <div className="mt-12 divide-y divide-[#141518]/12 border-t border-[#141518]/12">
          {sections.map((sec, idx) => (
            <section key={sec.id} id={`section-${sec.id}`} className="py-10 scroll-mt-24">
              <div className="flex items-start justify-between gap-4">
                <h2 className="halcy-heading text-[24px] sm:text-[28px] text-[#141518] flex-1">
                  <EditableText
                    editMode={editMode}
                    value={sec.title}
                    label={`Tiêu đề mục ${idx + 1}`}
                    onChange={(val) => handleUpdateSection(sec.id, { title: val })}
                  />
                </h2>

                {editMode && (
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleMoveSection(idx, -1)}
                      disabled={idx === 0}
                      title="Đưa lên"
                      className="p-1.5 rounded-[3px] border border-[#141518]/16 text-[#141518] disabled:opacity-30 hover:bg-[#eceae6]"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMoveSection(idx, 1)}
                      disabled={idx === sections.length - 1}
                      title="Đưa xuống"
                      className="p-1.5 rounded-[3px] border border-[#141518]/16 text-[#141518] disabled:opacity-30 hover:bg-[#eceae6]"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteSection(sec.id)}
                      title="Xoá mục"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[3px] border border-[#6b2230]/35 text-[12px] font-medium text-[#6b2230] hover:bg-[#6b2230] hover:text-[#f6f5f2] transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Xoá
                    </button>
                  </div>
                )}
              </div>

              <div className="mt-3 text-[15px] text-[#5e6066] leading-relaxed whitespace-pre-line max-w-3xl">
                <EditableText
                  editMode={editMode}
                  multiline
                  value={sec.content}
                  label={`Nội dung mục ${idx + 1}`}
                  onChange={(val) => handleUpdateSection(sec.id, { content: val })}
                />
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
};

export const AboutPage: React.FC<StoryProps & { initialSection?: string }> = (props) => (
  <CustomSectionsPage
    {...props}
    breadcrumbLabel="Giới thiệu"
    headlineKey="aboutHeadline"
    subtitleKey="aboutSubtitle"
    sectionsKey="aboutSections"
    idPrefix="about"
    emptyTitle="Trang giới thiệu hiện đang trống"
    formHeading="Thêm mục giới thiệu mới"
    titlePlaceholder="Ví dụ: Câu chuyện thương hiệu, Giá trị cốt lõi..."
  />
);

export const HelpPage: React.FC<StoryProps & { initialSection?: string }> = (props) => (
  <CustomSectionsPage
    {...props}
    breadcrumbLabel="Hỗ trợ"
    headlineKey="helpHeadline"
    subtitleKey="helpSubtitle"
    sectionsKey="helpSections"
    idPrefix="help"
    emptyTitle="Trang hỗ trợ hiện đang trống"
    formHeading="Thêm mục hỗ trợ mới"
    titlePlaceholder="Ví dụ: Chính sách giao hàng, Hướng dẫn chọn size..."
  />
);

export const LegalPage: React.FC<StoryProps & { type: 'privacy' | 'terms' }> = ({
  content,
  editMode,
  onUpdateContent,
  type,
  onNavigate,
}) => {
  const isPrivacy = type === 'privacy';
  const list = isPrivacy ? content.pages.privacySections : content.pages.termsSections;

  return (
    <div className="max-w-[820px] mx-auto px-4 sm:px-9 py-12 sm:py-16">
      <nav aria-label="Breadcrumb" className="text-[12px] text-[#5e6066] mb-6 flex items-center gap-2">
        <button type="button" onClick={() => onNavigate({ name: 'home' })} className="hover:text-[#141518]">
          Trang chủ
        </button>
        <span>/</span>
        <span className="text-[#141518]">
          {isPrivacy ? 'Chính sách bảo mật' : 'Điều khoản bán hàng'}
        </span>
      </nav>

      <h1 className="halcy-heading text-[36px] sm:text-[46px]">
        {isPrivacy ? 'Chính sách bảo mật' : 'Điều khoản bán hàng'}
      </h1>
      <p className="mt-2 text-[13px] text-[#5e6066]">Cập nhật lần cuối: 01/10/2026</p>

      <div className="mt-10 space-y-8 text-[15px] text-[#5e6066] leading-relaxed">
        {list.map((sec, idx) => (
          <section key={idx}>
            <h2 className="text-[18px] font-medium text-[#141518] mb-2">
              <EditableText
                editMode={editMode}
                value={sec.heading}
                label="Tiêu đề mục"
                onChange={(val) =>
                  onUpdateContent((prev) => ({
                    ...prev,
                    pages: {
                      ...prev.pages,
                      [isPrivacy ? 'privacySections' : 'termsSections']: list.map((s, i) =>
                        i === idx ? { ...s, heading: val } : s
                      ),
                    },
                  }))
                }
              />
            </h2>
            <p>
              <EditableText
                editMode={editMode}
                multiline
                value={sec.body}
                label="Nội dung mục"
                onChange={(val) =>
                  onUpdateContent((prev) => ({
                    ...prev,
                    pages: {
                      ...prev.pages,
                      [isPrivacy ? 'privacySections' : 'termsSections']: list.map((s, i) =>
                        i === idx ? { ...s, body: val } : s
                      ),
                    },
                  }))
                }
              />
            </p>
          </section>
        ))}
      </div>
    </div>
  );
};
