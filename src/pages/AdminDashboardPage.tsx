import React, { useMemo, useRef, useState } from 'react';
import {
  LayoutDashboard,
  Image as ImageIcon,
  FolderKanban,
  ShieldCheck,
  LogOut,
  Plus,
  Pencil,
  Trash2,
  Upload,
  Check,
  Database,
  Eye,
  EyeOff,
} from 'lucide-react';
import { User, signInWithPopup, signOut } from 'firebase/auth';
import { auth, googleProvider } from '../firebase/config';
import {
  ADMIN_EMAIL,
  CategoryRecord,
  FIELD_LIMITS,
  StickerFormat,
  StickerRecord,
} from '../types/sticker';
import {
  createSticker,
  removeCategory,
  removeSticker,
  saveCategory,
  seedStarterPackToFirestore,
  slugifyId,
  updateSticker,
  uploadStickerAsset,
} from '../services/stickerService';
import { changeAdminPassword } from '../services/adminAuthService';
import { formatBytes } from '../utils/stickerMedia';
import { StickerPreviewImage } from '../components/StickerPreviewImage';

type AdminTab = 'overview' | 'stickers' | 'categories' | 'security';

interface AdminDashboardPageProps {
  adminToken: string;
  envOverride: boolean;
  firebaseUser: User | null;
  categories: CategoryRecord[];
  stickers: StickerRecord[];
  usingStarterFallback: boolean;
  onTokenRotated: (newToken: string) => void;
  onLogout: () => void;
  onRefreshData: () => Promise<void>;
}

interface StickerFormState {
  id: string | null;
  name: string;
  description: string;
  categoryId: string;
  imageUrl: string;
  storagePath: string;
  format: StickerFormat;
  fileSizeBytes: number;
  width: number;
  height: number;
  isTrending: boolean;
  isPublished: boolean;
  tagsText: string;
}

const emptyStickerForm = (defaultCatId: string): StickerFormState => ({
  id: null,
  name: '',
  description: '',
  categoryId: defaultCatId,
  imageUrl: '',
  storagePath: '',
  format: 'webp',
  fileSizeBytes: 0,
  width: 512,
  height: 512,
  isTrending: false,
  isPublished: true,
  tagsText: '',
});

