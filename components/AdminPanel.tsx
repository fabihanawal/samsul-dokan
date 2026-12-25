import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
  Package,
  ClipboardList,
  TrendingUp,
  Plus,
  Trash2,
  X,
  Database,
  RefreshCw,
  Settings,
  Phone,
  MapPin,
  Edit,
  Search,
  Tag,
  MessageSquare,
  Star,
  ShieldAlert,
  Loader2,
  Check,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Upload,
  Users,
  Download,
  Copy
} from 'lucide-react';
import {
  Product,
  Order,
  OrderStatus,
  Slide,
  Category,
  Coupon,
  Review,
  StoreConfig,
  UserProfile
} from '../types';
import {
  saveProductDoc,
  deleteProductDoc,
  saveSlideDoc,
  deleteSlideDoc,
  uploadStoreImage,
  fetchAllUsersAdmin,
  updateOrderStatusDoc,
  deleteOrderDoc,
  fetchAllOrdersAdmin,
  fetchAllCouponsAdmin,
  createCouponDoc,
  toggleCouponActiveDoc,
  deleteCouponDoc,
  fetchAllReviewsAdmin,
  createReviewDoc,
  updateReviewApprovalDoc,
  deleteReviewDoc,
  saveStoreConfigDoc,
  seedCatalogToFirestore,
  signInWithGoogle,
  signOutUser
} from '../firebase';
import {
  INITIAL_PRODUCTS,
  INITIAL_SLIDES,
  INITIAL_COUPONS,
  INITIAL_REVIEWS,
  INITIAL_STORE_CONFIG,
  STORE_MEDIA
} from '../data';
import { ProductImage } from './ProductImage';
import { SmartImage } from './SmartImage';

interface AdminPanelProps {
  isSignedIn: boolean;
  isAdmin: boolean;
  userEmail?: string;
  products: Product[];
  slides: Slide[];
  storeConfig: StoreConfig;
  setStoreConfig: React.Dispatch<React.SetStateAction<StoreConfig>>;
  onRefreshStorefront: () => Promise<void>;
  showToast: (msg: string, type?: 'success' | 'error') => void;
}

const STATUS_LABELS: Record<OrderStatus, { label: string; cls: string }> = {
  Pending: { label: 'অপেক্ষমাণ', cls: 'text-amber-700' },
  Processing: { label: 'প্রস্তুত হচ্ছে', cls: 'text-sky-700' },
  Delivered: { label: 'ডেলিভারি সম্পন্ন', cls: 'text-[#0F5C3F]' },
  Cancelled: { label: 'বাতিল', cls: 'text-red-700' }
};

const PRESET_IMAGES = [
  { label: 'চাল ও শস্য', value: STORE_MEDIA.catRiceGrains },
  { label: 'তেল ও প্যান্ট্রি', value: STORE_MEDIA.catOilPantry },
  { label: 'তাজা সবজি', value: STORE_MEDIA.catFreshProduce },
  { label: 'ফল (স্টুডিও কার্ড)', value: 'studio:FRUITS' },
  { label: 'নাস্তা (স্টুডিও কার্ড)', value: 'studio:SNACKS' },
  { label: 'পানীয় (স্টুডিও কার্ড)', value: 'studio:BEVERAGES' },
  { label: 'গৃহস্থালি (স্টুডিও কার্ড)', value: 'studio:HOUSEHOLD' }
];

const HERO_PRESET_IMAGES = [
  { label: 'তাজা বাজার ব্যানার', value: STORE_MEDIA.heroFreshGrocery },
  { label: 'অফার ও কম্বো ব্যানার', value: STORE_MEDIA.heroOffersBundle },
  { label: 'অর্গানিক সবজি ব্যানার', value: STORE_MEDIA.heroOrganicProduce }
];

interface CustomerContact {
  key: string;
  name: string;
  email: string;
  phone: string;
  source: 'GMAIL' | 'GUEST';
  marketingOptIn: boolean;
  orderCount: number;
  totalSpent: number;
  lastOrderDate?: string;
}

function getUploadErrorMessage(err: unknown): string {
  const msg = err instanceof Error ? err.message : '';
  if (msg === 'INVALID_FILE_TYPE') return 'শুধুমাত্র ছবির ফাইল (JPG, PNG, WebP) নির্বাচন করুন';
  if (msg === 'FILE_TOO_LARGE') return 'ছবির সাইজ ৮ এমবির কম হতে হবে';
  if (msg === 'IMAGE_TOO_COMPLEX') {
    return 'ছবিটি অনেক বড়/জটিল হওয়ায় কম্প্রেস করা যায়নি। অপেক্ষাকৃত ছোট ছবি চেষ্টা করুন।';
  }
  return 'ছবি আপলোড করতে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন বা ছবির URL দিন।';
}

function getSaveErrorMessage(err: unknown, fallback: string): string {
  const raw = err instanceof Error ? err.message : String(err || '');
  let detail = raw;
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.error === 'string') {
      detail = parsed.error;
    }
  } catch {
    // not JSON
  }
  const lower = detail.toLowerCase();
  if (lower.includes('permission') || lower.includes('missing or insufficient')) {
    return 'অনুমতি নেই: অনুগ্রহ করে অনুমোদিত অ্যাডমিন Gmail দিয়ে পুনরায় লগইন করুন';
  }
  if (lower.includes('quota')) {
    return 'আজকের ডাটাবেস কোটা শেষ হয়ে গেছে, আগামীকাল আবার চেষ্টা করুন';
  }
  if (lower.includes('not found') || lower.includes('no document to update')) {
    return 'ডকুমেন্ট পাওয়া যায়নি—অনুগ্রহ করে পেজটি রিফ্রেশ করে আবার চেষ্টা করুন';
  }
  return fallback;
}

