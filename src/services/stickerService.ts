import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  increment,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { ref as storageRef, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage';
import { auth, db, storage } from '../firebase/config';
import { handleFirestoreError, OperationType } from '../firebase/errors';
import { STARTER_CATEGORIES, STARTER_STICKERS } from '../data/starterPack';
import { CategoryRecord, FIELD_LIMITS, StickerFormat, StickerRecord } from '../types/sticker';
import { renderStickerToBlob } from '../utils/stickerMedia';
import { uploadStickerFileToServer } from './adminAuthService';

const CATEGORIES_COL = 'categories';
const STICKERS_COL = 'stickers';
const APP_META_COL = 'app_meta';

export function slugifyId(raw: string): string {
  return (
    raw
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || `item-${Date.now()}`
  );
}

export function validateStickerInput(input: {
  name: string;
  description: string;
  categoryId: string;
  imageUrl: string;
  format: StickerFormat;
  fileSizeBytes: number;
  width: number;
  height: number;
  tags: string[];
}): string | null {
  if (!input.name.trim() || input.name.trim().length > FIELD_LIMITS.stickerNameMax) {
    return `Sticker name must be 1–${FIELD_LIMITS.stickerNameMax} characters.`;
  }
  if (input.description.length > FIELD_LIMITS.stickerDescMax) {
    return `Description must be ${FIELD_LIMITS.stickerDescMax} characters or fewer.`;
  }
  if (!FIELD_LIMITS.idPattern.test(input.categoryId)) {
    return 'Please select a valid category.';
  }
  if (
    !input.imageUrl ||
    !(
      input.imageUrl.startsWith('https://') ||
      input.imageUrl.startsWith('/api/uploads/') ||
      input.imageUrl.startsWith('/src/assets/images/')
    )
  ) {
    return 'Please upload a valid WebP or PNG sticker image.';
  }
  if (input.fileSizeBytes > FIELD_LIMITS.maxFileSizeBytes) {
    return 'Sticker image must be 5 MB or smaller.';
  }
  if (input.tags.length > FIELD_LIMITS.stickerTagsMax) {
    return `Use at most ${FIELD_LIMITS.stickerTagsMax} tags.`;
  }
  return null;
}

export async function listCategories(): Promise<CategoryRecord[]> {
  try {
    const q = query(
      collection(db, CATEGORIES_COL),
      where('sortOrder', '>=', 0),
      orderBy('sortOrder', 'asc'),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<CategoryRecord, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, CATEGORIES_COL);
  }
}

export async function listPublishedStickers(): Promise<StickerRecord[]> {
  try {
    const q = query(
      collection(db, STICKERS_COL),
      where('isPublished', '==', true),
      limit(100)
    );
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<StickerRecord, 'id'>),
    }));
    items.sort((a, b) => (b.downloadCount || 0) - (a.downloadCount || 0));
    return items;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, STICKERS_COL);
  }
}

export async function listAllStickersForAdmin(): Promise<StickerRecord[]> {
  try {
    const q = query(collection(db, STICKERS_COL), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<StickerRecord, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, STICKERS_COL);
  }
}

export async function incrementStickerDownload(sticker: StickerRecord): Promise<void> {
  if (sticker.isStarterPreview || !sticker.isPublished) return;
  try {
    await updateDoc(doc(db, STICKERS_COL, sticker.id), {
      downloadCount: increment(1),
    });
  } catch (error) {
    console.warn('Could not increment download count:', error);
  }
}

