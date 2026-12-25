import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  type User
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDoc,
  getDocs,
  getDocFromServer,
  setDoc,
  updateDoc,
  deleteDoc,
  deleteField,
  collection,
  query,
  where,
  orderBy,
  limit,
  serverTimestamp,
  writeBatch
} from 'firebase/firestore';
import { getStorage, ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import firebaseConfig from './firebase-applet-config.json';
import {
  Category,
  Coupon,
  Order,
  OrderItem,
  OrderStatus,
  Product,
  Review,
  SavedAddress,
  Slide,
  StoreConfig,
  UserProfile
} from './types';

// Initialize Firebase App, named Firestore database, Auth, and Storage
const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const storage = getStorage(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export const BOOTSTRAPPED_ADMIN_EMAIL = 'tayebkjl@gmail.com';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write'
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email
        })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
      return false;
    }
    // Permission denied still confirms the server is reachable.
    return true;
  }
}

export function makeSafeId(prefix: string): string {
  const cleanPrefix = prefix.replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 20) || 'doc';
  const rand = Math.random().toString(36).slice(2, 10);
  return `${cleanPrefix}_${Date.now()}_${rand}`.slice(0, 128);
}

function clampStr(val: string | undefined | null, maxLen: number): string {
  return (val || '').trim().slice(0, maxLen);
}

function clampNum(val: number, min: number, max: number): number {
  const n = Number.isFinite(val) ? val : min;
  return Math.min(max, Math.max(min, n));
}

// ---------- Image Upload & Media Cache (Storage First -> /media Fallback) ----------
const MEDIA_PREFIX = 'media:';
const MAX_MEDIA_DATA_URL_LEN = 350000;
const MAX_MEDIA_BYTES = 260000;
const IDB_NAME = 'sg_media_cache_v1';
const IDB_STORE = 'images';

const memoryMediaCache = new Map<string, string>();
const inflightMediaRequests = new Map<string, Promise<string | null>>();
let storageFallbackActive = false;

export function isMediaReference(src?: string | null): boolean {
  return Boolean(src && src.startsWith(MEDIA_PREFIX));
}

