import React, { useState, useEffect } from 'react';
import { HalcyColourId } from './data/halcyCatalog';
import { useHalcyStore } from './data/halcySiteStore';
import { CartItem, PageView } from './types/navigation';
import { HalcyHeader } from './components/HalcyHeader';
import { HalcyFooter } from './components/HalcyFooter';
import { HomePage } from './components/HomePage';
import { ShopPage } from './components/ShopPage';
import { ProductDetailPage } from './components/ProductDetailPage';
import { AboutPage, HelpPage, LegalPage } from './components/StoryPages';
import { BagDrawer, SearchModal } from './components/CartAndSearchDrawers';
import { AdminPage } from './components/AdminPage';
import { AdminLoginScreen } from './components/AdminLoginScreen';
import { FloatingMessengerButton } from './components/FloatingMessengerButton';
import { isAdminAuthenticated, logoutAdmin } from './utils/adminAuth';

export function App() {
  const {
    content,
    d1State,
    syncNowToD1,
    updateContent,
    resetAll,
    setCurrentAsDefault,
    factoryResetAll,
  } = useHalcyStore();
  const [route, setRoute] = useState<PageView>(() =>
    window.location.hash === '#admin' ? { name: 'admin' } : { name: 'home' }
  );
  const [editMode, setEditMode] = useState(false);
  const [adminAuthed, setAdminAuthed] = useState(() => isAdminAuthenticated());
  const [bag, setBag] = useState<CartItem[]>([]);
  const [bagOpen, setBagOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  const navigate = (nextRoute: PageView) => {
    setRoute(nextRoute);
    if (nextRoute.name === 'admin') {
      window.history.replaceState(null, '', '#admin');
    } else if (window.location.hash === '#admin') {
      window.history.replaceState(null, '', ' ');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  useEffect(() => {
    const onHash = () => {
      if (window.location.hash === '#admin') {
        setRoute({ name: 'admin' });
      }
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    const titles: Record<PageView['name'], string> = {
      home: 'The Mantis · Trang phục bền vững, sắc màu dịu nhẹ',
      shop: 'Cửa hàng · The Mantis',
      product: 'Sản phẩm · The Mantis',
      about: 'Giới thiệu · The Mantis',
      help: 'Hỗ trợ · The Mantis',
      privacy: 'Chính sách bảo mật · The Mantis',
      terms: 'Điều khoản bán hàng · The Mantis',
      admin: 'The Mantis Quản trị CMS',
    };
    document.title = titles[route.name];

    if (content.brand.favicon) {
      let link = document.querySelector("link[rel*='icon']") as HTMLLinkElement | null;
      if (!link) {
        link = document.createElement('link');
        link.type = 'image/x-icon';
        link.rel = 'shortcut icon';
        document.getElementsByTagName('head')[0].appendChild(link);
      }
      link.href = content.brand.favicon;
    }
  }, [route, content.brand.favicon]);

  const handleAddItemsToBag = (incoming: CartItem[]) => {
    setBag((prev) => {
      const next = [...prev];
      for (const item of incoming) {
        const idx = next.findIndex(
          (existing) =>
            existing.productId === item.productId &&
            existing.colourId === item.colourId &&
            existing.size === item.size
        );
        if (idx >= 0) {
          next[idx] = { ...next[idx], quantity: next[idx].quantity + item.quantity };
        } else {
          next.push(item);
        }
      }
      return next;
    });
    setBagOpen(true);
  };

  const handleUpdateQty = (
    productId: string,
    colourId: HalcyColourId,
    size: string,
    delta: number
  ) => {
    setBag((prev) =>
      prev
        .map((item) =>
          item.productId === productId && item.colourId === colourId && item.size === size
            ? { ...item, quantity: item.quantity + delta }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const bagCount = bag.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="min-h-screen flex flex-col bg-[#f6f5f2] text-[#141518]">
      <HalcyHeader
        content={content}
        currentRoute={route}
        bagCount={bagCount}
        editMode={editMode}
        onToggleEditMode={() => setEditMode((v) => !v)}
        onUpdateContent={updateContent}
        onNavigate={navigate}
        onOpenSearch={() => setSearchOpen(true)}
        onOpenBag={() => setBagOpen(true)}
      />

      <main className="flex-1">
        {route.name === 'home' && (
          <HomePage
            content={content}
            editMode={editMode}
            onUpdateContent={updateContent}
            onNavigate={navigate}
            onAddItemsToBag={handleAddItemsToBag}
          />
        )}
        {route.name === 'shop' && (
          <ShopPage
            content={content}
            editMode={editMode}
            onUpdateContent={updateContent}
            route={route}
            onNavigate={navigate}
          />
        )}
        {route.name === 'product' && (
          <ProductDetailPage
            content={content}
            editMode={editMode}
            onUpdateContent={updateContent}
            productId={route.productId}
            initialColourId={route.colourId}
            onNavigate={navigate}
            onAddItemsToBag={handleAddItemsToBag}
          />
        )}
        {route.name === 'about' && (
          <AboutPage
            content={content}
            editMode={editMode}
            onUpdateContent={updateContent}
            onNavigate={navigate}
            initialSection={route.section}
          />
        )}
        {route.name === 'help' && (
          <HelpPage
            content={content}
            editMode={editMode}
            onUpdateContent={updateContent}
            onNavigate={navigate}
            initialSection={route.section}
          />
        )}
        {route.name === 'privacy' && (
          <LegalPage
            content={content}
            editMode={editMode}
            onUpdateContent={updateContent}
            type="privacy"
            onNavigate={navigate}
          />
        )}
        {route.name === 'terms' && (
          <LegalPage
            content={content}
            editMode={editMode}
            onUpdateContent={updateContent}
            type="terms"
            onNavigate={navigate}
          />
        )}
        {route.name === 'admin' && (
          adminAuthed ? (
            <AdminPage
              content={content}
              d1State={d1State}
              onSyncD1={syncNowToD1}
              onUpdate={updateContent}
              onReset={resetAll}
              onSetDefault={setCurrentAsDefault}
              onFactoryReset={factoryResetAll}
              onNavigate={navigate}
              onLogout={() => {
                logoutAdmin();
                setAdminAuthed(false);
                setEditMode(false);
              }}
              onEnterLiveEdit={() => {
                setEditMode(true);
                navigate({ name: 'home' });
              }}
            />
          ) : (
            <AdminLoginScreen
              onSuccess={() => setAdminAuthed(true)}
              onBackHome={() => navigate({ name: 'home' })}
            />
          )
        )}
      </main>

      {route.name !== 'admin' && (
        <HalcyFooter
          content={content}
          editMode={editMode}
          onUpdateContent={updateContent}
          onNavigate={navigate}
        />
      )}

      {route.name !== 'admin' && (
        <FloatingMessengerButton
          content={content}
          editMode={editMode}
          onUpdateContent={updateContent}
        />
      )}

      <SearchModal
        content={content}
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        onNavigate={navigate}
      />

      <BagDrawer
        content={content}
        open={bagOpen}
        items={bag}
        onClose={() => setBagOpen(false)}
        onUpdateQty={handleUpdateQty}
        onClearBag={() => setBag([])}
        onNavigate={navigate}
      />
    </div>
  );
}

export default App;
