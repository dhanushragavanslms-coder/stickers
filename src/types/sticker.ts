export type StickerFormat = 'webp' | 'png';

export type AppPage =
  | 'home'
  | 'all'
  | 'categories'
  | 'trending'
  | 'details'
  | 'admin-login'
  | 'admin-dashboard'
  | 'guide'
  | 'about'
  | 'contact'
  | 'privacy'
  | 'setup';

export interface CategoryRecord {
  id: string;
  name: string;
  slug: string;
  description: string;
  emoji?: string;
  sortOrder: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface StickerRecord {
  id: string;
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
  downloadCount: number;
  tags?: string[];
  ownerId: string;
  isStarterPreview?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export const FIELD_LIMITS = {
  categoryNameMax: 50,
  categorySlugMax: 50,
  categoryDescMax: 240,
  categoryEmojiMax: 16,
  stickerNameMax: 80,
  stickerDescMax: 500,
  stickerUrlMax: 1000,
  stickerTagsMax: 8,
  maxFileSizeBytes: 5 * 1024 * 1024,
  idPattern: /^[a-zA-Z0-9_-]+$/,
  slugPattern: /^[a-z0-9-]+$/,
} as const;

export const ADMIN_EMAIL = 'dhanushragavan79@gmail.com';