export async function saveCategory(
  payload: { id?: string; name: string; slug: string; description: string; emoji?: string; sortOrder: number },
  isUpdate: boolean
): Promise<CategoryRecord> {
  const id = payload.id || slugifyId(payload.slug || payload.name);
  const cleanSlug = slugifyId(payload.slug || payload.name).slice(0, FIELD_LIMITS.categorySlugMax);
  const docRef = doc(db, CATEGORIES_COL, id);

  try {
    if (isUpdate) {
      await updateDoc(docRef, {
        name: payload.name.trim().slice(0, FIELD_LIMITS.categoryNameMax),
        slug: cleanSlug,
        description: payload.description.trim().slice(0, FIELD_LIMITS.categoryDescMax),
        emoji: (payload.emoji || '').trim().slice(0, FIELD_LIMITS.categoryEmojiMax),
        sortOrder: Math.max(0, Math.min(1000, Math.round(payload.sortOrder))),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(docRef, {
        name: payload.name.trim().slice(0, FIELD_LIMITS.categoryNameMax),
        slug: cleanSlug,
        description: payload.description.trim().slice(0, FIELD_LIMITS.categoryDescMax),
        emoji: (payload.emoji || '').trim().slice(0, FIELD_LIMITS.categoryEmojiMax),
        sortOrder: Math.max(0, Math.min(1000, Math.round(payload.sortOrder))),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return {
      id,
      name: payload.name.trim(),
      slug: cleanSlug,
      description: payload.description.trim(),
      emoji: payload.emoji || '',
      sortOrder: payload.sortOrder,
    };
  } catch (error) {
    handleFirestoreError(error, isUpdate ? OperationType.UPDATE : OperationType.CREATE, `${CATEGORIES_COL}/${id}`);
  }
}

export async function removeCategory(categoryId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, CATEGORIES_COL, categoryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${CATEGORIES_COL}/${categoryId}`);
  }
}

export async function uploadStickerAsset(
  file: File,
  adminToken: string,
  preferFirebaseStorage: boolean
): Promise<{
  url: string;
  storagePath: string;
  format: StickerFormat;
  fileSizeBytes: number;
  width: number;
  height: number;
}> {
  if (file.type !== 'image/webp' && file.type !== 'image/png') {
    throw new Error('Only WebP (.webp) and PNG (.png) sticker images are allowed.');
  }
  if (file.size <= 0 || file.size > FIELD_LIMITS.maxFileSizeBytes) {
    throw new Error('Image size must be between 1 byte and 5 MB.');
  }

  const format: StickerFormat = file.type === 'image/png' ? 'png' : 'webp';
  const dimensions = await measureImageDimensions(file);

  if (preferFirebaseStorage && auth.currentUser) {
    try {
      const storagePath = `stickers/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${format}`;
      const fileRef = storageRef(storage, storagePath);
      await uploadBytes(fileRef, file, { contentType: file.type });
      const url = await getDownloadURL(fileRef);
      return {
        url,
        storagePath,
        format,
        fileSizeBytes: file.size,
        width: dimensions.width,
        height: dimensions.height,
      };
    } catch (err) {
      console.warn('Firebase Storage unavailable, storing via validated app upload endpoint:', err);
    }
  }

  const uploaded = await uploadStickerFileToServer(adminToken, file, file.type);
  return {
    ...uploaded,
    width: dimensions.width,
    height: dimensions.height,
  };
}

function measureImageDimensions(file: File): Promise<{ width: number; height: number }> {
  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const width = Math.max(64, Math.min(2048, img.naturalWidth || 512));
      const height = Math.max(64, Math.min(2048, img.naturalHeight || 512));
      URL.revokeObjectURL(objectUrl);
      resolve({ width, height });
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve({ width: 512, height: 512 });
    };
    img.src = objectUrl;
  });
}

export async function createSticker(data: {
  name: string;
  description: string;
  categoryId: string;
  categoryName: string;
  imageUrl: string;
  storagePath?: string;
  format: StickerFormat;
  fileSizeBytes: number;
  width: number;
  height: number;
  isTrending: boolean;
  isPublished: boolean;
  tags: string[];
}): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('Please sign in with your verified Google admin account to save to Firestore.');
  }
  const cleanTags = data.tags
    .map((t) => t.trim().slice(0, 24))
    .filter(Boolean)
    .slice(0, FIELD_LIMITS.stickerTagsMax);

  const validationError = validateStickerInput({ ...data, tags: cleanTags });
  if (validationError) throw new Error(validationError);

  const id = `${slugifyId(data.name)}-${Date.now().toString(36).slice(-5)}`;
  const docRef = doc(db, STICKERS_COL, id);

  try {
    await setDoc(docRef, {
      name: data.name.trim().slice(0, FIELD_LIMITS.stickerNameMax),
      description: data.description.trim().slice(0, FIELD_LIMITS.stickerDescMax),
      categoryId: data.categoryId,
      categoryName: data.categoryName.trim().slice(0, FIELD_LIMITS.categoryNameMax),
      imageUrl: data.imageUrl,
      storagePath: (data.storagePath || '').slice(0, 300),
      format: data.format,
      fileSizeBytes: Math.round(data.fileSizeBytes),
      width: Math.max(64, Math.min(2048, Math.round(data.width))),
      height: Math.max(64, Math.min(2048, Math.round(data.height))),
      isTrending: Boolean(data.isTrending),
      isPublished: Boolean(data.isPublished),
      downloadCount: 0,
      tags: cleanTags,
      ownerId: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `${STICKERS_COL}/${id}`);
  }
}

export async function updateSticker(
  stickerId: string,
  data: {
    name: string;
    description: string;
    categoryId: string;
    categoryName: string;
    imageUrl: string;
    storagePath?: string;
    format: StickerFormat;
    fileSizeBytes: number;
    width: number;
    height: number;
    isTrending: boolean;
    isPublished: boolean;
    tags: string[];
  }
): Promise<void> {
  const cleanTags = data.tags
    .map((t) => t.trim().slice(0, 24))
    .filter(Boolean)
    .slice(0, FIELD_LIMITS.stickerTagsMax);

  const validationError = validateStickerInput({ ...data, tags: cleanTags });
  if (validationError) throw new Error(validationError);

  try {
    await updateDoc(doc(db, STICKERS_COL, stickerId), {
      name: data.name.trim().slice(0, FIELD_LIMITS.stickerNameMax),
      description: data.description.trim().slice(0, FIELD_LIMITS.stickerDescMax),
      categoryId: data.categoryId,
      categoryName: data.categoryName.trim().slice(0, FIELD_LIMITS.categoryNameMax),
      imageUrl: data.imageUrl,
      storagePath: (data.storagePath || '').slice(0, 300),
      format: data.format,
      fileSizeBytes: Math.round(data.fileSizeBytes),
      width: Math.max(64, Math.min(2048, Math.round(data.width))),
      height: Math.max(64, Math.min(2048, Math.round(data.height))),
      isTrending: Boolean(data.isTrending),
      isPublished: Boolean(data.isPublished),
      tags: cleanTags,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${STICKERS_COL}/${stickerId}`);
  }
}

export async function removeSticker(sticker: StickerRecord, adminToken: string): Promise<void> {
  try {
    await deleteDoc(doc(db, STICKERS_COL, sticker.id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${STICKERS_COL}/${sticker.id}`);
  }

  if (sticker.storagePath?.startsWith('local:')) {
    const fileName = sticker.storagePath.slice('local:'.length);
    await fetch(`/api/admin/upload/${encodeURIComponent(fileName)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    }).catch(() => {});
  } else if (sticker.storagePath?.startsWith('stickers/')) {
    await deleteObject(storageRef(storage, sticker.storagePath)).catch(() => {});
  }
}

/**
 * Explicit one-time admin action to seed the 9 categories and 6 generated starter
 * stickers into Cloud Firestore (uploading transparent WebP/PNG blobs as well).
 */
export async function seedStarterPackToFirestore(adminToken: string): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('Please sign in with your verified Google admin account first.');
  }

  const batch = writeBatch(db);
  for (const cat of STARTER_CATEGORIES) {
    batch.set(doc(db, CATEGORIES_COL, cat.id), {
      name: cat.name,
      slug: cat.slug,
      description: cat.description,
      emoji: cat.emoji || '',
      sortOrder: cat.sortOrder,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }
  await batch.commit();

  for (const item of STARTER_STICKERS) {
    const stickerRef = doc(db, STICKERS_COL, item.id);
    let imageUrl = item.imageUrl;
    let storagePath = '';
    let fileSizeBytes = item.fileSizeBytes;
    const format: StickerFormat = item.format;

    try {
      const blob = await renderStickerToBlob(item.imageUrl, format, 512, true);
      const uploaded = await uploadStickerFileToServer(
        adminToken,
        blob,
        format === 'png' ? 'image/png' : 'image/webp'
      );
      imageUrl = uploaded.url;
      storagePath = uploaded.storagePath;
      fileSizeBytes = uploaded.fileSizeBytes;
    } catch {
      // Keep bundled starter image path if upload skipped
    }

    await setDoc(stickerRef, {
      name: item.name,
      description: item.description,
      categoryId: item.categoryId,
      categoryName: item.categoryName,
      imageUrl,
      storagePath,
      format,
      fileSizeBytes,
      width: 512,
      height: 512,
      isTrending: item.isTrending,
      isPublished: true,
      downloadCount: 0,
      tags: item.tags || [],
      ownerId: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  await setDoc(doc(db, APP_META_COL, 'seed_state'), {
    starterSeeded: true,
    updatedAt: serverTimestamp(),
  });
}