function openMediaDb(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    try {
      if (typeof indexedDB === 'undefined') {
        resolve(null);
        return;
      }
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const database = req.result;
        if (!database.objectStoreNames.contains(IDB_STORE)) {
          database.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbGetMedia(id: string): Promise<string | null> {
  const database = await openMediaDb();
  if (!database) return null;
  return new Promise((resolve) => {
    try {
      const tx = database.transaction(IDB_STORE, 'readonly');
      const store = tx.objectStore(IDB_STORE);
      const req = store.get(id);
      req.onsuccess = () => resolve(typeof req.result === 'string' ? req.result : null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbSetMedia(id: string, dataUrl: string): Promise<void> {
  const database = await openMediaDb();
  if (!database) return;
  return new Promise((resolve) => {
    try {
      const tx = database.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(dataUrl, id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export function getCachedMediaSrc(src?: string | null): string | null {
  if (!src) return null;
  if (!isMediaReference(src)) return src;
  const id = src.slice(MEDIA_PREFIX.length);
  return memoryMediaCache.get(id) || null;
}

export async function resolveMediaSrc(src?: string | null): Promise<string | null> {
  if (!src) return null;
  if (!isMediaReference(src)) return src;
  const id = src.slice(MEDIA_PREFIX.length).trim();
  if (!id) return null;

  const mem = memoryMediaCache.get(id);
  if (mem) return mem;

  const inflight = inflightMediaRequests.get(id);
  if (inflight) return inflight;

  const promise = (async (): Promise<string | null> => {
    const cached = await idbGetMedia(id);
    if (cached) {
      memoryMediaCache.set(id, cached);
      return cached;
    }
    try {
      const snap = await getDoc(doc(db, 'media', id));
      if (!snap.exists()) return null;
      const dataUrl = snap.data()?.dataUrl;
      if (typeof dataUrl === 'string' && dataUrl.startsWith('data:image/')) {
        memoryMediaCache.set(id, dataUrl);
        await idbSetMedia(id, dataUrl);
        return dataUrl;
      }
      return null;
    } catch {
      return null;
    } finally {
      inflightMediaRequests.delete(id);
    }
  })();

  inflightMediaRequests.set(id, promise);
  return promise;
}

function loadHtmlImage(file: File): Promise<{ img: HTMLImageElement; cleanup: () => void }> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => resolve({ img, cleanup: () => URL.revokeObjectURL(objectUrl) });
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('IMAGE_LOAD_ERROR'));
    };
    img.src = objectUrl;
  });
}

function canvasToBlob(canvas: HTMLCanvasElement, mime: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mime, quality);
  });
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('READ_ERROR'));
    reader.readAsDataURL(blob);
  });
}

async function compressImageAdaptive(
  file: File,
  folder: 'products' | 'slides',
  strictLimit: boolean
): Promise<{ blob: Blob; contentType: 'image/webp' | 'image/jpeg'; dataUrl?: string }> {
  const { img, cleanup } = await loadHtmlImage(file);
  try {
    const dimSteps =
      folder === 'slides'
        ? strictLimit
          ? [1000, 820, 680, 560]
          : [1400]
        : strictLimit
          ? [640, 520, 420]
          : [900];
    const qualitySteps = strictLimit ? [0.78, 0.64, 0.5, 0.38] : [0.82];

    const mimeCandidates: ('image/webp' | 'image/jpeg')[] = ['image/webp', 'image/jpeg'];
    let lastBlob: Blob | null = null;
    let lastType: 'image/webp' | 'image/jpeg' = 'image/jpeg';

    for (const mime of mimeCandidates) {
      for (const maxDim of dimSteps) {
        let width = img.naturalWidth || img.width;
        let height = img.naturalHeight || img.height;
        if (width > maxDim || height > maxDim) {
          if (width >= height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, width);
        canvas.height = Math.max(1, height);
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('CANVAS_ERROR');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

        for (const q of qualitySteps) {
          const blob = await canvasToBlob(canvas, mime, q);
          if (!blob) continue;
          // Some browsers silently fall back to PNG for webp; accept only matching types
          if (blob.type !== mime) continue;
          lastBlob = blob;
          lastType = mime;

          if (!strictLimit) {
            return { blob, contentType: mime };
          }
          if (blob.size <= MAX_MEDIA_BYTES) {
            const dataUrl = await blobToDataUrl(blob);
            if (dataUrl.length <= MAX_MEDIA_DATA_URL_LEN && dataUrl.startsWith(`data:${mime};base64,`)) {
              return { blob, contentType: mime, dataUrl };
            }
          }
        }
      }
      if (!strictLimit && lastBlob) {
        return { blob: lastBlob, contentType: lastType };
      }
    }

    if (strictLimit) {
      throw new Error('IMAGE_TOO_COMPLEX');
    }
    if (!lastBlob) throw new Error('COMPRESS_ERROR');
    return { blob: lastBlob, contentType: lastType };
  } finally {
    cleanup();
  }
}

export async function uploadStoreImage(
  file: File,
  folder: 'products' | 'slides'
): Promise<{ url: string; mode: 'storage' | 'firestore' }> {
  if (!file.type.startsWith('image/')) {
    throw new Error('INVALID_FILE_TYPE');
  }
  if (file.size > 8 * 1024 * 1024) {
    throw new Error('FILE_TOO_LARGE');
  }

  // 1. Try Firebase Storage first (automatically activates after upgrading Firebase)
  if (!storageFallbackActive) {
    try {
      const storageImg = await compressImageAdaptive(file, folder, false);
      const ext = storageImg.contentType === 'image/webp' ? 'webp' : 'jpg';
      const safeBase =
        file.name
          .replace(/\.[^/.]+$/, '')
          .replace(/[^a-zA-Z0-9_\-]/g, '_')
          .slice(0, 40) || 'image';
      const filePath = `${folder}/${Date.now()}_${safeBase}.${ext}`;
      const storageRef = ref(storage, filePath);

      const uploadPromise = (async () => {
        await uploadBytes(storageRef, storageImg.blob, { contentType: storageImg.contentType });
        return getDownloadURL(storageRef);
      })();

      const timeoutPromise = new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('STORAGE_TIMEOUT')), 4500)
      );

      const downloadUrl = await Promise.race([uploadPromise, timeoutPromise]);
      return { url: downloadUrl, mode: 'storage' };
    } catch {
      // Starter Tier / IAM unavailable: remember for this session so next uploads are instant
      storageFallbackActive = true;
    }
  }

  // 2. Resilient free fallback: store heavily compressed image in immutable /media/{id}
  const compact = await compressImageAdaptive(file, folder, true);
  if (!compact.dataUrl) {
    throw new Error('COMPRESS_ERROR');
  }
  const mediaId = makeSafeId(folder === 'slides' ? 'mslide' : 'mprod');
  const path = `media/${mediaId}`;
  try {
    await setDoc(doc(db, 'media', mediaId), {
      folder,
      contentType: compact.contentType,
      dataUrl: compact.dataUrl,
      sizeBytes: compact.blob.size,
      createdAt: serverTimestamp()
    });
    memoryMediaCache.set(mediaId, compact.dataUrl);
    await idbSetMedia(mediaId, compact.dataUrl);
    return { url: `${MEDIA_PREFIX}${mediaId}`, mode: 'firestore' };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// ---------- Auth Helpers ----------
export async function signInWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

export async function checkIsAdminUser(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) return false;
  if (user.email === BOOTSTRAPPED_ADMIN_EMAIL) return true;
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists();
  } catch {
    return false;
  }
}