const AdminPanel: React.FC<AdminPanelProps> = ({
  isSignedIn,
  isAdmin,
  userEmail,
  products,
  slides,
  storeConfig,
  setStoreConfig,
  onRefreshStorefront,
  showToast
}) => {
  const [activeTab, setActiveTab] = useState<
    'DASHBOARD' | 'PRODUCTS' | 'SLIDES' | 'ORDERS' | 'CUSTOMERS' | 'COUPONS' | 'REVIEWS' | 'SETTINGS'
  >('DASHBOARD');

  const [orders, setOrders] = useState<Order[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [isLoadingAdmin, setIsLoadingAdmin] = useState(false);
  const [isSeeding, setIsSeeding] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingProductImg, setIsUploadingProductImg] = useState(false);
  const [isUploadingSlideImg, setIsUploadingSlideImg] = useState(false);
  const [confirmDeleteProductId, setConfirmDeleteProductId] = useState<string | null>(null);
  const [confirmDeleteSlideId, setConfirmDeleteSlideId] = useState<string | null>(null);
  const [confirmSeed, setConfirmSeed] = useState(false);
  const [customerFilter, setCustomerFilter] = useState<'ALL' | 'EMAIL' | 'OPTIN'>('ALL');
  const [customerSearch, setCustomerSearch] = useState('');

  const [configDraft, setConfigDraft] = useState<StoreConfig>(storeConfig);

  useEffect(() => {
    setConfigDraft(storeConfig);
  }, [storeConfig]);

  const loadAdminData = useCallback(async () => {
    if (!isAdmin) return;
    setIsLoadingAdmin(true);
    try {
      const [ordList, userList, cpnList, revList] = await Promise.all([
        fetchAllOrdersAdmin(),
        fetchAllUsersAdmin().catch(() => []),
        fetchAllCouponsAdmin(),
        fetchAllReviewsAdmin()
      ]);
      setOrders(ordList);
      setUsers(userList);
      setCoupons(cpnList);
      setReviews(revList);
    } catch {
      showToast('অ্যাডমিন ডাটা লোড করতে সমস্যা হয়েছে', 'error');
    } finally {
      setIsLoadingAdmin(false);
    }
  }, [isAdmin, showToast]);

  useEffect(() => {
    if (isAdmin) {
      loadAdminData();
    }
  }, [isAdmin, loadAdminData]);

  // Product modal state
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [productSearch, setProductSearch] = useState('');
  const [productForm, setProductForm] = useState({
    name: '',
    price: '',
    originalPrice: '',
    unit: 'কেজি',
    category: Category.VEGETABLES,
    image: STORE_MEDIA.catFreshProduce,
    description: '',
    stock: '50'
  });

  // Slide modal state
  const [isSlideModalOpen, setIsSlideModalOpen] = useState(false);
  const [editingSlideId, setEditingSlideId] = useState<string | null>(null);
  const [slideForm, setSlideForm] = useState({
    title: '',
    subtitle: '',
    buttonText: 'বাজার করুন',
    image: STORE_MEDIA.heroFreshGrocery,
    sortOrder: '0'
  });

  // Coupon form
  const [couponForm, setCouponForm] = useState({
    code: '',
    discountType: 'FIXED' as 'FIXED' | 'PERCENTAGE',
    discountValue: '',
    minOrderAmount: '500'
  });

  // Review form
  const [reviewForm, setReviewForm] = useState({
    customerName: '',
    location: 'বদলগাছী, নওগাঁ',
    rating: '5',
    comment: ''
  });

  // Order filters
  const [orderSearchQuery, setOrderSearchQuery] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<'ALL' | OrderStatus>('ALL');

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) => p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q)
    );
  }, [products, productSearch]);

  const filteredOrders = useMemo(() => {
    const q = orderSearchQuery.trim().toLowerCase();
    return orders.filter((o) => {
      const matchesSearch =
        !q ||
        o.customerName.toLowerCase().includes(q) ||
        o.phone.includes(q) ||
        o.address.toLowerCase().includes(q) ||
        o.id.toLowerCase().includes(q);
      const matchesStatus = orderStatusFilter === 'ALL' || o.status === orderStatusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [orders, orderSearchQuery, orderStatusFilter]);

  const customerDirectory = useMemo<CustomerContact[]>(() => {
    const map = new Map<string, CustomerContact>();

    users.forEach((u) => {
      const email = (u.email || '').trim().toLowerCase();
      const key = email || `uid:${u.uid}`;
      map.set(key, {
        key,
        name: u.name || 'গ্রাহক',
        email: u.email || '',
        phone: u.phone || '',
        source: 'GMAIL',
        marketingOptIn: u.marketingOptIn !== false,
        orderCount: 0,
        totalSpent: 0
      });
    });

    orders.forEach((o) => {
      const email = (o.customerEmail || '').trim().toLowerCase();
      const cleanPhone = (o.phone || '').replace(/\s+/g, '');
      const key = email || (cleanPhone ? `phone:${cleanPhone}` : `order:${o.id}`);
      const existing = map.get(key);
      if (existing) {
        existing.orderCount += 1;
        if (o.status !== 'Cancelled') existing.totalSpent += o.total;
        if (!existing.phone && o.phone) existing.phone = o.phone;
        if (!existing.email && o.customerEmail) existing.email = o.customerEmail;
        if (o.marketingOptIn !== undefined && existing.source === 'GUEST') {
          existing.marketingOptIn = o.marketingOptIn;
        }
        if (!existing.lastOrderDate || o.date > existing.lastOrderDate) {
          existing.lastOrderDate = o.date;
        }
      } else {
        map.set(key, {
          key,
          name: o.customerName || 'গ্রাহক',
          email: o.customerEmail || '',
          phone: o.phone || '',
          source: o.isGuest ? 'GUEST' : 'GMAIL',
          marketingOptIn: o.marketingOptIn === true,
          orderCount: 1,
          totalSpent: o.status !== 'Cancelled' ? o.total : 0,
          lastOrderDate: o.date
        });
      }
    });

    return Array.from(map.values()).sort((a, b) => b.totalSpent - a.totalSpent);
  }, [users, orders]);

  const filteredCustomers = useMemo(() => {
    const q = customerSearch.trim().toLowerCase();
    return customerDirectory.filter((c) => {
      const matchesFilter =
        customerFilter === 'ALL' ||
        (customerFilter === 'EMAIL' && Boolean(c.email)) ||
        (customerFilter === 'OPTIN' && c.marketingOptIn);
      const matchesQuery =
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.phone.includes(q);
      return matchesFilter && matchesQuery;
    });
  }, [customerDirectory, customerFilter, customerSearch]);

  const stats = useMemo(() => {
    const totalSales = orders
      .filter((o) => o.status === 'Delivered')
      .reduce((sum, o) => sum + o.total, 0);
    const pendingOrders = orders.filter(
      (o) => o.status === 'Pending' || o.status === 'Processing'
    ).length;
    const pendingReviews = reviews.filter((r) => !r.isApproved).length;
    return {
      totalSales,
      pendingOrders,
      totalOrders: orders.length,
      pendingReviews,
      activeCoupons: coupons.filter((c) => c.isActive).length,
      marketingLeads: customerDirectory.filter((c) => c.email && c.marketingOptIn).length
    };
  }, [orders, reviews, coupons, customerDirectory]);

  const handleAdminSignIn = async () => {
    try {
      await signInWithGoogle();
    } catch {
      showToast('লগইন করা যায়নি', 'error');
    }
  };

  if (!isSignedIn) {
    return (
      <div className="max-w-md mx-auto my-20 px-4">
        <div className="bg-white border border-[#E2E6E1] rounded-2xl p-8 text-center space-y-5">
          <div className="w-12 h-12 rounded-xl bg-[#EBF4F0] text-[#0F5C3F] flex items-center justify-center mx-auto">
            <Settings size={22} />
          </div>
          <div>
            <h2 className="font-display text-2xl text-[#141C18]">অ্যাডমিন প্যানেল</h2>
            <p className="text-sm text-[#4B5751] mt-2 leading-relaxed">
              দোকানের পণ্য, অর্ডার ও সেটিংস পরিচালনা করতে অনুমোদিত Google অ্যাকাউন্ট দিয়ে লগইন করুন।
            </p>
          </div>
          <button
            onClick={handleAdminSignIn}
            className="w-full h-11 bg-[#0F5C3F] hover:bg-[#0B4630] text-white rounded-xl text-sm font-semibold transition-colors"
          >
            Google দিয়ে অ্যাডমিন লগইন
          </button>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="max-w-md mx-auto my-20 px-4">
        <div className="bg-white border border-[#E2E6E1] rounded-2xl p-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center mx-auto">
            <ShieldAlert size={22} />
          </div>
          <h2 className="font-display text-2xl text-[#141C18]">প্রবেশাধিকার সীমিত</h2>
          <p className="text-sm text-[#4B5751] leading-relaxed">
            আপনার বর্তমান অ্যাকাউন্ট (<span className="font-medium text-[#141C18]">{userEmail}</span>) অ্যাডমিন হিসেবে অনুমোদিত নয়। অনুমোদিত অ্যাডমিন অ্যাকাউন্ট দিয়ে লগইন করুন।
          </p>
          <button
            onClick={async () => {
              await signOutUser();
              showToast('লগআউট সম্পন্ন হয়েছে');
            }}
            className="h-10 px-5 rounded-lg border border-[#E2E6E1] text-sm font-semibold text-[#141C18] hover:bg-[#F1F3EF] transition-colors"
          >
            অন্য অ্যাকাউন্ট ব্যবহার করুন
          </button>
        </div>
      </div>
    );
  }

  const openAddModal = () => {
    setEditingProductId(null);
    setProductForm({
      name: '',
      price: '',
      originalPrice: '',
      unit: 'কেজি',
      category: Category.VEGETABLES,
      image: STORE_MEDIA.catFreshProduce,
      description: '',
      stock: '50'
    });
    setIsProductModalOpen(true);
  };

  const openEditModal = (product: Product) => {
    setEditingProductId(product.id);
    setProductForm({
      name: product.name,
      price: String(product.price),
      originalPrice: product.originalPrice ? String(product.originalPrice) : '',
      unit: product.unit,
      category: product.category,
      image: product.image,
      description: product.description,
      stock: String(product.stock ?? 0)
    });
    setIsProductModalOpen(true);
  };

  const saveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!productForm.image.trim()) {
      showToast('ছবির লিংক বা স্টুডিও ভিজ্যুয়াল নির্বাচন করুন', 'error');
      return;
    }

    setIsSaving(true);
    try {
      const price = parseFloat(productForm.price);
      const originalPrice = productForm.originalPrice
        ? parseFloat(productForm.originalPrice)
        : undefined;
      await saveProductDoc(
        {
          name: productForm.name.trim(),
          price: Number.isFinite(price) ? price : 0,
          originalPrice: originalPrice && originalPrice > 0 ? originalPrice : undefined,
          unit: productForm.unit.trim() || 'কেজি',
          category: productForm.category,
          image: productForm.image.trim(),
          description: productForm.description.trim(),
          stock: parseInt(productForm.stock, 10) || 0,
          isOffer: Boolean(originalPrice && originalPrice > price)
        },
        editingProductId
      );
      showToast(editingProductId ? 'পণ্য আপডেট হয়েছে' : 'নতুন পণ্য যোগ হয়েছে');
      setIsProductModalOpen(false);
      await onRefreshStorefront();
    } catch (err) {
      showToast(getSaveErrorMessage(err, 'পণ্য সংরক্ষণ করতে সমস্যা হয়েছে'), 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteProduct = async (id: string) => {
    try {
      await deleteProductDoc(id);
      setConfirmDeleteProductId(null);
      showToast('পণ্য মুছে ফেলা হয়েছে');
      await onRefreshStorefront();
    } catch {
      showToast('পণ্য মুছতে সমস্যা হয়েছে', 'error');
    }
  };

  const handleProductImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setIsUploadingProductImg(true);
    try {
      const result = await uploadStoreImage(file, 'products');
      setProductForm((prev) => ({ ...prev, image: result.url }));
      showToast(
        result.mode === 'storage'
          ? 'পণ্যের ছবি আপলোড হয়েছে'
          : 'পণ্যের ছবি কম্প্রেস করে নিরাপদে সংরক্ষিত হয়েছে'
      );
    } catch (err) {
      showToast(getUploadErrorMessage(err), 'error');
    } finally {
      setIsUploadingProductImg(false);
    }
  };

  const openAddSlideModal = () => {
    setEditingSlideId(null);
    setSlideForm({
      title: '',
      subtitle: '',
      buttonText: 'বাজার করুন',
      image: STORE_MEDIA.heroFreshGrocery,
      sortOrder: String(slides.length)
    });
    setIsSlideModalOpen(true);
  };

  const openEditSlideModal = (slide: Slide) => {
    setEditingSlideId(slide.id);
    setSlideForm({
      title: slide.title,
      subtitle: slide.subtitle,
      buttonText: slide.buttonText,
      image: slide.image,
      sortOrder: String(slide.sortOrder ?? 0)
    });
    setIsSlideModalOpen(true);
  };

  const handleSlideImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setIsUploadingSlideImg(true);
    try {
      const result = await uploadStoreImage(file, 'slides');
      setSlideForm((prev) => ({ ...prev, image: result.url }));
      showToast(
        result.mode === 'storage'
          ? 'স্লাইড ব্যানার ছবি আপলোড হয়েছে'
          : 'স্লাইড ব্যানার কম্প্রেস করে নিরাপদে সংরক্ষিত হয়েছে'
      );
    } catch (err) {
      showToast(getUploadErrorMessage(err), 'error');
    } finally {
      setIsUploadingSlideImg(false);
    }
  };

  const saveSlide = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!slideForm.image.trim() || !slideForm.title.trim()) {
      showToast('স্লাইডের ছবি এবং শিরোনাম দিন', 'error');
      return;
    }
    setIsSaving(true);
    try {
      await saveSlideDoc(
        {
          image: slideForm.image.trim(),
          title: slideForm.title.trim(),
          subtitle: slideForm.subtitle.trim(),
          buttonText: slideForm.buttonText.trim() || 'বাজার করুন',
          sortOrder: parseInt(slideForm.sortOrder, 10) || 0
        },
        editingSlideId
      );
      showToast(editingSlideId ? 'স্লাইড আপডেট হয়েছে' : 'নতুন স্লাইড যোগ হয়েছে');
      setIsSlideModalOpen(false);
      await onRefreshStorefront();
    } catch (err) {
      showToast(getSaveErrorMessage(err, 'স্লাইড সংরক্ষণ করতে সমস্যা হয়েছে'), 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteSlide = async (id: string) => {
    try {
      await deleteSlideDoc(id);
      setConfirmDeleteSlideId(null);
      showToast('স্লাইড মুছে ফেলা হয়েছে');
      await onRefreshStorefront();
    } catch {
      showToast('স্লাইড মুছতে সমস্যা হয়েছে', 'error');
    }
  };

  const handleCopyEmails = async () => {
    const emails = Array.from(
      new Set(filteredCustomers.map((c) => c.email.trim()).filter(Boolean))
    );
    if (emails.length === 0) {
      showToast('কপি করার মতো কোনো ইমেইল পাওয়া যায়নি', 'error');
      return;
    }
    try {
      await navigator.clipboard.writeText(emails.join(', '));
      showToast(`${emails.length}টি ইমেইল কপি হয়েছে`);
    } catch {
      showToast('ইমেইল কপি করা যায়নি', 'error');
    }
  };

  const handleExportCustomersCsv = () => {
    if (filteredCustomers.length === 0) {
      showToast('এক্সপোর্ট করার মতো গ্রাহক তালিকা নেই', 'error');
      return;
    }
    const header = ['Name', 'Email', 'Phone', 'Source', 'MarketingOptIn', 'OrderCount', 'TotalSpentBDT', 'LastOrderDate'];
    const esc = (v: string | number | boolean | undefined) => {
      const s = String(v ?? '');
      return `"${s.replace(/"/g, '""')}"`;
    };
    const rows = filteredCustomers.map((c) =>
      [
        esc(c.name),
        esc(c.email),
        esc(c.phone),
        esc(c.source),
        esc(c.marketingOptIn ? 'Yes' : 'No'),
        esc(c.orderCount),
        esc(c.totalSpent),
        esc(c.lastOrderDate ? c.lastOrderDate.split('T')[0] : '')
      ].join(',')
    );
    const csvContent = '\uFEFF' + [header.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `samsuls-grocery-customers-${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('গ্রাহক তালিকা CSV হিসেবে ডাউনলোড হয়েছে');
  };

  const handleOrderStatusChange = async (id: string, status: OrderStatus) => {
    try {
      await updateOrderStatusDoc(id, status);
      setOrders((prev) => prev.map((o) => (o.id === id ? { ...o, status } : o)));
      showToast('অর্ডার স্ট্যাটাস আপডেট হয়েছে');
    } catch {
      showToast('স্ট্যাটাস আপডেট করতে সমস্যা হয়েছে', 'error');
    }
  };

  const handleDeleteOrder = async (id: string) => {
    try {
      await deleteOrderDoc(id);
      setOrders((prev) => prev.filter((o) => o.id !== id));
      showToast('অর্ডার মুছে ফেলা হয়েছে');
    } catch {
      showToast('অর্ডার মুছতে সমস্যা হয়েছে', 'error');
    }
  };

  const handleAddCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponForm.code.trim() || !couponForm.discountValue) return;
    try {
      const created = await createCouponDoc({
        code: couponForm.code.trim().toUpperCase(),
        discountType: couponForm.discountType,
        discountValue: parseFloat(couponForm.discountValue) || 10,
        minOrderAmount: parseFloat(couponForm.minOrderAmount) || 0,
        isActive: true
      });
      setCoupons((prev) => [created, ...prev]);
      setCouponForm({ code: '', discountType: 'FIXED', discountValue: '', minOrderAmount: '500' });
      showToast('নতুন কুপন তৈরি হয়েছে');
      await onRefreshStorefront();
    } catch {
      showToast('কুপন তৈরি করতে সমস্যা হয়েছে', 'error');
    }
  };

  const handleToggleCoupon = async (coupon: Coupon) => {
    try {
      await toggleCouponActiveDoc(coupon.id, !coupon.isActive);
      setCoupons((prev) =>
        prev.map((c) => (c.id === coupon.id ? { ...c, isActive: !c.isActive } : c))
      );
      showToast(coupon.isActive ? 'কুপন নিষ্ক্রিয় করা হয়েছে' : 'কুপন সক্রিয় করা হয়েছে');
      await onRefreshStorefront();
    } catch {
      showToast('কুপন আপডেট করতে সমস্যা হয়েছে', 'error');
    }
  };

  const handleDeleteCoupon = async (id: string) => {
    try {
      await deleteCouponDoc(id);
      setCoupons((prev) => prev.filter((c) => c.id !== id));
      showToast('কুপন মুছে ফেলা হয়েছে');
      await onRefreshStorefront();
    } catch {
      showToast('কুপন মুছতে সমস্যা হয়েছে', 'error');
    }
  };

  const handleAddReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewForm.customerName.trim() || reviewForm.comment.trim().length < 5) {
      showToast('নাম এবং কমপক্ষে ৫ অক্ষরের মন্তব্য লিখুন', 'error');
      return;
    }
    try {
      const created = await createReviewDoc(
        {
          customerName: reviewForm.customerName.trim(),
          location: reviewForm.location.trim() || 'বদলগাছী, নওগাঁ',
          rating: parseInt(reviewForm.rating, 10) || 5,
          comment: reviewForm.comment.trim(),
          isApproved: true
        },
        { asAdmin: true }
      );
      setReviews((prev) => [created, ...prev]);
      setReviewForm({ customerName: '', location: 'বদলগাছী, নওগাঁ', rating: '5', comment: '' });
      showToast('রিভিউ যোগ করা হয়েছে');
      await onRefreshStorefront();
    } catch {
      showToast('রিভিউ যোগ করতে সমস্যা হয়েছে', 'error');
    }
  };

  const handleToggleReviewApproval = async (review: Review) => {
    try {
      await updateReviewApprovalDoc(review.id, !review.isApproved);
      setReviews((prev) =>
        prev.map((r) => (r.id === review.id ? { ...r, isApproved: !r.isApproved } : r))
      );
      showToast(review.isApproved ? 'রিভিউ লুকানো হয়েছে' : 'রিভিউ অনুমোদিত হয়েছে');
      await onRefreshStorefront();
    } catch {
      showToast('রিভিউ আপডেট করতে সমস্যা হয়েছে', 'error');
    }
  };

  const handleDeleteReview = async (id: string) => {
    try {
      await deleteReviewDoc(id);
      setReviews((prev) => prev.filter((r) => r.id !== id));
      showToast('রিভিউ মুছে ফেলা হয়েছে');
      await onRefreshStorefront();
    } catch {
      showToast('রিভিউ মুছতে সমস্যা হয়েছে', 'error');
    }
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await saveStoreConfigDoc(configDraft);
      setStoreConfig(configDraft);
      showToast('দোকানের সেটিংস Firestore-এ সংরক্ষিত হয়েছে');
    } catch {
      showToast('সেটিংস সংরক্ষণ করতে সমস্যা হয়েছে', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSeedDatabase = async () => {
    setIsSeeding(true);
    try {
      await seedCatalogToFirestore(
        INITIAL_PRODUCTS,
        INITIAL_SLIDES,
        INITIAL_COUPONS,
        INITIAL_REVIEWS,
        INITIAL_STORE_CONFIG
      );
      setConfirmSeed(false);
      showToast('সম্পূর্ণ ডেমো ক্যাটালগ Firestore-এ সংরক্ষিত হয়েছে');
      await Promise.all([onRefreshStorefront(), loadAdminData()]);
    } catch {
      showToast('ডাটা সিড করতে সমস্যা হয়েছে', 'error');
    } finally {
      setIsSeeding(false);
    }
  };

  const navItems: { id: typeof activeTab; label: string; Icon: React.FC<{ size?: number }> }[] = [
    { id: 'DASHBOARD', label: 'সারসংক্ষেপ', Icon: TrendingUp },
    { id: 'PRODUCTS', label: 'পণ্য তালিকা', Icon: Package },
    { id: 'SLIDES', label: 'স্লাইড শো', Icon: ImageIcon },
    { id: 'ORDERS', label: 'অর্ডারসমূহ', Icon: ClipboardList },
    { id: 'CUSTOMERS', label: 'গ্রাহক ও মার্কেটিং', Icon: Users },
    { id: 'COUPONS', label: 'কুপন কোড', Icon: Tag },
    { id: 'REVIEWS', label: 'গ্রাহক মতামত', Icon: MessageSquare },
    { id: 'SETTINGS', label: 'দোকান ও ডাটাবেস', Icon: Settings }
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 flex flex-col lg:flex-row gap-8 animate-fade-in">
      {/* Sidebar */}
      <aside className="w-full lg:w-64 shrink-0 space-y-4">
        <div className="bg-white border border-[#E2E6E1] rounded-2xl p-5">
          <p className="text-xs text-[#0F5C3F] font-semibold">অ্যাডমিন ড্যাশবোর্ড</p>
          <p className="text-sm text-[#141C18] font-medium truncate mt-1">{userEmail}</p>
        </div>

        <nav className="flex lg:flex-col gap-1.5 overflow-x-auto no-scrollbar pb-1 lg:pb-0">
          {navItems.map(({ id, label, Icon }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              className={`px-4 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-2.5 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === id
                  ? 'bg-[#0F5C3F] text-white'
                  : 'text-[#4B5751] hover:bg-white hover:text-[#141C18]'
              }`}
            >
              <Icon size={17} />
              <span>{label}</span>
            </button>
          ))}
        </nav>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 space-y-6">
        {activeTab === 'DASHBOARD' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-2xl sm:text-3xl text-[#141C18]">ব্যবসার সারসংক্ষেপ</h2>
                <p className="text-xs text-[#6C7771] mt-1">Firebase Firestore থেকে রিয়েল-টাইম তথ্য</p>
              </div>
              <button
                onClick={() => {
                  onRefreshStorefront();
                  loadAdminData();
                }}
                disabled={isLoadingAdmin}
                className="h-10 px-4 bg-white border border-[#E2E6E1] hover:border-[#0F5C3F] rounded-lg text-sm font-semibold text-[#141C18] inline-flex items-center gap-2 transition-colors whitespace-nowrap"
              >
                <RefreshCw size={15} className={isLoadingAdmin ? 'animate-spin' : ''} />
                <span>রিফ্রেশ</span>
              </button>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white border border-[#E2E6E1] rounded-2xl p-5">
                <p className="text-xs text-[#6C7771]">ডেলিভারি বিক্রয়</p>
                <p className="font-mono-tabular text-2xl font-semibold text-[#141C18] mt-1">
                  ৳{stats.totalSales}
                </p>
              </div>
              <div className="bg-white border border-[#E2E6E1] rounded-2xl p-5">
                <p className="text-xs text-[#6C7771]">চলমান অর্ডার</p>
                <p className="font-mono-tabular text-2xl font-semibold text-[#141C18] mt-1">
                  {stats.pendingOrders}
                </p>
              </div>
              <div className="bg-white border border-[#E2E6E1] rounded-2xl p-5">
                <p className="text-xs text-[#6C7771]">মোট পণ্য</p>
                <p className="font-mono-tabular text-2xl font-semibold text-[#141C18] mt-1">
                  {products.length}
                </p>
              </div>
              <div className="bg-white border border-[#E2E6E1] rounded-2xl p-5">
                <p className="text-xs text-[#6C7771]">মার্কেটিং ইমেইল · মোট গ্রাহক</p>
                <p className="font-mono-tabular text-2xl font-semibold text-[#141C18] mt-1">
                  {stats.marketingLeads} / {customerDirectory.length}
                </p>
              </div>
            </div>

            <div className="bg-white border border-[#E2E6E1] rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="font-semibold text-[#141C18]">ক্যাটালগ ডাটাবেস সিঙ্ক</h3>
                <p className="text-sm text-[#4B5751] mt-1">
                  নতুন Firestore ডাটাবেসে ৩৫টি পণ্য, ৩টি ব্যানার স্লাইড, কুপন ও দোকানের তথ্য এক ক্লিকেই সংরক্ষণ করুন।
                </p>
              </div>
              <button
                onClick={() => setConfirmSeed(true)}
                className="h-10 px-5 bg-[#0F5C3F] hover:bg-[#0B4630] text-white rounded-lg text-sm font-semibold whitespace-nowrap shrink-0 transition-colors"
              >
                ডেমো ক্যাটালগ লোড করুন
              </button>
            </div>
          </div>
        )}

        {activeTab === 'PRODUCTS' && (
          <div className="bg-white border border-[#E2E6E1] rounded-2xl overflow-hidden">
            <div className="p-5 sm:p-6 border-b border-[#E2E6E1] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="relative flex-1 max-w-sm">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#6C7771]" />
                <input
                  type="text"
                  placeholder="পণ্যের নাম বা ক্যাটাগরি খুঁজুন..."
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                  className="w-full h-10 pl-9 pr-3 bg-[#F8F9F7] border border-[#E2E6E1] focus:border-[#0F5C3F] rounded-lg text-sm outline-none"
                />
              </div>
              <button
                onClick={openAddModal}
                className="h-10 px-4 bg-[#0F5C3F] hover:bg-[#0B4630] text-white rounded-lg text-sm font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <Plus size={16} />
                <span>নতুন পণ্য যোগ করুন</span>
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[#F8F9F7] text-xs text-[#6C7771] border-b border-[#E2E6E1]">
                  <tr>
                    <th className="py-3 px-5 text-left font-semibold">পণ্য</th>
                    <th className="py-3 px-4 text-left font-semibold">ক্যাটাগরি</th>
                    <th className="py-3 px-4 text-right font-semibold">মূল্য</th>
                    <th className="py-3 px-4 text-right font-semibold">স্টক</th>
                    <th className="py-3 px-5 text-right font-semibold">অ্যাকশন</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E6E1]">
                  {filteredProducts.map((p) => (
                    <tr key={p.id} className="hover:bg-[#F8F9F7]/70 transition-colors">
                      <td className="py-3 px-5">
                        <div className="flex items-center gap-3 min-w-[200px]">
                          <div className="w-11 h-11 rounded-lg overflow-hidden border border-[#E2E6E1] shrink-0">
                            <ProductImage src={p.image} alt={p.name} category={p.category} />
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold text-[#141C18] truncate">{p.name}</p>
                            <p className="text-xs text-[#6C7771]">প্রতি {p.unit}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-[#4B5751] whitespace-nowrap">{p.category}</td>
                      <td className="py-3 px-4 text-right font-mono-tabular whitespace-nowrap">
                        <span className="font-semibold text-[#141C18]">৳{p.price}</span>
                        {p.originalPrice && p.originalPrice > p.price && (
                          <span className="text-xs text-[#6C7771] line-through ml-1.5">
                            ৳{p.originalPrice}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right font-mono-tabular text-[#4B5751]">
                        {p.stock}
                      </td>
                      <td className="py-3 px-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            onClick={() => openEditModal(p)}
                            className="p-2 text-[#4B5751] hover:text-[#0F5C3F] hover:bg-[#EBF4F0] rounded-lg transition-colors"
                            title="এডিট"
                          >
                            <Edit size={16} />
                          </button>
                          {confirmDeleteProductId === p.id ? (
                            <div className="inline-flex items-center gap-1 ml-1">
                              <button
                                onClick={() => handleDeleteProduct(p.id)}
                                className="px-2.5 py-1 bg-red-600 text-white text-xs font-semibold rounded-md"
                              >
                                নিশ্চিত
                              </button>
                              <button
                                onClick={() => setConfirmDeleteProductId(null)}
                                className="px-2 py-1 text-xs text-[#4B5751]"
                              >
                                বাতিল
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={() => setConfirmDeleteProductId(p.id)}
                              className="p-2 text-[#4B5751] hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors"
                              title="মুছুন"
                            >
                              <Trash2 size={16} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'SLIDES' && (
          <div className="space-y-5">
            <div className="bg-white border border-[#E2E6E1] rounded-2xl p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h3 className="font-display text-2xl text-[#141C18]">হোমপেজ স্লাইড শো</h3>
                <p className="text-xs text-[#6C7771] mt-1">
                  ছবি আপলোড করে অথবা লিংক দিয়ে ব্যানার স্লাইড যোগ ও পরিবর্তন করুন।
                </p>
              </div>
              <button
                onClick={openAddSlideModal}
                className="h-10 px-4 bg-[#0F5C3F] hover:bg-[#0B4630] text-white rounded-lg text-sm font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <Plus size={16} />
                <span>নতুন স্লাইড যোগ করুন</span>
              </button>
            </div>

            {slides.length === 0 ? (
              <div className="bg-white border border-dashed border-[#D3D9D1] rounded-2xl py-16 text-center text-sm text-[#6C7771]">
                কোনো স্লাইড সংরক্ষিত নেই।
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {slides.map((s) => (
                  <div
                    key={s.id}
                    className="bg-white border border-[#E2E6E1] rounded-2xl overflow-hidden flex flex-col"
                  >
                    <div className="relative aspect-[16/9] bg-[#F1F3EF]">
                      <SmartImage
                        src={s.image}
                        alt={s.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                      <div>
                        <p className="text-xs text-[#6C7771] font-mono-tabular mb-1">
                          ক্রম: {s.sortOrder ?? 0} · বাটন: {s.buttonText}
                        </p>
                        <h4 className="font-display text-lg text-[#141C18]">{s.title}</h4>
                        <p className="text-xs text-[#4B5751] mt-1 line-clamp-2">{s.subtitle}</p>
                      </div>
                      <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E2E6E1]">
                        <button
                          onClick={() => openEditSlideModal(s)}
                          className="h-8 px-3 rounded-lg border border-[#E2E6E1] text-xs font-semibold text-[#141C18] hover:border-[#0F5C3F] inline-flex items-center gap-1"
                        >
                          <Edit size={13} /> সম্পাদনা
                        </button>
                        {confirmDeleteSlideId === s.id ? (
                          <>
                            <button
                              onClick={() => handleDeleteSlide(s.id)}
                              className="h-8 px-3 rounded-lg bg-red-600 text-white text-xs font-semibold"
                            >
                              নিশ্চিত
                            </button>
                            <button
                              onClick={() => setConfirmDeleteSlideId(null)}
                              className="h-8 px-2 text-xs text-[#4B5751]"
                            >
                              বাতিল
                            </button>
                          </>
                        ) : (
                          <button
                            onClick={() => setConfirmDeleteSlideId(s.id)}
                            className="h-8 px-2.5 rounded-lg text-red-700 hover:bg-red-50 text-xs font-semibold inline-flex items-center gap-1"
                          >
                            <Trash2 size={13} /> মুছুন
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'ORDERS' && (
          <div className="space-y-4">
            <div className="bg-white border border-[#E2E6E1] rounded-2xl p-4 sm:p-5 flex flex-col md:flex-row gap-3 md:items-center justify-between">
              <div className="relative flex-1 max-w-sm">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#6C7771]" />
                <input
                  type="text"
                  placeholder="গ্রাহকের নাম, ফোন বা ঠিকানা..."
                  value={orderSearchQuery}
                  onChange={(e) => setOrderSearchQuery(e.target.value)}
                  className="w-full h-10 pl-9 pr-3 bg-[#F8F9F7] border border-[#E2E6E1] focus:border-[#0F5C3F] rounded-lg text-sm outline-none"
                />
              </div>

              <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
                {(['ALL', 'Pending', 'Processing', 'Delivered', 'Cancelled'] as const).map((st) => (
                  <button
                    key={st}
                    onClick={() => setOrderStatusFilter(st)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      orderStatusFilter === st
                        ? 'bg-[#141C18] text-white'
                        : 'bg-[#F1F3EF] text-[#4B5751] hover:text-[#141C18]'
                    }`}
                  >
                    {st === 'ALL' ? 'সব' : STATUS_LABELS[st].label}
                  </button>
                ))}
              </div>
            </div>

            {filteredOrders.length === 0 ? (
              <div className="bg-white border border-dashed border-[#D3D9D1] rounded-2xl py-20 text-center text-sm text-[#6C7771]">
                কোনো অর্ডার পাওয়া যায়নি।
              </div>
            ) : (
              <div className="space-y-3">
                {filteredOrders.map((o) => {
                  const st = STATUS_LABELS[o.status] || STATUS_LABELS.Pending;
                  return (
                    <div
                      key={o.id}
                      className="bg-white border border-[#E2E6E1] rounded-2xl p-5 sm:p-6 flex flex-col lg:flex-row justify-between gap-6"
                    >
                      <div className="flex-1 space-y-3 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-sm">
                          <span className="font-semibold text-[#141C18]">{o.customerName}</span>
                          <span aria-hidden="true" className="text-[#C5CCC3]">·</span>
                          <span className={`font-semibold ${st.cls}`}>{st.label}</span>
                          <span aria-hidden="true" className="text-[#C5CCC3]">·</span>
                          <span className="font-mono-tabular text-xs text-[#6C7771]">
                            #{o.id.slice(-6).toUpperCase()}
                          </span>
                          <span aria-hidden="true" className="text-[#C5CCC3]">·</span>
                          <span className="text-xs text-[#6C7771]">
                            {new Date(o.date).toLocaleString('bn-BD')}
                          </span>
                        </div>

                        <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-[#4B5751]">
                          <span className="inline-flex items-center gap-1 tabular-nums">
                            <Phone size={13} className="text-[#0F5C3F]" /> {o.phone}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <MapPin size={13} className="text-[#0F5C3F]" /> {o.address}
                          </span>
                          <span className="text-[#6C7771]">
                            {o.isGuest ? 'গেস্ট অর্ডার' : 'Gmail লগইন'}
                            {o.customerEmail ? ` · ${o.customerEmail}` : ''}
                            {o.marketingOptIn ? ' · অফার সম্মতি ✓' : ''}
                          </span>
                        </div>

                        {o.notes && (
                          <p className="text-xs text-[#4B5751] bg-[#F8F9F7] px-3 py-2 rounded-lg">
                            নোট: {o.notes}
                          </p>
                        )}

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1">
                          {o.items.map((item, idx) => (
                            <div
                              key={idx}
                              className="text-xs flex justify-between gap-2 bg-[#F8F9F7] px-3 py-2 rounded-lg"
                            >
                              <span className="text-[#141C18] truncate">
                                {item.name} × {item.quantity}
                              </span>
                              <span className="font-mono-tabular text-[#4B5751] shrink-0">
                                ৳{item.price * item.quantity}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="lg:w-48 lg:border-l lg:border-[#E2E6E1] lg:pl-5 pt-4 lg:pt-0 border-t lg:border-t-0 flex flex-row lg:flex-col items-center lg:items-end justify-between gap-4 shrink-0">
                        <div className="lg:text-right">
                          <span className="text-xs text-[#6C7771] block">সর্বমোট বিল</span>
                          <span className="font-mono-tabular text-2xl font-semibold text-[#141C18]">
                            ৳{o.total}
                          </span>
                        </div>

                        <div className="flex flex-wrap justify-end gap-1.5">
                          {o.status !== 'Processing' && o.status === 'Pending' && (
                            <button
                              onClick={() => handleOrderStatusChange(o.id, 'Processing')}
                              className="px-3 py-1.5 bg-sky-700 hover:bg-sky-800 text-white rounded-lg text-xs font-semibold"
                            >
                              প্রস্তুত
                            </button>
                          )}
                          {o.status !== 'Delivered' && o.status !== 'Cancelled' && (
                            <button
                              onClick={() => handleOrderStatusChange(o.id, 'Delivered')}
                              className="px-3 py-1.5 bg-[#0F5C3F] hover:bg-[#0B4630] text-white rounded-lg text-xs font-semibold"
                            >
                              সম্পন্ন
                            </button>
                          )}
                          {o.status !== 'Cancelled' && o.status !== 'Delivered' && (
                            <button
                              onClick={() => handleOrderStatusChange(o.id, 'Cancelled')}
                              className="px-3 py-1.5 border border-red-200 text-red-700 hover:bg-red-50 rounded-lg text-xs font-semibold"
                            >
                              বাতিল
                            </button>
                          )}
                          <button
                            onClick={() => handleDeleteOrder(o.id)}
                            className="p-1.5 text-[#6C7771] hover:text-red-700 rounded-lg"
                            title="অর্ডার মুছুন"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {activeTab === 'CUSTOMERS' && (
          <div className="space-y-4">
            <div className="bg-white border border-[#E2E6E1] rounded-2xl p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 className="font-display text-2xl text-[#141C18]">গ্রাহক ও মার্কেটিং তালিকা</h3>
                  <p className="text-xs text-[#6C7771] mt-1">
                    Gmail লগইনকৃত ও গেস্ট অর্ডার করা গ্রাহকদের তথ্য একত্রে সাজানো।
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={handleCopyEmails}
                    className="h-9 px-3.5 rounded-lg border border-[#E2E6E1] hover:border-[#0F5C3F] text-xs font-semibold text-[#141C18] inline-flex items-center gap-1.5 transition-colors"
                  >
                    <Copy size={14} /> ইমেইল কপি
                  </button>
                  <button
                    onClick={handleExportCustomersCsv}
                    className="h-9 px-3.5 rounded-lg bg-[#0F5C3F] hover:bg-[#0B4630] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                  >
                    <Download size={14} /> CSV ডাউনলোড
                  </button>
                </div>
              </div>

              <div className="flex flex-col md:flex-row gap-3 md:items-center justify-between">
                <div className="relative flex-1 max-w-sm">
                  <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#6C7771]" />
                  <input
                    type="text"
                    placeholder="নাম, ইমেইল বা ফোন খুঁজুন..."
                    value={customerSearch}
                    onChange={(e) => setCustomerSearch(e.target.value)}
                    className="w-full h-10 pl-9 pr-3 bg-[#F8F9F7] border border-[#E2E6E1] focus:border-[#0F5C3F] rounded-lg text-sm outline-none"
                  />
                </div>
                <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
                  {[
                    { id: 'ALL' as const, label: 'সব গ্রাহক' },
                    { id: 'EMAIL' as const, label: 'ইমেইল আছে' },
                    { id: 'OPTIN' as const, label: 'মার্কেটিং সম্মতি' }
                  ].map((f) => (
                    <button
                      key={f.id}
                      onClick={() => setCustomerFilter(f.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                        customerFilter === f.id
                          ? 'bg-[#141C18] text-white'
                          : 'bg-[#F1F3EF] text-[#4B5751] hover:text-[#141C18]'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="bg-white border border-[#E2E6E1] rounded-2xl overflow-hidden">
              {filteredCustomers.length === 0 ? (
                <p className="py-16 text-center text-sm text-[#6C7771]">
                  কোনো গ্রাহকের তথ্য পাওয়া যায়নি।
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-[#F8F9F7] text-xs text-[#6C7771] border-b border-[#E2E6E1]">
                      <tr>
                        <th className="py-3 px-5 text-left font-semibold">নাম</th>
                        <th className="py-3 px-4 text-left font-semibold">ইমেইল ও ফোন</th>
                        <th className="py-3 px-4 text-left font-semibold">ধরন</th>
                        <th className="py-3 px-4 text-left font-semibold">মার্কেটিং</th>
                        <th className="py-3 px-4 text-right font-semibold">অর্ডার</th>
                        <th className="py-3 px-5 text-right font-semibold">মোট ব্যয়</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E6E1]">
                      {filteredCustomers.map((c) => (
                        <tr key={c.key} className="hover:bg-[#F8F9F7]/70 transition-colors">
                          <td className="py-3 px-5 font-semibold text-[#141C18] whitespace-nowrap">
                            {c.name}
                          </td>
                          <td className="py-3 px-4 text-xs text-[#4B5751]">
                            <p className="truncate max-w-[220px]">{c.email || '—'}</p>
                            <p className="font-mono-tabular text-[#6C7771] mt-0.5">{c.phone || '—'}</p>
                          </td>
                          <td className="py-3 px-4 text-xs text-[#4B5751] whitespace-nowrap">
                            {c.source === 'GMAIL' ? 'Gmail লগইন' : 'গেস্ট'}
                          </td>
                          <td className="py-3 px-4 text-xs whitespace-nowrap">
                            <span className={c.marketingOptIn ? 'text-[#0F5C3F] font-semibold' : 'text-[#6C7771]'}>
                              {c.marketingOptIn ? 'অনুমতি আছে' : 'না'}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right font-mono-tabular text-[#4B5751]">
                            {c.orderCount}
                          </td>
                          <td className="py-3 px-5 text-right font-mono-tabular font-semibold text-[#141C18]">
                            ৳{c.totalSpent}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'COUPONS' && (
          <div className="space-y-6">
            <form
              onSubmit={handleAddCoupon}
              className="bg-white border border-[#E2E6E1] rounded-2xl p-6 space-y-4"
            >
              <h3 className="font-display text-xl text-[#141C18]">নতুন কুপন তৈরি করুন</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                  <label className="text-xs font-medium text-[#4B5751] block mb-1">কোড</label>
                  <input
                    required
                    maxLength={30}
                    placeholder="SAMSUL50"
                    value={couponForm.code}
                    onChange={(e) =>
                      setCouponForm({ ...couponForm, code: e.target.value.toUpperCase() })
                    }
                    className="w-full h-10 px-3 bg-[#F8F9F7] border border-[#E2E6E1] rounded-lg text-sm font-mono-tabular uppercase outline-none focus:border-[#0F5C3F]"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-[#4B5751] block mb-1">ধরন</label>
                  <select
                    value={couponForm.discountType}
                    onChange={(e) =>
                      setCouponForm({
                        ...couponForm,
                        discountType: e.target.value as 'FIXED' | 'PERCENTAGE'
                      })
                    }
                    className="w-full h-10 px-3 bg-[#F8F9F7] border border-[#E2E6E1] rounded-lg text-sm outline-none focus:border-[#0F5C3F]"
                  >
                    <option value="FIXED">নির্দিষ্ট টাকা (৳)</option>
                    <option value="PERCENTAGE">শতকরা হার (%)</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-medium text-[#4B5751] block mb-1">ছাড়ের পরিমাণ</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={couponForm.discountValue}
                    onChange={(e) => setCouponForm({ ...couponForm, discountValue: e.target.value })}
                    className="w-full h-10 px-3 bg-[#F8F9F7] border border-[#E2E6E1] rounded-lg text-sm font-mono-tabular outline-none focus:border-[#0F5C3F]"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-[#4B5751] block mb-1">সর্বনিম্ন বিল (৳)</label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={couponForm.minOrderAmount}
                    onChange={(e) => setCouponForm({ ...couponForm, minOrderAmount: e.target.value })}
                    className="w-full h-10 px-3 bg-[#F8F9F7] border border-[#E2E6E1] rounded-lg text-sm font-mono-tabular outline-none focus:border-[#0F5C3F]"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="h-10 px-5 bg-[#0F5C3F] hover:bg-[#0B4630] text-white rounded-lg text-sm font-semibold transition-colors"
              >
                কুপন সংরক্ষণ করুন
              </button>
            </form>

            <div className="bg-white border border-[#E2E6E1] rounded-2xl divide-y divide-[#E2E6E1]">
              {coupons.length === 0 ? (
                <p className="p-8 text-center text-sm text-[#6C7771]">কোনো কুপন সংরক্ষিত নেই।</p>
              ) : (
                coupons.map((c) => (
                  <div key={c.id} className="p-4 sm:px-6 flex items-center justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2 text-sm">
                        <span className="font-mono-tabular font-semibold text-[#141C18]">
                          {c.code}
                        </span>
                        <span aria-hidden="true" className="text-[#C5CCC3]">·</span>
                        <span className={c.isActive ? 'text-[#0F5C3F] text-xs font-semibold' : 'text-[#6C7771] text-xs'}>
                          {c.isActive ? 'সক্রিয়' : 'নিষ্ক্রিয়'}
                        </span>
                      </div>
                      <p className="text-xs text-[#6C7771] mt-0.5 tabular-nums">
                        ছাড়: {c.discountType === 'PERCENTAGE' ? `${c.discountValue}%` : `৳${c.discountValue}`} · সর্বনিম্ন অর্ডার: ৳{c.minOrderAmount}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleToggleCoupon(c)}
                        className="px-3 py-1.5 rounded-lg border border-[#E2E6E1] text-xs font-semibold text-[#4B5751] hover:text-[#141C18] whitespace-nowrap"
                      >
                        {c.isActive ? 'বন্ধ করুন' : 'চালু করুন'}
                      </button>
                      <button
                        onClick={() => handleDeleteCoupon(c.id)}
                        className="p-1.5 text-[#6C7771] hover:text-red-700 rounded-lg"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {activeTab === 'REVIEWS' && (
          <div className="space-y-6">
            <form
              onSubmit={handleAddReview}
              className="bg-white border border-[#E2E6E1] rounded-2xl p-6 space-y-4"
            >
              <h3 className="font-display text-xl text-[#141C18]">গ্রাহক মতামত যোগ করুন</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  required
                  maxLength={80}
                  placeholder="গ্রাহকের নাম"
                  value={reviewForm.customerName}
                  onChange={(e) => setReviewForm({ ...reviewForm, customerName: e.target.value })}
                  className="h-10 px-3 bg-[#F8F9F7] border border-[#E2E6E1] rounded-lg text-sm outline-none focus:border-[#0F5C3F]"
                />
                <input
                  maxLength={100}
                  placeholder="এলাকা"
                  value={reviewForm.location}
                  onChange={(e) => setReviewForm({ ...reviewForm, location: e.target.value })}
                  className="h-10 px-3 bg-[#F8F9F7] border border-[#E2E6E1] rounded-lg text-sm outline-none focus:border-[#0F5C3F]"
                />
                <select
                  value={reviewForm.rating}
                  onChange={(e) => setReviewForm({ ...reviewForm, rating: e.target.value })}
                  className="h-10 px-3 bg-[#F8F9F7] border border-[#E2E6E1] rounded-lg text-sm outline-none focus:border-[#0F5C3F]"
                >
                  <option value="5">৫ স্টার</option>
                  <option value="4">৪ স্টার</option>
                  <option value="3">৩ স্টার</option>
                </select>
              </div>
              <textarea
                required
                rows={3}
                maxLength={500}
                placeholder="মন্তব্য লিখুন..."
                value={reviewForm.comment}
                onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
                className="w-full p-3 bg-[#F8F9F7] border border-[#E2E6E1] rounded-lg text-sm outline-none focus:border-[#0F5C3F]"
              />
              <button
                type="submit"
                className="h-10 px-5 bg-[#0F5C3F] hover:bg-[#0B4630] text-white rounded-lg text-sm font-semibold transition-colors"
              >
                মতামত সংরক্ষণ করুন
              </button>
            </form>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {reviews.map((r) => (
                <div
                  key={r.id}
                  className="bg-white border border-[#E2E6E1] rounded-2xl p-5 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div>
                        <p className="font-semibold text-sm text-[#141C18]">{r.customerName}</p>
                        <p className="text-xs text-[#6C7771]">
                          {r.location} · {r.date}
                        </p>
                      </div>
                      <div className="flex text-amber-600">
                        {[...Array(Math.min(5, Math.max(1, r.rating)))].map((_, i) => (
                          <Star key={i} size={13} fill="currentColor" />
                        ))}
                      </div>
                    </div>
                    <p className="text-sm text-[#4B5751] leading-relaxed">“{r.comment}”</p>
                  </div>
                  <div className="flex items-center justify-between pt-3 border-t border-[#E2E6E1] text-xs">
                    <span className={r.isApproved ? 'text-[#0F5C3F] font-semibold' : 'text-amber-700 font-semibold'}>
                      {r.isApproved ? 'প্রকাশিত' : 'অনুমোদনের অপেক্ষায়'}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleToggleReviewApproval(r)}
                        className="inline-flex items-center gap-1 text-[#4B5751] hover:text-[#0F5C3F] font-medium"
                      >
                        {r.isApproved ? <EyeOff size={13} /> : <Eye size={13} />}
                        <span>{r.isApproved ? 'লুকান' : 'অনুমোদন'}</span>
                      </button>
                      <button
                        onClick={() => handleDeleteReview(r.id)}
                        className="text-red-700 hover:underline font-medium"
                      >
                        মুছুন
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'SETTINGS' && (
          <div className="space-y-6">
            <form
              onSubmit={handleSaveConfig}
              className="bg-white border border-[#E2E6E1] rounded-2xl p-6 space-y-5"
            >
              <h3 className="font-display text-xl text-[#141C18]">দোকান ও ডেলিভারি সেটিংস</h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-medium text-[#4B5751] block mb-1">দোকানের নাম</label>
                  <input
                    required
                    maxLength={80}
                    value={configDraft.storeName}
                    onChange={(e) => setConfigDraft({ ...configDraft, storeName: e.target.value })}
                    className="w-full h-10 px-3 bg-[#F8F9F7] border border-[#E2E6E1] rounded-lg text-sm outline-none focus:border-[#0F5C3F]"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-[#4B5751] block mb-1">ঠিকানা</label>
                  <input
                    required
                    maxLength={200}
                    value={configDraft.address}
                    onChange={(e) => setConfigDraft({ ...configDraft, address: e.target.value })}
                    className="w-full h-10 px-3 bg-[#F8F9F7] border border-[#E2E6E1] rounded-lg text-sm outline-none focus:border-[#0F5C3F]"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-[#4B5751] block mb-1">ফোন নম্বর</label>
                  <input
                    required
                    maxLength={30}
                    value={configDraft.phone}
                    onChange={(e) => setConfigDraft({ ...configDraft, phone: e.target.value })}
                    className="w-full h-10 px-3 bg-[#F8F9F7] border border-[#E2E6E1] rounded-lg text-sm outline-none focus:border-[#0F5C3F]"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-[#4B5751] block mb-1">হোয়াটসঅ্যাপ নম্বর</label>
                  <input
                    required
                    maxLength={30}
                    value={configDraft.whatsapp}
                    onChange={(e) => setConfigDraft({ ...configDraft, whatsapp: e.target.value })}
                    className="w-full h-10 px-3 bg-[#F8F9F7] border border-[#E2E6E1] rounded-lg text-sm font-mono-tabular outline-none focus:border-[#0F5C3F]"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-[#4B5751] block mb-1">ডেলিভারি চার্জ (৳)</label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={configDraft.deliveryFee}
                    onChange={(e) =>
                      setConfigDraft({
                        ...configDraft,
                        deliveryFee: parseFloat(e.target.value) || 0
                      })
                    }
                    className="w-full h-10 px-3 bg-[#F8F9F7] border border-[#E2E6E1] rounded-lg text-sm font-mono-tabular outline-none focus:border-[#0F5C3F]"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-[#4B5751] block mb-1">ফ্রি ডেলিভারি সীমা (৳)</label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={configDraft.freeDeliveryMin}
                    onChange={(e) =>
                      setConfigDraft({
                        ...configDraft,
                        freeDeliveryMin: parseFloat(e.target.value) || 0
                      })
                    }
                    className="w-full h-10 px-3 bg-[#F8F9F7] border border-[#E2E6E1] rounded-lg text-sm font-mono-tabular outline-none focus:border-[#0F5C3F]"
                  />
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[#F8F9F7] border border-[#E2E6E1] space-y-3">
                <label className="flex items-center justify-between text-sm font-semibold text-[#141C18] cursor-pointer">
                  <span>শীর্ষ ঘোষণা বার চালু রাখুন</span>
                  <input
                    type="checkbox"
                    checked={configDraft.isAnnouncementActive}
                    onChange={(e) =>
                      setConfigDraft({ ...configDraft, isAnnouncementActive: e.target.checked })
                    }
                    className="w-4 h-4 accent-[#0F5C3F]"
                  />
                </label>
                <input
                  maxLength={240}
                  value={configDraft.announcementText}
                  onChange={(e) =>
                    setConfigDraft({ ...configDraft, announcementText: e.target.value })
                  }
                  className="w-full h-10 px-3 bg-white border border-[#E2E6E1] rounded-lg text-sm outline-none focus:border-[#0F5C3F]"
                />
              </div>

              <button
                type="submit"
                disabled={isSaving}
                className="h-10 px-6 bg-[#0F5C3F] hover:bg-[#0B4630] text-white rounded-lg text-sm font-semibold inline-flex items-center gap-2 transition-colors disabled:opacity-60"
              >
                {isSaving ? <Loader2 size={15} className="animate-spin" /> : <Check size={15} />}
                <span>সেটিংস সংরক্ষণ করুন</span>
              </button>
            </form>

            {/* Firestore Overview */}
            <div className="bg-white border border-[#E2E6E1] rounded-2xl p-6 space-y-4">
              <div className="flex items-center gap-2.5">
                <Database size={18} className="text-[#0F5C3F]" />
                <h3 className="font-display text-xl text-[#141C18]">Firebase Firestore ডাটাবেস</h3>
              </div>
              <p className="text-sm text-[#4B5751] leading-relaxed">
                সকল পণ্য, অর্ডার, গ্রাহকের প্রোফাইল, সংরক্ষিত ঠিকানা, কুপন ও রিভিউ নিরাপদ নিরাপত্তা নিয়মসহ সরাসরি Firestore-এ সংরক্ষিত হচ্ছে।
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-[#F8F9F7] border border-[#E2E6E1]">
                  <span className="font-mono-tabular text-[#6C7771] block">products</span>
                  <span className="font-semibold text-[#141C18] tabular-nums">{products.length}টি ডকুমেন্ট</span>
                </div>
                <div className="p-3 rounded-xl bg-[#F8F9F7] border border-[#E2E6E1]">
                  <span className="font-mono-tabular text-[#6C7771] block">orders</span>
                  <span className="font-semibold text-[#141C18] tabular-nums">{orders.length}টি ডকুমেন্ট</span>
                </div>
                <div className="p-3 rounded-xl bg-[#F8F9F7] border border-[#E2E6E1]">
                  <span className="font-mono-tabular text-[#6C7771] block">slides</span>
                  <span className="font-semibold text-[#141C18] tabular-nums">{slides.length}টি ডকুমেন্ট</span>
                </div>
                <div className="p-3 rounded-xl bg-[#F8F9F7] border border-[#E2E6E1]">
                  <span className="font-mono-tabular text-[#6C7771] block">coupons</span>
                  <span className="font-semibold text-[#141C18] tabular-nums">{coupons.length}টি ডকুমেন্ট</span>
                </div>
                <div className="p-3 rounded-xl bg-[#F8F9F7] border border-[#E2E6E1]">
                  <span className="font-mono-tabular text-[#6C7771] block">reviews</span>
                  <span className="font-semibold text-[#141C18] tabular-nums">{reviews.length}টি ডকুমেন্ট</span>
                </div>
                <div className="p-3 rounded-xl bg-[#F8F9F7] border border-[#E2E6E1]">
                  <span className="font-mono-tabular text-[#6C7771] block">users</span>
                  <span className="font-semibold text-[#141C18] tabular-nums">{users.length}টি ডকুমেন্ট</span>
                </div>
                <div className="p-3 rounded-xl bg-[#F8F9F7] border border-[#E2E6E1]">
                  <span className="font-mono-tabular text-[#6C7771] block">config/store</span>
                  <span className="font-semibold text-[#0F5C3F]">সংযুক্ত</span>
                </div>
              </div>
              <div className="pt-2">
                <button
                  onClick={() => setConfirmSeed(true)}
                  disabled={isSeeding}
                  className="h-10 px-5 border border-[#0F5C3F] text-[#0F5C3F] hover:bg-[#EBF4F0] rounded-lg text-sm font-semibold transition-colors disabled:opacity-50"
                >
                  {isSeeding ? 'লোড হচ্ছে...' : 'প্রাথমিক ৩৫টি পণ্য Firestore-এ লোড করুন'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Confirm Seed Dialog */}
      {confirmSeed && (
        <div className="fixed inset-0 z-[120] bg-[#141C18]/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-[#E2E6E1] rounded-2xl max-w-md w-full p-6 space-y-4">
            <h3 className="font-display text-xl text-[#141C18]">ক্যাটালগ ডাটা সিঙ্ক করবেন?</h3>
            <p className="text-sm text-[#4B5751] leading-relaxed">
              এটি প্রাথমিক ৩৫টি পণ্য, ৩টি ব্যানার স্লাইড, ২টি কুপন, ৩টি রিভিউ এবং দোকানের সেটিংস আপনার Firestore ডাটাবেসে সংরক্ষণ করবে।
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setConfirmSeed(false)}
                className="h-9 px-4 rounded-lg text-sm font-medium text-[#4B5751] hover:bg-[#F1F3EF]"
              >
                বাতিল
              </button>
              <button
                onClick={handleSeedDatabase}
                disabled={isSeeding}
                className="h-9 px-4 bg-[#0F5C3F] hover:bg-[#0B4630] text-white rounded-lg text-sm font-semibold inline-flex items-center gap-1.5"
              >
                {isSeeding && <Loader2 size={14} className="animate-spin" />}
                <span>নিশ্চিত করুন</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Product Add/Edit Modal */}
      {isProductModalOpen && (
        <div
          className="fixed inset-0 z-[110] bg-[#141C18]/50 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setIsProductModalOpen(false)}
        >
          <div
            className="bg-white border border-[#E2E6E1] rounded-2xl w-full max-w-lg p-6 sm:p-8 max-h-[90vh] overflow-y-auto no-scrollbar animate-fade-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-4 border-b border-[#E2E6E1] mb-5">
              <h3 className="font-display text-2xl text-[#141C18]">
                {editingProductId ? 'পণ্য সম্পাদনা' : 'নতুন পণ্য যোগ করুন'}
              </h3>
              <button
                onClick={() => setIsProductModalOpen(false)}
                className="p-1.5 text-[#6C7771] hover:text-[#141C18] rounded-lg"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={saveProduct} className="space-y-4">
              <div className="aspect-[16/9] rounded-xl overflow-hidden border border-[#E2E6E1]">
                <ProductImage
                  src={productForm.image}
                  alt={productForm.name || 'প্রিভিউ'}
                  category={productForm.category}
                />
              </div>

              <div className="p-3.5 rounded-xl bg-[#F8F9F7] border border-dashed border-[#C5CCC3] flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs text-[#4B5751]">
                  <p className="font-semibold text-[#141C18]">ডিভাইস থেকে ছবি আপলোড করুন</p>
                  <p className="text-[#6C7771] mt-0.5">JPG, PNG বা WebP · সর্বোচ্চ ৮ MB (অটো-কম্প্রেস হবে)</p>
                </div>
                <label
                  className={`h-9 px-4 rounded-lg bg-[#0F5C3F] hover:bg-[#0B4630] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                    isUploadingProductImg ? 'opacity-60 pointer-events-none' : ''
                  }`}
                >
                  {isUploadingProductImg ? (
                    <Loader2 size={14} className="animate-spin" />
                  ) : (
                    <Upload size={14} />
                  )}
                  <span>{isUploadingProductImg ? 'আপলোড হচ্ছে...' : 'ছবি নির্বাচন করুন'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleProductImageUpload}
                    className="hidden"
                  />
                </label>
              </div>

              <div>
                <label className="text-xs font-medium text-[#4B5751] block mb-1">
                  ছবি নির্বাচন করুন
                </label>
                <select
                  value={
                    PRESET_IMAGES.some((p) => p.value === productForm.image)
                      ? productForm.image
                      : ''
                  }
                  onChange={(e) => {
                    if (e.target.value) setProductForm({ ...productForm, image: e.target.value });
                  }}
                  className="w-full h-10 px-3 bg-[#F8F9F7] border border-[#E2E6E1] rounded-lg text-sm outline-none focus:border-[#0F5C3F]"
                >
                  <option value="">কাস্টম লিংক ব্যবহার করুন</option>
                  {PRESET_IMAGES.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-medium text-[#4B5751] block mb-1">
                  অথবা ছবির URL দিন
                </label>
                <input
                  type="text"
                  maxLength={2000}
                  value={productForm.image}
                  onChange={(e) => setProductForm({ ...productForm, image: e.target.value })}
                  placeholder="https://... বা studio:FRUITS"
                  className="w-full h-10 px-3 bg-[#F8F9F7] border border-[#E2E6E1] rounded-lg text-sm outline-none focus:border-[#0F5C3F]"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-[#4B5751] block mb-1">পণ্যের নাম *</label>
                <input
                  required
                  maxLength={120}
                  value={productForm.name}
                  onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                  placeholder="যেমন: মিনিকেট চাল (১ কেজি)"
                  className="w-full h-10 px-3 bg-[#F8F9F7] border border-[#E2E6E1] rounded-lg text-sm outline-none focus:border-[#0F5C3F]"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-medium text-[#4B5751] block mb-1">মূল্য (৳) *</label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={productForm.price}
                    onChange={(e) => setProductForm({ ...productForm, price: e.target.value })}
                    className="w-full h-10 px-3 bg-[#F8F9F7] border border-[#E2E6E1] rounded-lg text-sm font-mono-tabular outline-none focus:border-[#0F5C3F]"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-[#4B5751] block mb-1">পূর্বের মূল্য</label>
                  <input
                    type="number"
                    min={0}
                    value={productForm.originalPrice}
                    onChange={(e) =>
                      setProductForm({ ...productForm, originalPrice: e.target.value })
                    }
                    className="w-full h-10 px-3 bg-[#F8F9F7] border border-[#E2E6E1] rounded-lg text-sm font-mono-tabular outline-none focus:border-[#0F5C3F]"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-[#4B5751] block mb-1">স্টক *</label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={productForm.stock}
                    onChange={(e) => setProductForm({ ...productForm, stock: e.target.value })}
                    className="w-full h-10 px-3 bg-[#F8F9F7] border border-[#E2E6E1] rounded-lg text-sm font-mono-tabular outline-none focus:border-[#0F5C3F]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-[#4B5751] block mb-1">একক *</label>
                  <input
                    required
                    maxLength={30}
                    value={productForm.unit}
                    onChange={(e) => setProductForm({ ...productForm, unit: e.target.value })}
                    className="w-full h-10 px-3 bg-[#F8F9F7] border border-[#E2E6E1] rounded-lg text-sm outline-none focus:border-[#0F5C3F]"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-[#4B5751] block mb-1">ক্যাটাগরি *</label>
                  <select
                    value={productForm.category}
                    onChange={(e) =>
                      setProductForm({ ...productForm, category: e.target.value as Category })
                    }
                    className="w-full h-10 px-3 bg-[#F8F9F7] border border-[#E2E6E1] rounded-lg text-sm outline-none focus:border-[#0F5C3F]"
                  >
                    {Object.values(Category)
                      .filter((c) => c !== Category.ALL)
                      .map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-medium text-[#4B5751] block mb-1">সংক্ষিপ্ত বিবরণ</label>
                <textarea
                  rows={3}
                  maxLength={600}
                  value={productForm.description}
                  onChange={(e) => setProductForm({ ...productForm, description: e.target.value })}
                  className="w-full p-3 bg-[#F8F9F7] border border-[#E2E6E1] rounded-lg text-sm outline-none focus:border-[#0F5C3F]"
                />
              </div>

              <button
                type="submit"
                disabled={isSaving || isUploadingProductImg}
                className="w-full h-11 bg-[#0F5C3F] hover:bg-[#0B4630] text-white rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
              >
                {isSaving && <Loader2 size={16} className="animate-spin" />}
                <span>{editingProductId ? 'পরিবর্তন সংরক্ষণ করুন' : 'পণ্য যোগ করুন'}</span>
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Slide Add/Edit Modal */}
      {isSlideModalOpen && (
        <div
          className="fixed inset-0 z-[110] bg-[#141C18]/50 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setIsSlideModalOpen(false)}
        >
          <div
            className="bg-white border border-[#E2E6E1] rounded-2xl w-full max-w-lg p-6 sm:p-8 max-h-[90vh] overflow-y-auto no-scrollbar animate-fade-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-4 border-b border-[#E2E6E1] mb-5">
              <h3 className="font-display text-2xl text-[#141C18]">
                {editingSlideId ? 'স্লাইড সম্পাদনা' : 'নতুন স্লাইড যোগ করুন'}
              </h3>
              <button
                onClick={() => setIsSlideModalOpen(false)}
                className="p-1.5 text-[#6C7771] hover:text-[#141C18] rounded-lg"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={saveSlide} className="space-y-4">
              <div className="aspect-[16/9] rounded-xl overflow-hidden border border-[#E2E6E1] bg-[#F1F3EF]">
                <SmartImage
                  src={slideForm.image}
                  alt={slideForm.title || 'স্লাইড প্রিভিউ'}
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="p-3.5 rounded-xl bg-[#F8F9F7] border border-dashed border-[#C5CCC3] flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs text-[#4B5751]">
                  <p className="font-semibold text-[#141C18]">স্লাইড ব্যানার ছবি আপলোড করুন</p>
                  <p className="text-[#6C7771] mt-0.5">আড়াআড়ি ছবি (১৬:৯) সবচেয়ে ভালো দেখায় · অটো-কম্প্রেস হবে</p>
                </div>
                <label
                  className={`h-9 px-4 rounded-lg bg-[#0F5C3F] hover:bg-[#0B4630] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                    isUploadingSlideImg ? 'opacity-60 pointer-events-none' : ''
                  }`}
                >
                  {isUploadingSlideImg ? (
                    <Loader2 size={14} className="animate-spin" />
                  ) : (
                    <Upload size={14} />
                  )}
                  <span>{isUploadingSlideImg ? 'আপলোড হচ্ছে...' : 'ছবি আপলোড'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleSlideImageUpload}
                    className="hidden"
                  />
                </label>
              </div>

              <div>
                <label className="text-xs font-medium text-[#4B5751] block mb-1">
                  অথবা প্রিসেট ব্যানার বাছাই করুন
                </label>
                <select
                  value={
                    HERO_PRESET_IMAGES.some((p) => p.value === slideForm.image)
                      ? slideForm.image
                      : ''
                  }
                  onChange={(e) => {
                    if (e.target.value) setSlideForm({ ...slideForm, image: e.target.value });
                  }}
                  className="w-full h-10 px-3 bg-[#F8F9F7] border border-[#E2E6E1] rounded-lg text-sm outline-none focus:border-[#0F5C3F]"
                >
                  <option value="">আপলোড বা কাস্টম লিংক</option>
                  {HERO_PRESET_IMAGES.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-medium text-[#4B5751] block mb-1">
                  ছবির URL (ঐচ্ছিক)
                </label>
                <input
                  type="text"
                  maxLength={2000}
                  value={slideForm.image}
                  onChange={(e) => setSlideForm({ ...slideForm, image: e.target.value })}
                  placeholder="https://..."
                  className="w-full h-10 px-3 bg-[#F8F9F7] border border-[#E2E6E1] rounded-lg text-sm outline-none focus:border-[#0F5C3F]"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-[#4B5751] block mb-1">শিরোনাম *</label>
                <input
                  required
                  maxLength={120}
                  value={slideForm.title}
                  onChange={(e) => setSlideForm({ ...slideForm, title: e.target.value })}
                  placeholder="যেমন: তাজা বাজার সরাসরি আপনার ঘরে"
                  className="w-full h-10 px-3 bg-[#F8F9F7] border border-[#E2E6E1] rounded-lg text-sm outline-none focus:border-[#0F5C3F]"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-[#4B5751] block mb-1">উপ-শিরোনাম</label>
                <textarea
                  rows={2}
                  maxLength={300}
                  value={slideForm.subtitle}
                  onChange={(e) => setSlideForm({ ...slideForm, subtitle: e.target.value })}
                  placeholder="সংক্ষিপ্ত বিবরণ..."
                  className="w-full p-3 bg-[#F8F9F7] border border-[#E2E6E1] rounded-lg text-sm outline-none focus:border-[#0F5C3F]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-[#4B5751] block mb-1">বাটনের লেখা *</label>
                  <input
                    required
                    maxLength={40}
                    value={slideForm.buttonText}
                    onChange={(e) => setSlideForm({ ...slideForm, buttonText: e.target.value })}
                    className="w-full h-10 px-3 bg-[#F8F9F7] border border-[#E2E6E1] rounded-lg text-sm outline-none focus:border-[#0F5C3F]"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-[#4B5751] block mb-1">ক্রম নম্বর</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={slideForm.sortOrder}
                    onChange={(e) => setSlideForm({ ...slideForm, sortOrder: e.target.value })}
                    className="w-full h-10 px-3 bg-[#F8F9F7] border border-[#E2E6E1] rounded-lg text-sm font-mono-tabular outline-none focus:border-[#0F5C3F]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isSaving || isUploadingSlideImg}
                className="w-full h-11 bg-[#0F5C3F] hover:bg-[#0B4630] text-white rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
              >
                {isSaving && <Loader2 size={16} className="animate-spin" />}
                <span>{editingSlideId ? 'পরিবর্তন সংরক্ষণ করুন' : 'স্লাইড যোগ করুন'}</span>
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminPanel;