export const AdminDashboardPage: React.FC<AdminDashboardPageProps> = ({
  adminToken,
  envOverride,
  firebaseUser,
  categories,
  stickers,
  usingStarterFallback,
  onTokenRotated,
  onLogout,
  onRefreshData,
}) => {
  const [tab, setTab] = useState<AdminTab>('overview');
  const [notice, setNotice] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  // Sticker editor state
  const [stickerForm, setStickerForm] = useState<StickerFormState>(() =>
    emptyStickerForm(categories[0]?.id || 'love')
  );
  const [showStickerForm, setShowStickerForm] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [preferStorage, setPreferStorage] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Category editor state
  const [catEditId, setCatEditId] = useState<string | null>(null);
  const [catName, setCatName] = useState('');
  const [catSlug, setCatSlug] = useState('');
  const [catEmoji, setCatEmoji] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [catOrder, setCatOrder] = useState(categories.length + 1);

  // Change password state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showPw, setShowPw] = useState(false);

  const isFirebaseAdmin =
    Boolean(firebaseUser?.emailVerified) &&
    firebaseUser?.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase();

  const totalDownloads = useMemo(
    () => stickers.reduce((sum, s) => sum + (s.downloadCount || 0), 0),
    [stickers]
  );
  const publishedCount = useMemo(() => stickers.filter((s) => s.isPublished).length, [stickers]);
  const trendingCount = useMemo(() => stickers.filter((s) => s.isTrending).length, [stickers]);
  const popularStickers = useMemo(
    () => [...stickers].sort((a, b) => (b.downloadCount || 0) - (a.downloadCount || 0)).slice(0, 6),
    [stickers]
  );

  const notify = (type: 'ok' | 'error', text: string) => {
    setNotice({ type, text });
  };

  const handleGoogleSignIn = async () => {
    setNotice(null);
    setBusy(true);
    try {
      await signInWithPopup(auth, googleProvider);
      await onRefreshData();
      notify('ok', 'Signed in with Google for Firestore database access.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Google Sign-In failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleGoogleSignOut = async () => {
    await signOut(auth).catch(() => {});
    notify('ok', 'Signed out of Google account.');
  };

  const handleSeedStarter = async () => {
    if (!isFirebaseAdmin) {
      notify('error', `Please sign in with Google (${ADMIN_EMAIL}) first to write to Firestore.`);
      return;
    }
    setBusy(true);
    setNotice(null);
    try {
      await seedStarterPackToFirestore(adminToken);
      await onRefreshData();
      notify('ok', 'Published 9 categories and 6 starter stickers to Cloud Firestore.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Could not seed starter pack.');
    } finally {
      setBusy(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setNotice(null);

    if (file.type !== 'image/webp' && file.type !== 'image/png') {
      notify('error', 'Only WebP (.webp) and PNG (.png) sticker files are allowed.');
      return;
    }
    if (file.size > FIELD_LIMITS.maxFileSizeBytes) {
      notify('error', 'File exceeds the 5 MB upload limit.');
      return;
    }

    setUploadingImage(true);
    try {
      const uploaded = await uploadStickerAsset(file, adminToken, preferStorage && isFirebaseAdmin);
      setStickerForm((prev) => ({
        ...prev,
        imageUrl: uploaded.url,
        storagePath: uploaded.storagePath,
        format: uploaded.format,
        fileSizeBytes: uploaded.fileSizeBytes,
        width: uploaded.width,
        height: uploaded.height,
        name: prev.name || file.name.replace(/\.(webp|png)$/i, '').replace(/[-_]+/g, ' '),
      }));
      notify('ok', `Uploaded ${uploaded.format.toUpperCase()} (${formatBytes(uploaded.fileSizeBytes)}). Preview ready.`);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Image upload failed.');
    } finally {
      setUploadingImage(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSaveSticker = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);

    if (!isFirebaseAdmin) {
      notify('error', `Sign in with Google (${ADMIN_EMAIL}) above before saving stickers to Firestore.`);
      return;
    }
    if (!stickerForm.imageUrl) {
      notify('error', 'Please upload a WebP or PNG sticker image first.');
      return;
    }
    const category = categories.find((c) => c.id === stickerForm.categoryId);
    if (!category) {
      notify('error', 'Please select a valid category from Firestore.');
      return;
    }

    const tags = stickerForm.tagsText
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean)
      .slice(0, FIELD_LIMITS.stickerTagsMax);

    setBusy(true);
    try {
      const payload = {
        name: stickerForm.name,
        description: stickerForm.description,
        categoryId: category.id,
        categoryName: category.name,
        imageUrl: stickerForm.imageUrl,
        storagePath: stickerForm.storagePath,
        format: stickerForm.format,
        fileSizeBytes: stickerForm.fileSizeBytes || 1024,
        width: stickerForm.width || 512,
        height: stickerForm.height || 512,
        isTrending: stickerForm.isTrending,
        isPublished: stickerForm.isPublished,
        tags,
      };
      if (stickerForm.id) {
        await updateSticker(stickerForm.id, payload);
        notify('ok', `Updated "${stickerForm.name}". Changes are live.`);
      } else {
        await createSticker(payload);
        notify('ok', `Published "${stickerForm.name}" to Firestore.`);
      }
      await onRefreshData();
      setStickerForm(emptyStickerForm(categories[0]?.id || 'love'));
      setShowStickerForm(false);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Could not save sticker.');
    } finally {
      setBusy(false);
    }
  };

  const handleEditSticker = (sticker: StickerRecord) => {
    setStickerForm({
      id: sticker.id,
      name: sticker.name,
      description: sticker.description,
      categoryId: sticker.categoryId,
      imageUrl: sticker.imageUrl,
      storagePath: sticker.storagePath || '',
      format: sticker.format,
      fileSizeBytes: sticker.fileSizeBytes,
      width: sticker.width,
      height: sticker.height,
      isTrending: sticker.isTrending,
      isPublished: sticker.isPublished,
      tagsText: (sticker.tags || []).join(', '),
    });
    setShowStickerForm(true);
    setTab('stickers');
  };

  const handleDeleteSticker = async (sticker: StickerRecord) => {
    if (!isFirebaseAdmin) {
      notify('error', `Sign in with Google (${ADMIN_EMAIL}) to delete stickers.`);
      return;
    }
    if (sticker.isStarterPreview) {
      notify('error', 'Publish the starter pack first to manage items in Firestore.');
      return;
    }
    setBusy(true);
    setNotice(null);
    try {
      await removeSticker(sticker, adminToken);
      await onRefreshData();
      notify('ok', `Deleted "${sticker.name}".`);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Delete failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    if (!isFirebaseAdmin) {
      notify('error', `Sign in with Google (${ADMIN_EMAIL}) to manage categories.`);
      return;
    }
    if (!catName.trim()) {
      notify('error', 'Category name is required.');
      return;
    }
    setBusy(true);
    try {
      await saveCategory(
        {
          id: catEditId || undefined,
          name: catName,
          slug: catSlug || slugifyId(catName),
          description: catDesc,
          emoji: catEmoji,
          sortOrder: Number(catOrder) || 0,
        },
        Boolean(catEditId)
      );
      await onRefreshData();
      notify('ok', catEditId ? `Updated category "${catName}".` : `Created category "${catName}".`);
      setCatEditId(null);
      setCatName('');
      setCatSlug('');
      setCatEmoji('');
      setCatDesc('');
      setCatOrder(categories.length + 1);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Could not save category.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteCategory = async (cat: CategoryRecord) => {
    if (!isFirebaseAdmin) {
      notify('error', `Sign in with Google (${ADMIN_EMAIL}) to delete categories.`);
      return;
    }
    const usedCount = stickers.filter((s) => s.categoryId === cat.id && !s.isStarterPreview).length;
    if (usedCount > 0) {
      notify('error', `Cannot delete "${cat.name}" while ${usedCount} stickers still use it.`);
      return;
    }
    setBusy(true);
    setNotice(null);
    try {
      await removeCategory(cat.id);
      await onRefreshData();
      notify('ok', `Deleted category "${cat.name}".`);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Could not delete category.');
    } finally {
      setBusy(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    if (newPassword.length < 4) {
      notify('error', 'New password must be at least 4 characters.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      notify('error', 'New passwords do not match.');
      return;
    }
    setBusy(true);
    try {
      const res = await changeAdminPassword(adminToken, currentPassword, newPassword);
      onTokenRotated(res.token);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      notify('ok', 'Admin password updated securely on the server.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Could not change password.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E3E9E5] pb-5">
        <div>
          <h1 className="font-display font-bold text-2xl sm:text-3xl text-[#111B21]">
            Admin Dashboard
          </h1>
          <p className="text-sm text-[#54656F] mt-0.5">
            Upload WebP/PNG stickers, organize categories, and manage live Firestore content.
          </p>
        </div>

        <button
          type="button"
          onClick={onLogout}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl border border-[#DCE4E0] bg-white hover:bg-[#F0F4F2] text-xs font-semibold text-[#111B21] transition-colors whitespace-nowrap shrink-0"
        >
          <LogOut className="w-3.5 h-3.5" />
          Lock &amp; Logout
        </button>
      </div>

      {/* Firebase Auth Gate Banner */}
      <div className="bg-white border border-[#E3E9E5] rounded-2xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#E7F6F0] text-[#008069] flex items-center justify-center shrink-0">
            <Database className="w-4 h-4" />
          </div>
          <div className="text-sm">
            <p className="font-semibold text-[#111B21]">
              {isFirebaseAdmin
                ? `Firestore connected as ${firebaseUser?.email}`
                : 'Connect Google Admin Account for Firestore writes'}
            </p>
            <p className="text-xs text-[#54656F] mt-0.5">
              {isFirebaseAdmin
                ? 'All creates, edits, and deletes sync live to Cloud Firestore.'
                : `Security rules require verified sign-in (${ADMIN_EMAIL}) to publish or edit database records.`}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {isFirebaseAdmin && usingStarterFallback && (
            <button
              type="button"
              onClick={handleSeedStarter}
              disabled={busy}
              className="px-3.5 py-2 bg-[#25D366] hover:bg-[#1FB858] text-[#111B21] text-xs font-semibold rounded-lg transition-colors whitespace-nowrap disabled:opacity-60"
            >
              Seed 9 Categories &amp; 6 Stickers
            </button>
          )}
          {firebaseUser ? (
            <button
              type="button"
              onClick={handleGoogleSignOut}
              className="px-3.5 py-2 border border-[#DCE4E0] text-[#54656F] hover:text-[#111B21] text-xs font-medium rounded-lg transition-colors whitespace-nowrap"
            >
              Sign Out Google
            </button>
          ) : (
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={busy}
              className="px-4 py-2 bg-[#008069] hover:bg-[#016B58] text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap disabled:opacity-60"
            >
              Sign in with Google
            </button>
          )}
        </div>
      </div>

      {notice && (
        <div
          role="status"
          className={`px-4 py-3 rounded-xl border text-sm flex items-center justify-between gap-3 ${
            notice.type === 'ok'
              ? 'bg-[#E7F6F0] border-[#B6E2D1] text-[#055846]'
              : 'bg-red-50 border-red-200 text-red-700'
          }`}
        >
          <span className="flex items-center gap-2">
            {notice.type === 'ok' && <Check className="w-4 h-4 shrink-0" />}
            {notice.text}
          </span>
          <button type="button" onClick={() => setNotice(null)} className="text-xs font-semibold underline shrink-0">
            Dismiss
          </button>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-[#E3E9E5]">
        {[
          { id: 'overview' as const, label: 'Overview', icon: LayoutDashboard },
          { id: 'stickers' as const, label: `Stickers (${stickers.length})`, icon: ImageIcon },
          { id: 'categories' as const, label: `Categories (${categories.length})`, icon: FolderKanban },
          { id: 'security' as const, label: 'Password & Security', icon: ShieldCheck },
        ].map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors ${
              tab === id
                ? 'border-[#008069] text-[#008069]'
                : 'border-transparent text-[#54656F] hover:text-[#111B21]'
            }`}
          >
            <Icon className="w-4 h-4" />
            {label}
          </button>
        ))}
      </div>

      {/* OVERVIEW TAB */}
      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Total Stickers', value: stickers.length },
              { label: 'Total Downloads', value: totalDownloads },
              { label: 'Published Live', value: publishedCount },
              { label: 'Trending Marked', value: trendingCount },
            ].map((kpi) => (
              <div key={kpi.label} className="bg-white border border-[#E3E9E5] rounded-2xl p-5">
                <p className="text-xs font-medium text-[#54656F]">{kpi.label}</p>
                <p className="font-display font-bold text-3xl text-[#111B21] tabular-nums mt-1">
                  {kpi.value.toLocaleString()}
                </p>
              </div>
            ))}
          </div>

          <div className="bg-white border border-[#E3E9E5] rounded-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E3E9E5] flex items-center justify-between">
              <h2 className="font-display font-bold text-lg text-[#111B21]">Popular Stickers</h2>
              <button
                type="button"
                onClick={() => {
                  setStickerForm(emptyStickerForm(categories[0]?.id || 'love'));
                  setShowStickerForm(true);
                  setTab('stickers');
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#008069] text-white text-xs font-semibold rounded-lg hover:bg-[#016B58]"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Sticker
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[#F9FBFA] text-[#54656F] text-xs">
                  <tr>
                    <th className="text-left font-medium px-6 py-3">Sticker</th>
                    <th className="text-left font-medium px-4 py-3">Category</th>
                    <th className="text-left font-medium px-4 py-3">Format</th>
                    <th className="text-right font-medium px-6 py-3">Downloads</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFF3F1]">
                  {popularStickers.map((s) => (
                    <tr key={s.id} className="hover:bg-[#F9FBFA]">
                      <td className="px-6 py-3">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-lg sticker-checkerboard border border-[#E3E9E5] p-1 shrink-0">
                            <StickerPreviewImage src={s.imageUrl} alt={s.name} />
                          </div>
                          <span className="font-medium text-[#111B21]">{s.name}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-[#54656F]">{s.categoryName}</td>
                      <td className="px-4 py-3 font-mono uppercase text-xs text-[#54656F]">{s.format}</td>
                      <td className="px-6 py-3 text-right font-mono font-semibold text-[#111B21] tabular-nums">
                        {s.downloadCount.toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* STICKERS TAB */}
      {tab === 'stickers' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-xl text-[#111B21]">Manage Stickers</h2>
            <button
              type="button"
              onClick={() => {
                setStickerForm(emptyStickerForm(categories[0]?.id || 'love'));
                setShowStickerForm((prev) => !prev);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#008069] hover:bg-[#016B58] text-white text-xs font-semibold rounded-xl transition-colors"
            >
              <Plus className="w-4 h-4" />
              {showStickerForm ? 'Close Form' : 'Add New Sticker'}
            </button>
          </div>

          {showStickerForm && (
            <form
              onSubmit={handleSaveSticker}
              className="bg-white border border-[#E3E9E5] rounded-2xl p-6 grid grid-cols-1 lg:grid-cols-12 gap-6"
            >
              {/* Upload & live transparent preview */}
              <div className="lg:col-span-4 space-y-3">
                <div className="aspect-square w-full rounded-2xl sticker-checkerboard border border-[#DCE4E0] p-6 flex items-center justify-center overflow-hidden">
                  {stickerForm.imageUrl ? (
                    <StickerPreviewImage src={stickerForm.imageUrl} alt={stickerForm.name || 'Preview'} />
                  ) : (
                    <div className="text-center text-[#667781] space-y-2">
                      <Upload className="w-8 h-8 mx-auto opacity-50" />
                      <p className="text-xs">Upload WebP or PNG to preview transparency</p>
                    </div>
                  )}
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/webp,image/png"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploadingImage}
                  className="w-full h-10 border border-[#008069] text-[#008069] hover:bg-[#E7F6F0] text-xs font-semibold rounded-xl inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
                >
                  <Upload className="w-3.5 h-3.5" />
                  {uploadingImage ? 'Uploading...' : stickerForm.imageUrl ? 'Replace Image File' : 'Upload WebP / PNG File'}
                </button>
                <label className="flex items-center gap-2 text-xs text-[#54656F] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={preferStorage}
                    onChange={(e) => setPreferStorage(e.target.checked)}
                    className="rounded accent-[#008069]"
                  />
                  Prefer Firebase Storage bucket when enabled
                </label>
                {stickerForm.imageUrl && (
                  <p className="text-[11px] font-mono text-[#667781]">
                    {stickerForm.format.toUpperCase()} · {stickerForm.width}×{stickerForm.height} · {formatBytes(stickerForm.fileSizeBytes)}
                  </p>
                )}
              </div>

              {/* Fields */}
              <div className="lg:col-span-8 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#111B21] mb-1">Sticker Name</label>
                    <input
                      type="text"
                      required
                      maxLength={FIELD_LIMITS.stickerNameMax}
                      value={stickerForm.name}
                      onChange={(e) => setStickerForm((p) => ({ ...p, name: e.target.value }))}
                      placeholder="e.g. Happy Pongal Wishes"
                      className="w-full h-10 px-3.5 bg-[#F6F8F7] border border-[#DCE4E0] rounded-xl text-sm focus:outline-none focus:border-[#008069] focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#111B21] mb-1">Category</label>
                    <select
                      value={stickerForm.categoryId}
                      onChange={(e) => setStickerForm((p) => ({ ...p, categoryId: e.target.value }))}
                      className="w-full h-10 px-3 bg-[#F6F8F7] border border-[#DCE4E0] rounded-xl text-sm focus:outline-none focus:border-[#008069] focus:bg-white"
                    >
                      {categories.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#111B21] mb-1">Description</label>
                  <textarea
                    rows={3}
                    maxLength={FIELD_LIMITS.stickerDescMax}
                    value={stickerForm.description}
                    onChange={(e) => setStickerForm((p) => ({ ...p, description: e.target.value }))}
                    placeholder="Short description shown on the Sticker Details page..."
                    className="w-full p-3.5 bg-[#F6F8F7] border border-[#DCE4E0] rounded-xl text-sm focus:outline-none focus:border-[#008069] focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#111B21] mb-1">Tags (comma-separated, max 8)</label>
                  <input
                    type="text"
                    value={stickerForm.tagsText}
                    onChange={(e) => setStickerForm((p) => ({ ...p, tagsText: e.target.value }))}
                    placeholder="tamil, funny, greeting"
                    className="w-full h-10 px-3.5 bg-[#F6F8F7] border border-[#DCE4E0] rounded-xl text-sm focus:outline-none focus:border-[#008069] focus:bg-white"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-6 pt-1">
                  <label className="inline-flex items-center gap-2 text-sm text-[#111B21] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={stickerForm.isTrending}
                      onChange={(e) => setStickerForm((p) => ({ ...p, isTrending: e.target.checked }))}
                      className="rounded accent-[#008069]"
                    />
                    Mark as Trending
                  </label>

                  <label className="inline-flex items-center gap-2 text-sm text-[#111B21] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={stickerForm.isPublished}
                      onChange={(e) => setStickerForm((p) => ({ ...p, isPublished: e.target.checked }))}
                      className="rounded accent-[#008069]"
                    />
                    Published (visible to users)
                  </label>
                </div>

                <div className="flex items-center gap-3 pt-2">
                  <button
                    type="submit"
                    disabled={busy || uploadingImage}
                    className="px-5 py-2.5 bg-[#008069] hover:bg-[#016B58] text-white text-sm font-semibold rounded-xl transition-colors disabled:opacity-60"
                  >
                    {busy ? 'Saving...' : stickerForm.id ? 'Update Sticker' : 'Publish Sticker'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowStickerForm(false);
                      setStickerForm(emptyStickerForm(categories[0]?.id || 'love'));
                    }}
                    className="px-4 py-2.5 border border-[#DCE4E0] text-sm font-medium text-[#54656F] rounded-xl hover:bg-[#F6F8F7]"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </form>
          )}

          {/* Stickers table */}
          <div className="bg-white border border-[#E3E9E5] rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[#F9FBFA] text-[#54656F] text-xs">
                  <tr>
                    <th className="text-left font-medium px-5 py-3">Sticker</th>
                    <th className="text-left font-medium px-4 py-3">Category</th>
                    <th className="text-left font-medium px-4 py-3">Status</th>
                    <th className="text-right font-medium px-4 py-3">Downloads</th>
                    <th className="text-right font-medium px-5 py-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFF3F1]">
                  {stickers.map((s) => (
                    <tr key={s.id} className="hover:bg-[#F9FBFA]">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <div className="w-11 h-11 rounded-lg sticker-checkerboard border border-[#E3E9E5] p-1 shrink-0">
                            <StickerPreviewImage src={s.imageUrl} alt={s.name} />
                          </div>
                          <div>
                            <p className="font-medium text-[#111B21]">{s.name}</p>
                            <p className="text-xs font-mono text-[#667781] uppercase">
                              {s.format} · {formatBytes(s.fileSizeBytes)}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-[#54656F]">{s.categoryName}</td>
                      <td className="px-4 py-3 text-xs text-[#54656F]">
                        {s.isPublished ? 'Published' : 'Draft'}
                        {s.isTrending ? ' · Trending' : ''}
                        {s.isStarterPreview ? ' · Starter' : ''}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-[#111B21]">
                        {s.downloadCount.toLocaleString()}
                      </td>
                      <td className="px-5 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleEditSticker(s)}
                            aria-label={`Edit ${s.name}`}
                            className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-[#54656F] hover:text-[#008069] hover:bg-[#E7F6F0]"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteSticker(s)}
                            aria-label={`Delete ${s.name}`}
                            className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-[#54656F] hover:text-red-600 hover:bg-red-50"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* CATEGORIES TAB */}
      {tab === 'categories' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form onSubmit={handleSaveCategory} className="lg:col-span-5 bg-white border border-[#E3E9E5] rounded-2xl p-6 space-y-4">
            <h2 className="font-display font-bold text-lg text-[#111B21]">
              {catEditId ? 'Edit Category' : 'Add Category'}
            </h2>
            <div className="grid grid-cols-4 gap-3">
              <div className="col-span-3">
                <label className="block text-xs font-semibold text-[#111B21] mb-1">Name</label>
                <input
                  type="text"
                  required
                  maxLength={FIELD_LIMITS.categoryNameMax}
                  value={catName}
                  onChange={(e) => {
                    setCatName(e.target.value);
                    if (!catEditId) setCatSlug(slugifyId(e.target.value));
                  }}
                  placeholder="Tamil Memes"
                  className="w-full h-10 px-3 bg-[#F6F8F7] border border-[#DCE4E0] rounded-xl text-sm focus:outline-none focus:border-[#008069] focus:bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#111B21] mb-1">Symbol</label>
                <input
                  type="text"
                  maxLength={FIELD_LIMITS.categoryEmojiMax}
                  value={catEmoji}
                  onChange={(e) => setCatEmoji(e.target.value)}
                  placeholder="🔥"
                  className="w-full h-10 px-3 bg-[#F6F8F7] border border-[#DCE4E0] rounded-xl text-sm text-center focus:outline-none focus:border-[#008069] focus:bg-white"
                />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-2">
                <label className="block text-xs font-semibold text-[#111B21] mb-1">Slug</label>
                <input
                  type="text"
                  required
                  value={catSlug}
                  onChange={(e) => setCatSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                  placeholder="tamil-memes"
                  className="w-full h-10 px-3 bg-[#F6F8F7] border border-[#DCE4E0] rounded-xl text-sm font-mono focus:outline-none focus:border-[#008069] focus:bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#111B21] mb-1">Order</label>
                <input
                  type="number"
                  min={0}
                  max={1000}
                  value={catOrder}
                  onChange={(e) => setCatOrder(Number(e.target.value))}
                  className="w-full h-10 px-3 bg-[#F6F8F7] border border-[#DCE4E0] rounded-xl text-sm font-mono focus:outline-none focus:border-[#008069] focus:bg-white"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#111B21] mb-1">Description</label>
              <textarea
                rows={2}
                maxLength={FIELD_LIMITS.categoryDescMax}
                value={catDesc}
                onChange={(e) => setCatDesc(e.target.value)}
                placeholder="Short category summary..."
                className="w-full p-3 bg-[#F6F8F7] border border-[#DCE4E0] rounded-xl text-sm focus:outline-none focus:border-[#008069] focus:bg-white"
              />
            </div>
            <div className="flex items-center gap-2">
              <button
                type="submit"
                disabled={busy}
                className="px-4 py-2 bg-[#008069] hover:bg-[#016B58] text-white text-sm font-semibold rounded-xl disabled:opacity-60"
              >
                {catEditId ? 'Update Category' : 'Create Category'}
              </button>
              {catEditId && (
                <button
                  type="button"
                  onClick={() => {
                    setCatEditId(null);
                    setCatName('');
                    setCatSlug('');
                    setCatEmoji('');
                    setCatDesc('');
                  }}
                  className="px-3 py-2 border border-[#DCE4E0] text-sm text-[#54656F] rounded-xl"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>

          <div className="lg:col-span-7 bg-white border border-[#E3E9E5] rounded-2xl overflow-hidden">
            <ul className="divide-y divide-[#EFF3F1]">
              {categories.map((cat) => (
                <li key={cat.id} className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-[#F9FBFA]">
                  <div className="min-w-0">
                    <p className="font-medium text-sm text-[#111B21]">
                      {cat.emoji ? `${cat.emoji} ` : ''}
                      {cat.name}
                    </p>
                    <p className="text-xs text-[#667781] truncate">
                      {cat.slug} · Order {cat.sortOrder}
                    </p>
                  </div>
                  <div className="inline-flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setCatEditId(cat.id);
                        setCatName(cat.name);
                        setCatSlug(cat.slug);
                        setCatEmoji(cat.emoji || '');
                        setCatDesc(cat.description);
                        setCatOrder(cat.sortOrder);
                      }}
                      aria-label={`Edit ${cat.name}`}
                      className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-[#54656F] hover:text-[#008069] hover:bg-[#E7F6F0]"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteCategory(cat)}
                      aria-label={`Delete ${cat.name}`}
                      className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-[#54656F] hover:text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* SECURITY TAB */}
      {tab === 'security' && (
        <div className="max-w-lg bg-white border border-[#E3E9E5] rounded-2xl p-6 space-y-5">
          <div>
            <h2 className="font-display font-bold text-lg text-[#111B21]">Change Admin Password</h2>
            <p className="text-xs text-[#54656F] mt-1">
              Passwords are hashed with scrypt on the server and never stored in browser code or Firestore.
            </p>
          </div>

          {envOverride ? (
            <p className="text-sm text-[#3B4A54] bg-[#F6F8F7] border border-[#DCE4E0] rounded-xl p-4">
              Your admin password is managed via the <code className="font-mono text-xs">ADMIN_PASSWORD</code> environment secret. Update it inside Settings → Secrets to change it.
            </p>
          ) : (
            <form onSubmit={handleChangePassword} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#111B21] mb-1">Current Password</label>
                <div className="relative">
                  <input
                    type={showPw ? 'text' : 'password'}
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="w-full h-10 pl-3.5 pr-10 bg-[#F6F8F7] border border-[#DCE4E0] rounded-xl text-sm focus:outline-none focus:border-[#008069] focus:bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw((p) => !p)}
                    aria-label={showPw ? 'Hide passwords' : 'Show passwords'}
                    className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 flex items-center justify-center text-[#54656F]"
                  >
                    {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#111B21] mb-1">New Password</label>
                <input
                  type={showPw ? 'text' : 'password'}
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full h-10 px-3.5 bg-[#F6F8F7] border border-[#DCE4E0] rounded-xl text-sm focus:outline-none focus:border-[#008069] focus:bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#111B21] mb-1">Confirm New Password</label>
                <input
                  type={showPw ? 'text' : 'password'}
                  required
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  className="w-full h-10 px-3.5 bg-[#F6F8F7] border border-[#DCE4E0] rounded-xl text-sm focus:outline-none focus:border-[#008069] focus:bg-white"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="px-5 py-2.5 bg-[#008069] hover:bg-[#016B58] text-white text-sm font-semibold rounded-xl transition-colors disabled:opacity-60"
              >
                {busy ? 'Updating...' : 'Update Password'}
              </button>
            </form>
          )}
        </div>
      )}
    </div>
  );
};