// ---------- User Profile & Addresses (Master Gate Subcollection) ----------
export async function ensureUserProfile(authUser: User): Promise<UserProfile> {
  const path = `users/${authUser.uid}`;
  try {
    const userRef = doc(db, 'users', authUser.uid);
    const snap = await getDoc(userRef);

    let profileData: Omit<UserProfile, 'addresses'>;

    if (!snap.exists()) {
      const initialName = clampStr(authUser.displayName || authUser.email?.split('@')[0] || 'গ্রাহক', 100);
      const initialEmail = clampStr(authUser.email || '', 160);
      const payload: Record<string, unknown> = {
        uid: authUser.uid,
        email: initialEmail,
        name: initialName,
        phone: '',
        marketingOptIn: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      };
      if (authUser.photoURL) {
        payload.photoURL = clampStr(authUser.photoURL, 1000);
      }
      await setDoc(userRef, payload);
      profileData = {
        id: authUser.uid,
        uid: authUser.uid,
        email: initialEmail,
        name: initialName,
        phone: '',
        photoURL: authUser.photoURL || undefined,
        marketingOptIn: true
      };
    } else {
      const d = snap.data();
      profileData = {
        id: authUser.uid,
        uid: authUser.uid,
        email: d.email || authUser.email || '',
        name: d.name || authUser.displayName || 'গ্রাহক',
        phone: d.phone || '',
        photoURL: d.photoURL || authUser.photoURL || undefined,
        marketingOptIn: d.marketingOptIn !== false
      };
    }

    const addresses = await fetchUserAddresses(authUser.uid);
    return { ...profileData, addresses };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserProfileInfo(
  uid: string,
  updates: { name: string; phone: string; marketingOptIn?: boolean }
): Promise<void> {
  const path = `users/${uid}`;
  try {
    const userRef = doc(db, 'users', uid);
    const payload: Record<string, unknown> = {
      name: clampStr(updates.name, 100),
      phone: clampStr(updates.phone, 20),
      updatedAt: serverTimestamp()
    };
    if (updates.marketingOptIn !== undefined) {
      payload.marketingOptIn = Boolean(updates.marketingOptIn);
    }
    await updateDoc(userRef, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchAllUsersAdmin(): Promise<UserProfile[]> {
  const path = 'users';
  try {
    const q = query(collection(db, path), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        uid: String(data.uid || d.id),
        email: String(data.email || ''),
        name: String(data.name || 'গ্রাহক'),
        phone: String(data.phone || ''),
        photoURL: data.photoURL ? String(data.photoURL) : undefined,
        marketingOptIn: data.marketingOptIn !== false,
        addresses: []
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchUserAddresses(uid: string): Promise<SavedAddress[]> {
  const path = `users/${uid}/addresses`;
  try {
    const q = query(collection(db, 'users', uid, 'addresses'), limit(25));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        label: String(data.label || 'বাসা'),
        address: String(data.address || ''),
        isDefault: Boolean(data.isDefault)
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addUserAddress(
  uid: string,
  input: { label: string; address: string; isDefault: boolean }
): Promise<SavedAddress> {
  const addressId = makeSafeId('addr');
  const path = `users/${uid}/addresses/${addressId}`;
  try {
    const cleanLabel = clampStr(input.label || 'বাসা', 40);
    const cleanAddress = clampStr(input.address, 300);
    await setDoc(doc(db, 'users', uid, 'addresses', addressId), {
      label: cleanLabel,
      address: cleanAddress,
      isDefault: Boolean(input.isDefault),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
    return {
      id: addressId,
      label: cleanLabel,
      address: cleanAddress,
      isDefault: Boolean(input.isDefault)
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function setDefaultUserAddress(
  uid: string,
  targetId: string,
  currentAddresses: SavedAddress[]
): Promise<SavedAddress[]> {
  const path = `users/${uid}/addresses`;
  try {
    const batch = writeBatch(db);
    const updated = currentAddresses.map((addr) => {
      const shouldBeDefault = addr.id === targetId;
      if (addr.isDefault !== shouldBeDefault) {
        batch.update(doc(db, 'users', uid, 'addresses', addr.id), {
          isDefault: shouldBeDefault,
          updatedAt: serverTimestamp()
        });
      }
      return { ...addr, isDefault: shouldBeDefault };
    });
    await batch.commit();
    return updated;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteUserAddress(uid: string, addressId: string): Promise<void> {
  const path = `users/${uid}/addresses/${addressId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'addresses', addressId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------- Storefront Catalog ----------
export async function fetchProducts(): Promise<Product[]> {
  const path = 'products';
  try {
    const q = query(collection(db, path), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        name: String(data.name || ''),
        price: Number(data.price || 0),
        originalPrice: data.originalPrice !== undefined ? Number(data.originalPrice) : undefined,
        unit: String(data.unit || 'কেজি'),
        category: data.category as Category,
        image: String(data.image || ''),
        description: String(data.description || ''),
        stock: Number(data.stock || 0),
        isOffer: Boolean(data.isOffer)
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveProductDoc(
  input: Omit<Product, 'id'>,
  editingId?: string | null
): Promise<string> {
  const cleanEditingId = editingId
    ? editingId.replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 128)
    : null;
  const productId = cleanEditingId || makeSafeId('prod');
  const path = `products/${productId}`;
  try {
    const price = clampNum(input.price, 0, 1000000);
    const originalPrice =
      input.originalPrice !== undefined && input.originalPrice > 0
        ? clampNum(input.originalPrice, 0, 1000000)
        : undefined;
    const isOffer = Boolean(originalPrice && originalPrice > price);

    const safePayload: Record<string, unknown> = {
      name: clampStr(input.name, 120) || 'পণ্য',
      price,
      unit: clampStr(input.unit || 'কেজি', 30) || 'কেজি',
      category: input.category,
      image: clampStr(input.image, 2000),
      description: clampStr(input.description, 600),
      stock: clampNum(Math.round(input.stock), 0, 100000),
      isOffer,
      updatedAt: serverTimestamp()
    };
    if (originalPrice !== undefined) {
      safePayload.originalPrice = originalPrice;
    }

    const productRef = doc(db, 'products', productId);
    if (cleanEditingId) {
      const existingSnap = await getDoc(productRef);
      if (existingSnap.exists()) {
        if (originalPrice === undefined && 'originalPrice' in existingSnap.data()) {
          safePayload.originalPrice = deleteField();
        }
        await updateDoc(productRef, safePayload);
      } else {
        safePayload.createdAt = serverTimestamp();
        await setDoc(productRef, safePayload);
      }
    } else {
      safePayload.createdAt = serverTimestamp();
      await setDoc(productRef, safePayload);
    }
    return productId;
  } catch (error) {
    handleFirestoreError(error, cleanEditingId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteProductDoc(productId: string): Promise<void> {
  const path = `products/${productId}`;
  try {
    await deleteDoc(doc(db, 'products', productId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------- Slides ----------
export async function fetchSlides(): Promise<Slide[]> {
  const path = 'slides';
  try {
    const q = query(collection(db, path), orderBy('sortOrder', 'asc'), limit(12));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        image: String(data.image || ''),
        title: String(data.title || ''),
        subtitle: String(data.subtitle || ''),
        buttonText: String(data.buttonText || 'বাজার করুন'),
        sortOrder: Number(data.sortOrder || 0)
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveSlideDoc(
  input: Omit<Slide, 'id'>,
  editingId?: string | null
): Promise<string> {
  const cleanEditingId = editingId
    ? editingId.replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 128)
    : null;
  const slideId = cleanEditingId || makeSafeId('slide');
  const path = `slides/${slideId}`;
  try {
    const payload: Record<string, unknown> = {
      image: clampStr(input.image, 2000),
      title: clampStr(input.title, 120) || 'ব্যানার',
      subtitle: clampStr(input.subtitle, 300),
      buttonText: clampStr(input.buttonText || 'বাজার করুন', 40) || 'বাজার করুন',
      sortOrder: clampNum(Math.round(input.sortOrder ?? 0), 0, 100),
      updatedAt: serverTimestamp()
    };
    const slideRef = doc(db, 'slides', slideId);
    if (cleanEditingId) {
      const existingSnap = await getDoc(slideRef);
      if (existingSnap.exists()) {
        await updateDoc(slideRef, payload);
      } else {
        payload.createdAt = serverTimestamp();
        await setDoc(slideRef, payload);
      }
    } else {
      payload.createdAt = serverTimestamp();
      await setDoc(slideRef, payload);
    }
    return slideId;
  } catch (error) {
    handleFirestoreError(error, cleanEditingId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteSlideDoc(slideId: string): Promise<void> {
  const path = `slides/${slideId}`;
  try {
    await deleteDoc(doc(db, 'slides', slideId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------- Coupons ----------
export async function fetchActiveCoupons(): Promise<Coupon[]> {
  const path = 'coupons';
  try {
    const q = query(collection(db, path), where('isActive', '==', true), limit(25));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        code: String(data.code || ''),
        discountType: data.discountType === 'PERCENTAGE' ? 'PERCENTAGE' : 'FIXED',
        discountValue: Number(data.discountValue || 0),
        minOrderAmount: Number(data.minOrderAmount || 0),
        isActive: Boolean(data.isActive)
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllCouponsAdmin(): Promise<Coupon[]> {
  const path = 'coupons';
  try {
    const q = query(collection(db, path), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        code: String(data.code || ''),
        discountType: data.discountType === 'PERCENTAGE' ? 'PERCENTAGE' : 'FIXED',
        discountValue: Number(data.discountValue || 0),
        minOrderAmount: Number(data.minOrderAmount || 0),
        isActive: Boolean(data.isActive)
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createCouponDoc(input: Omit<Coupon, 'id'>): Promise<Coupon> {
  const couponId = makeSafeId('cpn');
  const path = `coupons/${couponId}`;
  try {
    const cleanCode = input.code.toUpperCase().replace(/[^A-Z0-9_\-]/g, '').slice(0, 30);
    const payload = {
      code: cleanCode,
      discountType: input.discountType,
      discountValue: clampNum(input.discountValue, 1, 100000),
      minOrderAmount: clampNum(input.minOrderAmount, 0, 1000000),
      isActive: Boolean(input.isActive),
      createdAt: serverTimestamp()
    };
    await setDoc(doc(db, 'coupons', couponId), payload);
    return {
      id: couponId,
      code: cleanCode,
      discountType: input.discountType,
      discountValue: payload.discountValue,
      minOrderAmount: payload.minOrderAmount,
      isActive: payload.isActive
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function toggleCouponActiveDoc(couponId: string, isActive: boolean): Promise<void> {
  const path = `coupons/${couponId}`;
  try {
    await updateDoc(doc(db, 'coupons', couponId), { isActive });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCouponDoc(couponId: string): Promise<void> {
  const path = `coupons/${couponId}`;
  try {
    await deleteDoc(doc(db, 'coupons', couponId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------- Reviews ----------
export async function fetchApprovedReviews(): Promise<Review[]> {
  const path = 'reviews';
  try {
    const q = query(collection(db, path), where('isApproved', '==', true), limit(20));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        userId: data.userId ? String(data.userId) : undefined,
        customerName: String(data.customerName || ''),
        location: String(data.location || ''),
        rating: Number(data.rating || 5),
        comment: String(data.comment || ''),
        date: String(data.date || ''),
        isApproved: Boolean(data.isApproved)
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllReviewsAdmin(): Promise<Review[]> {
  const path = 'reviews';
  try {
    const q = query(collection(db, path), limit(60));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        userId: data.userId ? String(data.userId) : undefined,
        customerName: String(data.customerName || ''),
        location: String(data.location || ''),
        rating: Number(data.rating || 5),
        comment: String(data.comment || ''),
        date: String(data.date || ''),
        isApproved: Boolean(data.isApproved)
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createReviewDoc(
  input: Omit<Review, 'id' | 'date'>,
  options: { asAdmin: boolean; uid?: string }
): Promise<Review> {
  const reviewId = makeSafeId('rev');
  const path = `reviews/${reviewId}`;
  try {
    const dateStr = new Date().toISOString().split('T')[0];
    const isApproved = options.asAdmin ? Boolean(input.isApproved) : false;
    const payload: Record<string, unknown> = {
      customerName: clampStr(input.customerName, 80),
      location: clampStr(input.location || 'বদলগাছী, নওগাঁ', 100),
      rating: clampNum(Math.round(input.rating), 1, 5),
      comment: clampStr(input.comment, 500),
      date: dateStr,
      isApproved,
      createdAt: serverTimestamp()
    };
    if (options.uid) {
      payload.userId = options.uid;
    }
    await setDoc(doc(db, 'reviews', reviewId), payload);
    return {
      id: reviewId,
      userId: options.uid,
      customerName: payload.customerName as string,
      location: payload.location as string,
      rating: payload.rating as number,
      comment: payload.comment as string,
      date: dateStr,
      isApproved
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateReviewApprovalDoc(reviewId: string, isApproved: boolean): Promise<void> {
  const path = `reviews/${reviewId}`;
  try {
    await updateDoc(doc(db, 'reviews', reviewId), { isApproved });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteReviewDoc(reviewId: string): Promise<void> {
  const path = `reviews/${reviewId}`;
  try {
    await deleteDoc(doc(db, 'reviews', reviewId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------- Store Config (/config/store) ----------
export async function fetchStoreConfig(): Promise<StoreConfig | null> {
  const path = 'config/store';
  try {
    const snap = await getDoc(doc(db, 'config', 'store'));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      storeName: String(d.storeName || "সামসুল'স গ্রোসরি"),
      phone: String(d.phone || ''),
      whatsapp: String(d.whatsapp || ''),
      address: String(d.address || ''),
      deliveryFee: Number(d.deliveryFee || 0),
      freeDeliveryMin: Number(d.freeDeliveryMin || 0),
      announcementText: String(d.announcementText || ''),
      isAnnouncementActive: Boolean(d.isAnnouncementActive)
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveStoreConfigDoc(config: StoreConfig): Promise<void> {
  const path = 'config/store';
  try {
    await setDoc(doc(db, 'config', 'store'), {
      storeName: clampStr(config.storeName, 80),
      phone: clampStr(config.phone, 30),
      whatsapp: clampStr(config.whatsapp, 30),
      address: clampStr(config.address, 200),
      deliveryFee: clampNum(config.deliveryFee, 0, 10000),
      freeDeliveryMin: clampNum(config.freeDeliveryMin, 0, 1000000),
      announcementText: clampStr(config.announcementText, 240),
      isAnnouncementActive: Boolean(config.isAnnouncementActive),
      updatedAt: serverTimestamp()
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ---------- Orders (PII Protected) ----------
export async function fetchUserOrders(uid: string): Promise<Order[]> {
  const path = 'orders';
  try {
    const q = query(
      collection(db, path),
      where('userId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map(mapOrderDoc);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllOrdersAdmin(): Promise<Order[]> {
  const path = 'orders';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map(mapOrderDoc);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

function mapOrderDoc(d: { id: string; data: () => Record<string, unknown> }): Order {
  const data = d.data();
  const rawItems = Array.isArray(data.items) ? data.items : [];
  const items: OrderItem[] = rawItems.map((it) => ({
    productId: String((it as OrderItem).productId || ''),
    name: String((it as OrderItem).name || 'পণ্য'),
    price: Number((it as OrderItem).price || 0),
    unit: String((it as OrderItem).unit || 'কেজি'),
    quantity: Number((it as OrderItem).quantity || 1),
    image: String((it as OrderItem).image || '')
  }));
  return {
    id: d.id,
    userId: data.userId ? String(data.userId) : undefined,
    isGuest: data.isGuest !== undefined ? Boolean(data.isGuest) : !data.userId,
    customerName: String(data.customerName || ''),
    customerEmail: data.customerEmail ? String(data.customerEmail) : undefined,
    marketingOptIn: data.marketingOptIn !== undefined ? Boolean(data.marketingOptIn) : undefined,
    phone: String(data.phone || ''),
    address: String(data.address || ''),
    notes: data.notes ? String(data.notes) : undefined,
    items,
    subtotal: Number(data.subtotal || 0),
    discount: Number(data.discount || 0),
    deliveryFee: Number(data.deliveryFee || 0),
    total: Number(data.total || 0),
    couponCode: data.couponCode ? String(data.couponCode) : undefined,
    paymentMethod: 'COD',
    status: (data.status as OrderStatus) || 'Pending',
    date: String(data.date || new Date().toISOString())
  };
}

export async function createOrderDoc(input: {
  userId?: string;
  isGuest: boolean;
  customerName: string;
  customerEmail?: string;
  marketingOptIn?: boolean;
  phone: string;
  address: string;
  notes?: string;
  items: OrderItem[];
  subtotal: number;
  discount: number;
  deliveryFee: number;
  total: number;
  couponCode?: string;
}): Promise<Order> {
  const orderId = makeSafeId('ord');
  const path = `orders/${orderId}`;
  try {
    const dateStr = new Date().toISOString();
    const safeItems = input.items.slice(0, 50).map((it) => ({
      productId: clampStr(it.productId, 128),
      name: clampStr(it.name, 120),
      price: clampNum(it.price, 0, 1000000),
      unit: clampStr(it.unit, 30),
      quantity: clampNum(Math.round(it.quantity), 1, 999),
      image: clampStr(it.image, 2000)
    }));

    const payload: Record<string, unknown> = {
      isGuest: Boolean(input.isGuest),
      customerName: clampStr(input.customerName, 100),
      phone: clampStr(input.phone, 20),
      address: clampStr(input.address, 300),
      items: safeItems,
      subtotal: clampNum(input.subtotal, 0, 5000000),
      discount: clampNum(input.discount, 0, 5000000),
      deliveryFee: clampNum(input.deliveryFee, 0, 50000),
      total: clampNum(input.total, 0, 5000000),
      paymentMethod: 'COD',
      status: 'Pending',
      date: dateStr,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    };

    if (!input.isGuest && input.userId) {
      payload.userId = input.userId;
    }
    if (input.customerEmail && input.customerEmail.trim()) {
      payload.customerEmail = clampStr(input.customerEmail, 160);
    }
    if (input.marketingOptIn !== undefined) {
      payload.marketingOptIn = Boolean(input.marketingOptIn);
    }
    if (input.notes && input.notes.trim()) {
      payload.notes = clampStr(input.notes, 300);
    }
    if (input.couponCode && input.couponCode.trim()) {
      payload.couponCode = clampStr(input.couponCode.toUpperCase(), 30);
    }

    await setDoc(doc(db, 'orders', orderId), payload);
    return {
      id: orderId,
      userId: payload.userId as string | undefined,
      isGuest: payload.isGuest as boolean,
      customerName: payload.customerName as string,
      customerEmail: payload.customerEmail as string | undefined,
      marketingOptIn: payload.marketingOptIn as boolean | undefined,
      phone: payload.phone as string,
      address: payload.address as string,
      notes: payload.notes as string | undefined,
      items: safeItems,
      subtotal: payload.subtotal as number,
      discount: payload.discount as number,
      deliveryFee: payload.deliveryFee as number,
      total: payload.total as number,
      couponCode: payload.couponCode as string | undefined,
      paymentMethod: 'COD',
      status: 'Pending',
      date: dateStr
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateOrderStatusDoc(orderId: string, status: OrderStatus): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      status,
      updatedAt: serverTimestamp()
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteOrderDoc(orderId: string): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await deleteDoc(doc(db, 'orders', orderId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------- Admin Catalog Seeder (Explicit User Action Only) ----------
export async function seedCatalogToFirestore(
  products: Product[],
  slides: Slide[],
  coupons: Coupon[],
  reviews: Review[],
  storeConfig: StoreConfig
): Promise<void> {
  const path = 'products';
  try {
    const batch = writeBatch(db);

    products.forEach((p) => {
      const id = p.id.replace(/[^a-zA-Z0-9_\-]/g, '_');
      const payload: Record<string, unknown> = {
        name: clampStr(p.name, 120),
        price: clampNum(p.price, 0, 1000000),
        unit: clampStr(p.unit, 30),
        category: p.category,
        image: clampStr(p.image, 2000),
        description: clampStr(p.description, 600),
        stock: clampNum(p.stock, 0, 100000),
        isOffer: Boolean(p.originalPrice && p.originalPrice > p.price),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      };
      if (p.originalPrice !== undefined) {
        payload.originalPrice = clampNum(p.originalPrice, 0, 1000000);
      }
      batch.set(doc(db, 'products', id), payload);
    });

    slides.forEach((s, idx) => {
      const id = s.id.replace(/[^a-zA-Z0-9_\-]/g, '_');
      batch.set(doc(db, 'slides', id), {
        image: clampStr(s.image, 2000),
        title: clampStr(s.title, 120),
        subtitle: clampStr(s.subtitle, 300),
        buttonText: clampStr(s.buttonText, 40),
        sortOrder: s.sortOrder ?? idx,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    });

    coupons.forEach((c) => {
      const id = c.id.replace(/[^a-zA-Z0-9_\-]/g, '_');
      batch.set(doc(db, 'coupons', id), {
        code: c.code.toUpperCase().replace(/[^A-Z0-9_\-]/g, '').slice(0, 30),
        discountType: c.discountType,
        discountValue: clampNum(c.discountValue, 1, 100000),
        minOrderAmount: clampNum(c.minOrderAmount, 0, 1000000),
        isActive: Boolean(c.isActive),
        createdAt: serverTimestamp()
      });
    });

    reviews.forEach((r) => {
      const id = r.id.replace(/[^a-zA-Z0-9_\-]/g, '_');
      batch.set(doc(db, 'reviews', id), {
        customerName: clampStr(r.customerName, 80),
        location: clampStr(r.location, 100),
        rating: clampNum(r.rating, 1, 5),
        comment: clampStr(r.comment, 500),
        date: r.date,
        isApproved: true,
        createdAt: serverTimestamp()
      });
    });

    batch.set(doc(db, 'config', 'store'), {
      storeName: clampStr(storeConfig.storeName, 80),
      phone: clampStr(storeConfig.phone, 30),
      whatsapp: clampStr(storeConfig.whatsapp, 30),
      address: clampStr(storeConfig.address, 200),
      deliveryFee: clampNum(storeConfig.deliveryFee, 0, 10000),
      freeDeliveryMin: clampNum(storeConfig.freeDeliveryMin, 0, 1000000),
      announcementText: clampStr(storeConfig.announcementText, 240),
      isAnnouncementActive: Boolean(storeConfig.isAnnouncementActive),
      updatedAt: serverTimestamp()
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
