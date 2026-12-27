import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { auth, testConnection } from './firebase/config';
import { STARTER_CATEGORIES, STARTER_STICKERS } from './data/starterPack';
import {
  incrementStickerDownload,
  listAllStickersForAdmin,
  listCategories,
  listPublishedStickers,
} from './services/stickerService';
import { ADMIN_EMAIL, AppPage, CategoryRecord, StickerRecord } from './types/sticker';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { HomePage } from './pages/HomePage';
import { BrowsePage } from './pages/BrowsePage';
import { CategoriesPage } from './pages/CategoriesPage';
import { StickerDetailsPage } from './pages/StickerDetailsPage';
import {
  AboutPage,
  ContactPage,
  FirebaseSetupPage,
  ImportGuidePage,
  PrivacyPage,
} from './pages/InfoPages';
import { AdminLoginPage } from './pages/AdminLoginPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';

export function App() {
  const [page, setPage] = useState<AppPage>('home');
  const [browseCategory, setBrowseCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStickerId, setSelectedStickerId] = useState<string | null>(null);

  // Firebase Auth readiness state
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);

  // Server-verified admin password session token (kept strictly in React memory)
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [envOverride, setEnvOverride] = useState(false);

  // Live Firestore data (with starter fallback before admin seeds Firestore)
  const [categories, setCategories] = useState<CategoryRecord[]>(STARTER_CATEGORIES);
  const [stickers, setStickers] = useState<StickerRecord[]>(STARTER_STICKERS);
  const [usingStarterFallback, setUsingStarterFallback] = useState(true);
  const [loading, setLoading] = useState(true);

  const isFirebaseAdmin =
    Boolean(firebaseUser?.emailVerified) &&
    firebaseUser?.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase();

  useEffect(() => {
    void testConnection();
    const unsub = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const refreshData = useCallback(async () => {
    setLoading(true);
    try {
      const [remoteCats, remoteStickers] = await Promise.all([
        listCategories().catch(() => [] as CategoryRecord[]),
        (isFirebaseAdmin ? listAllStickersForAdmin() : listPublishedStickers()).catch(
          () => [] as StickerRecord[]
        ),
      ]);

      if (remoteCats.length > 0) {
        setCategories(remoteCats);
      } else {
        setCategories(STARTER_CATEGORIES);
      }

      if (remoteStickers.length > 0) {
        setStickers(remoteStickers);
        setUsingStarterFallback(false);
      } else {
        setStickers(STARTER_STICKERS);
        setUsingStarterFallback(true);
      }
    } finally {
      setLoading(false);
    }
  }, [isFirebaseAdmin]);

  useEffect(() => {
    if (!authReady) return;
    void refreshData();
  }, [authReady, refreshData]);

  const publicStickers = useMemo(
    () => stickers.filter((s) => s.isPublished),
    [stickers]
  );

  const selectedSticker = useMemo(
    () => stickers.find((s) => s.id === selectedStickerId) || null,
    [stickers, selectedStickerId]
  );

  const relatedStickers = useMemo(() => {
    if (!selectedSticker) return [];
    return publicStickers
      .filter((s) => s.id !== selectedSticker.id)
      .sort((a, b) =>
        a.categoryId === selectedSticker.categoryId && b.categoryId !== selectedSticker.categoryId
          ? -1
          : b.downloadCount - a.downloadCount
      );
  }, [publicStickers, selectedSticker]);

  const navigate = (nextPage: AppPage) => {
    setPage(nextPage);
    if (nextPage === 'all') {
      setBrowseCategory('all');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openStickerDetails = (sticker: StickerRecord) => {
    setSelectedStickerId(sticker.id);
    setPage('details');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openCategory = (categoryId: string) => {
    if (categoryId === 'trending') {
      setPage('trending');
    } else {
      setBrowseCategory(categoryId);
      setPage('all');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleStickerDownloaded = (sticker: StickerRecord) => {
    // Optimistically reflect download count and atomically increment in Firestore
    setStickers((prev) =>
      prev.map((item) =>
        item.id === sticker.id
          ? { ...item, downloadCount: (item.downloadCount || 0) + 1 }
          : item
      )
    );
    void incrementStickerDownload(sticker);
  };

  const handleAdminUnlocked = (token: string, isEnv: boolean) => {
    setAdminToken(token);
    setEnvOverride(isEnv);
    setPage('admin-dashboard');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAdminLogout = () => {
    setAdminToken(null);
    setPage('home');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <ErrorBoundary>
      <div className="min-h-screen flex flex-col bg-[#F6F8F7] text-[#111B21]">
        <Navbar
          currentPage={page}
          onNavigate={navigate}
          isAdminUnlocked={Boolean(adminToken)}
        />

        <main className="flex-1">
          {page === 'home' && (
            <HomePage
              stickers={publicStickers}
              categories={categories}
              loading={loading}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              onSelectSticker={openStickerDetails}
              onSelectCategory={openCategory}
              onNavigate={navigate}
              onDownloaded={handleStickerDownloaded}
            />
          )}

          {page === 'all' && (
            <BrowsePage
              key={`all-${browseCategory}`}
              title={
                browseCategory !== 'all'
                  ? categories.find((c) => c.id === browseCategory)?.name || 'All Stickers'
                  : 'All Stickers'
              }
              subtitle="Search, filter by format, inspect transparency, and export packs as ZIP."
              stickers={publicStickers}
              categories={categories}
              initialCategory={browseCategory}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              onSelectSticker={openStickerDetails}
              onDownloaded={handleStickerDownloaded}
            />
          )}

          {page === 'trending' && (
            <BrowsePage
              key="trending"
              title="Trending Stickers"
              subtitle="Most downloaded and shared community favorites across every category."
              stickers={publicStickers}
              categories={categories}
              trendingOnly
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              onSelectSticker={openStickerDetails}
              onDownloaded={handleStickerDownloaded}
            />
          )}

          {page === 'categories' && (
            <CategoriesPage
              categories={categories}
              stickers={publicStickers}
              onOpenCategory={openCategory}
            />
          )}

          {page === 'details' && selectedSticker && (
            <StickerDetailsPage
              sticker={selectedSticker}
              related={relatedStickers}
              onBack={() => navigate('all')}
              onSelectSticker={openStickerDetails}
              onDownloaded={handleStickerDownloaded}
              onNavigate={navigate}
            />
          )}

          {page === 'details' && !selectedSticker && (
            <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
              <h1 className="font-display font-bold text-2xl">Sticker not found</h1>
              <button
                type="button"
                onClick={() => navigate('all')}
                className="px-5 py-2.5 bg-[#008069] text-white text-sm font-semibold rounded-xl"
              >
                Browse All Stickers
              </button>
            </div>
          )}

          {page === 'guide' && <ImportGuidePage />}
          {page === 'about' && <AboutPage />}
          {page === 'contact' && <ContactPage />}
          {page === 'privacy' && <PrivacyPage />}
          {page === 'setup' && <FirebaseSetupPage />}

          {page === 'admin-login' && !adminToken && (
            <AdminLoginPage
              onSuccess={handleAdminUnlocked}
              onBack={() => navigate('home')}
            />
          )}

          {(page === 'admin-dashboard' || (page === 'admin-login' && adminToken)) && adminToken && (
            <AdminDashboardPage
              adminToken={adminToken}
              envOverride={envOverride}
              firebaseUser={firebaseUser}
              categories={categories}
              stickers={stickers}
              usingStarterFallback={usingStarterFallback}
              onTokenRotated={setAdminToken}
              onLogout={handleAdminLogout}
              onRefreshData={refreshData}
            />
          )}

          {page === 'admin-dashboard' && !adminToken && (
            <AdminLoginPage
              onSuccess={handleAdminUnlocked}
              onBack={() => navigate('home')}
            />
          )}
        </main>

        <Footer onNavigate={navigate} />
      </div>
    </ErrorBoundary>
  );
}

export default App;
