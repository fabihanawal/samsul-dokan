import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { onAuthStateChanged, type User as FirebaseUser } from 'firebase/auth';
import {
  ShoppingBag,
  Search,
  Menu,
  X,
  CheckCircle,
  AlertTriangle,
  Star,
  Share2,
  Copy,
  Check,
  ChevronLeft,
  ChevronRight,
  Truck,
  ShieldCheck,
  Clock,
  Phone,
  MapPin,
  ArrowRight,
  MessageCircle,
  Loader2,
  Mail
} from 'lucide-react';
import confetti from 'canvas-confetti';
import {
  ViewType,
  Category,
  Product,
  CartItem,
  Order,
  OrderItem,
  Slide,
  Coupon,
  Review,
  StoreConfig,
  UserProfile
} from './types';
import {
  INITIAL_PRODUCTS,
  INITIAL_SLIDES,
  INITIAL_COUPONS,
  INITIAL_REVIEWS,
  INITIAL_STORE_CONFIG
} from './data';
import {
  auth,
  testConnection,
  checkIsAdminUser,
  ensureUserProfile,
  updateUserProfileInfo,
  addUserAddress,
  fetchProducts,
  fetchSlides,
  fetchActiveCoupons,
  fetchApprovedReviews,
  fetchStoreConfig,
  fetchUserOrders,
  createOrderDoc,
  updateOrderStatusDoc,
  createReviewDoc,
  signOutUser
} from './firebase';
import AdminPanel from './components/AdminPanel';
import CartSidebar from './components/CartSidebar';
import ProductCard from './components/ProductCard';
import { ProductImage } from './components/ProductImage';
import { SmartImage } from './components/SmartImage';
import { AuthModal } from './components/AuthModal';
import { UserProfileView } from './components/UserProfile';
import { OrderHistory } from './components/OrderHistory';

const Toast = ({
  message,
  type,
  onClose
}: {
  message: string;
  type: 'success' | 'error';
  onClose: () => void;
}) => (
  <div
    className={`fixed bottom-6 left-1/2 -translate-x-1/2 z-[200] px-5 py-3 rounded-xl flex items-center gap-2.5 text-sm font-medium animate-fade-in shadow-lg ${
      type === 'success' ? 'bg-[#141C18] text-white' : 'bg-red-700 text-white'
    }`}
  >
    {type === 'success' ? (
      <CheckCircle size={17} className="text-emerald-400 shrink-0" />
    ) : (
      <AlertTriangle size={17} className="shrink-0" />
    )}
    <span className="whitespace-nowrap">{message}</span>
    <button onClick={onClose} className="ml-1 opacity-70 hover:opacity-100" aria-label="বন্ধ করুন">
      <X size={15} />
    </button>
  </div>
);

const App: React.FC = () => {
  const [view, setView] = useState<ViewType>('STORE');
  const [products, setProducts] = useState<Product[]>(INITIAL_PRODUCTS);
  const [slides, setSlides] = useState<Slide[]>(INITIAL_SLIDES);
  const [coupons, setCoupons] = useState<Coupon[]>(INITIAL_COUPONS);
  const [reviews, setReviews] = useState<Review[]>(INITIAL_REVIEWS);
  const [storeConfig, setStoreConfig] = useState<StoreConfig>(INITIAL_STORE_CONFIG);
  const [userOrders, setUserOrders] = useState<Order[]>([]);
  const [lastOrder, setLastOrder] = useState<Order | null>(null);

  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
  const [showOffersOnly, setShowOffersOnly] = useState(false);
  const [announcementDismissed, setAnnouncementDismissed] = useState(false);

  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isLoadingStore, setIsLoadingStore] = useState(true);
  const [isPlacingOrder, setIsPlacingOrder] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  // Cart persisted in localStorage
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem('sg_cart_v2');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('sg_cart_v2', JSON.stringify(cart));
    } catch {
      // ignore storage errors
    }
  }, [cart]);

  const [activeCategory, setActiveCategory] = useState<Category>(Category.ALL);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'DEFAULT' | 'PRICE_ASC' | 'PRICE_DESC'>('DEFAULT');
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  // Checkout form controlled states
  const [checkoutName, setCheckoutName] = useState('');
  const [checkoutPhone, setCheckoutPhone] = useState('');
  const [checkoutEmail, setCheckoutEmail] = useState('');
  const [checkoutAddress, setCheckoutAddress] = useState('');
  const [checkoutNotes, setCheckoutNotes] = useState('');
  const [marketingOptIn, setMarketingOptIn] = useState(true);
  const [saveAddressToProfile, setSaveAddressToProfile] = useState(true);

  // Review form state
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewLocation, setReviewLocation] = useState('বদলগাছী, নওগাঁ');
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const showToast = useCallback((message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3200);
  }, []);

  // Startup connection check & public storefront fetch
  const loadStorefrontData = useCallback(async () => {
    try {
      const [prodData, slideData, couponData, reviewData, configData] = await Promise.all([
        fetchProducts().catch(() => []),
        fetchSlides().catch(() => []),
        fetchActiveCoupons().catch(() => []),
        fetchApprovedReviews().catch(() => []),
        fetchStoreConfig().catch(() => null)
      ]);

      setProducts(prodData.length > 0 ? prodData : INITIAL_PRODUCTS);
      setSlides(slideData.length > 0 ? slideData : INITIAL_SLIDES);
      setCoupons(couponData.length > 0 ? couponData : INITIAL_COUPONS);
      setReviews(reviewData.length > 0 ? reviewData : INITIAL_REVIEWS);
      if (configData) setStoreConfig(configData);
    } finally {
      setIsLoadingStore(false);
    }
  }, []);

  useEffect(() => {
    testConnection();
    loadStorefrontData();
  }, [loadStorefrontData]);

  // Firebase Auth Readiness Gate
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        try {
          const [profile, adminFlag, orders] = await Promise.all([
            ensureUserProfile(user),
            checkIsAdminUser(user),
            fetchUserOrders(user.uid).catch(() => [])
          ]);
          setCurrentUser(profile);
          setIsAdmin(adminFlag);
          setUserOrders(orders);
          setCheckoutName((prev) => prev || profile.name);
          setCheckoutPhone((prev) => prev || profile.phone);
          setCheckoutEmail(profile.email || user.email || '');
          setMarketingOptIn(profile.marketingOptIn !== false);
          const defaultAddr =
            profile.addresses.find((a) => a.isDefault)?.address || profile.addresses[0]?.address;
          if (defaultAddr) {
            setCheckoutAddress((prev) => prev || defaultAddr);
          }
        } catch {
          setIsAdmin(false);
        }
      } else {
        setCurrentUser(null);
        setIsAdmin(false);
        setUserOrders([]);
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  // Deep-link product modal
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const productId = params.get('product');
    if (productId && products.length > 0) {
      const found = products.find((p) => p.id === productId);
      if (found) setSelectedProduct(found);
    }
  }, [products]);

  // Gentle slideshow timer
  useEffect(() => {
    if (view === 'STORE' && slides.length > 1) {
      const timer = setInterval(() => {
        setCurrentSlide((prev) => (prev + 1) % slides.length);
      }, 7000);
      return () => clearInterval(timer);
    }
  }, [view, slides.length]);

  const addToCart = useCallback(
    (product: Product) => {
      if (product.stock <= 0) {
        showToast('দুঃখিত, এই পণ্যটি স্টকে নেই', 'error');
        return;
      }

      let limitReached = false;
      setCart((prev) => {
        const existing = prev.find((i) => i.product.id === product.id);
        if (existing) {
          if (existing.quantity >= product.stock) {
            limitReached = true;
            return prev;
          }
          return prev.map((i) =>
            i.product.id === product.id ? { ...i, quantity: i.quantity + 1 } : i
          );
        }
        return [...prev, { product, quantity: 1 }];
      });

      if (limitReached) {
        showToast('স্টকের চেয়ে বেশি যোগ করা সম্ভব নয়', 'error');
        return;
      }
      showToast(`${product.name} ব্যাগে যোগ হয়েছে`);
    },
    [showToast]
  );

  const handleReorder = (items: OrderItem[]) => {
    items.forEach((it) => {
      const matching = products.find((p) => p.id === it.productId);
      const productToAdd: Product = matching || {
        id: it.productId,
        name: it.name,
        price: it.price,
        unit: it.unit,
        category: Category.ALL,
        image: it.image,
        description: '',
        stock: 99
      };
      addToCart(productToAdd);
    });
    setIsCartOpen(true);
  };

  const handleCancelOrder = async (orderId: string) => {
    try {
      await updateOrderStatusDoc(orderId, 'Cancelled');
      setUserOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: 'Cancelled' } : o))
      );
      showToast('অর্ডার বাতিল করা হয়েছে');
    } catch {
      showToast('অর্ডার বাতিল করা যায়নি', 'error');
    }
  };

  const handleLogout = async () => {
    await signOutUser();
    setCurrentUser(null);
    setIsAdmin(false);
    setUserOrders([]);
    setCheckoutEmail('');
    setMarketingOptIn(true);
    showToast('লগআউট সম্পন্ন হয়েছে');
    setView('STORE');
  };

  const cartSubtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0),
    [cart]
  );

  const discountAmount = useMemo(() => {
    if (appliedCoupon && cartSubtotal >= appliedCoupon.minOrderAmount) {
      return appliedCoupon.discountType === 'PERCENTAGE'
        ? Math.round((cartSubtotal * appliedCoupon.discountValue) / 100)
        : appliedCoupon.discountValue;
    }
    return 0;
  }, [appliedCoupon, cartSubtotal]);

  const actualDeliveryFee = useMemo(() => {
    if (cartSubtotal === 0) return 0;
    return cartSubtotal >= storeConfig.freeDeliveryMin ? 0 : storeConfig.deliveryFee;
  }, [cartSubtotal, storeConfig]);

  const cartTotal = Math.max(0, cartSubtotal - discountAmount + actualDeliveryFee);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((p) => {
      const matchesCat = activeCategory === Category.ALL || p.category === activeCategory;
      const matchesSearch = !q || p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q);
      const matchesOffer = !showOffersOnly || Boolean(p.originalPrice && p.originalPrice > p.price);
      return matchesCat && matchesSearch && matchesOffer;
    });

    if (sortBy === 'PRICE_ASC') return [...list].sort((a, b) => a.price - b.price);
    if (sortBy === 'PRICE_DESC') return [...list].sort((a, b) => b.price - a.price);
    return list;
  }, [products, activeCategory, searchQuery, sortBy, showOffersOnly]);

  const placeOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) {
      showToast('আপনার ব্যাগ খালি', 'error');
      return;
    }
    if (checkoutName.trim().length < 1) {
      showToast('আপনার নাম লিখুন', 'error');
      return;
    }
    if (checkoutPhone.trim().length < 10) {
      showToast('সঠিক মোবাইল নম্বর লিখুন (কমপক্ষে ১০ সংখ্যা)', 'error');
      return;
    }
    if (checkoutAddress.trim().length < 5) {
      showToast('পূর্ণাঙ্গ ডেলিভারি ঠিকানা লিখুন', 'error');
      return;
    }

    const isSignedInOrder = Boolean(firebaseUser && currentUser);
    const resolvedEmail = isSignedInOrder
      ? (firebaseUser?.email || currentUser?.email || checkoutEmail.trim())
      : checkoutEmail.trim();

    setIsPlacingOrder(true);
    try {
      const orderItems: OrderItem[] = cart.map((i) => ({
        productId: i.product.id,
        name: i.product.name,
        price: i.product.price,
        unit: i.product.unit,
        quantity: i.quantity,
        image: i.product.image
      }));

      const created = await createOrderDoc({
        userId: isSignedInOrder ? firebaseUser!.uid : undefined,
        isGuest: !isSignedInOrder,
        customerName: checkoutName.trim(),
        customerEmail: resolvedEmail || undefined,
        marketingOptIn,
        phone: checkoutPhone.trim(),
        address: checkoutAddress.trim(),
        notes: checkoutNotes.trim() || undefined,
        items: orderItems,
        subtotal: cartSubtotal,
        discount: discountAmount,
        deliveryFee: actualDeliveryFee,
        total: cartTotal,
        couponCode: appliedCoupon?.code
      });

      if (isSignedInOrder && firebaseUser && currentUser) {
        // Optionally sync marketing opt-in and phone if missing
        const nextPhone = currentUser.phone || checkoutPhone.trim();
        if (
          currentUser.marketingOptIn !== marketingOptIn ||
          currentUser.phone !== nextPhone
        ) {
          try {
            await updateUserProfileInfo(firebaseUser.uid, {
              name: currentUser.name,
              phone: nextPhone,
              marketingOptIn
            });
            setCurrentUser((prev) =>
              prev ? { ...prev, phone: nextPhone, marketingOptIn } : prev
            );
          } catch {
            // non-blocking
          }
        }

        // Optionally save new address into user's /addresses subcollection
        if (saveAddressToProfile) {
          const exists = currentUser.addresses.some(
            (a) => a.address.trim() === checkoutAddress.trim()
          );
          if (!exists) {
            try {
              const added = await addUserAddress(firebaseUser.uid, {
                label: 'বাসা',
                address: checkoutAddress.trim(),
                isDefault: currentUser.addresses.length === 0
              });
              setCurrentUser((prev) =>
                prev ? { ...prev, addresses: [...prev.addresses, added] } : prev
              );
            } catch {
              // non-blocking
            }
          }
        }

        setUserOrders((prev) => [created, ...prev]);
      }

      setLastOrder(created);
      setCart([]);
      setAppliedCoupon(null);
      setCheckoutNotes('');
      setView('ORDER_SUCCESS');
      window.scrollTo(0, 0);
      confetti({ particleCount: 90, spread: 60, origin: { y: 0.65 } });
    } catch {
      showToast('অর্ডার সম্পন্ন করতে সমস্যা হয়েছে', 'error');
    } finally {
      setIsPlacingOrder(false);
    }
  };

  const handleSubmitCustomerReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !currentUser) {
      setIsAuthOpen(true);
      return;
    }
    if (reviewComment.trim().length < 5) {
      showToast('কমপক্ষে ৫ অক্ষরের মতামত লিখুন', 'error');
      return;
    }
    setSubmittingReview(true);
    try {
      await createReviewDoc(
        {
          customerName: currentUser.name,
          location: reviewLocation.trim() || 'বদলগাছী, নওগাঁ',
          rating: reviewRating,
          comment: reviewComment.trim(),
          isApproved: false
        },
        { asAdmin: false, uid: firebaseUser.uid }
      );
      setReviewComment('');
      showToast('ধন্যবাদ! অ্যাডমিন অনুমোদনের পর আপনার মতামত প্রকাশিত হবে।');
    } catch {
      showToast('মতামত জমা দিতে সমস্যা হয়েছে', 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  const activeSlide = slides[currentSlide] || slides[0];
  const cartCount = cart.reduce((sum, i) => sum + i.quantity, 0);

  if (isLoadingStore || !authReady) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#F8F9F7]">
        <Loader2 size={28} className="animate-spin text-[#0F5C3F]" />
        <p className="mt-3 text-sm text-[#4B5751]">সামসুল'স গ্রোসরি লোড হচ্ছে...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F9F7] text-[#141C18]">
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      {/* Optional Slim Promotional Bar (<= 36px) */}
      {storeConfig.isAnnouncementActive &&
        storeConfig.announcementText &&
        !announcementDismissed && (
          <div className="bg-[#141C18] text-[#F1F3EF] px-4 h-9 flex items-center justify-center relative text-xs">
            <span className="truncate max-w-[90%]">{storeConfig.announcementText}</span>
            <button
              onClick={() => setAnnouncementDismissed(true)}
              className="absolute right-3 p-1 text-white/70 hover:text-white"
              aria-label="ঘোষণা বন্ধ করুন"
            >
              <X size={14} />
            </button>
          </div>
        )}

      {/* Top Bar Contract: 3 clean single-line zones */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#E2E6E1]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-element brand wordmark */}
          <button
            type="button"
            onClick={() => {
              setView('STORE');
              window.scrollTo(0, 0);
            }}
            className="font-display text-xl sm:text-2xl text-[#0F5C3F] whitespace-nowrap shrink-0 tracking-tight"
          >
            {storeConfig.storeName}
          </button>

          {/* Zone 2: Clean typographic nav links */}
          <nav className="hidden lg:flex items-center gap-7 text-sm font-medium text-[#4B5751]">
            <button
              onClick={() => {
                setView('STORE');
                window.scrollTo(0, 0);
              }}
              className={`hover:text-[#141C18] transition-colors whitespace-nowrap shrink-0 pb-0.5 ${
                view === 'STORE' ? 'text-[#0F5C3F] border-b border-[#0F5C3F]' : ''
              }`}
            >
              হোম
            </button>
            <button
              onClick={() => {
                if (currentUser) {
                  setView('MY_ORDERS');
                  window.scrollTo(0, 0);
                } else {
                  setIsAuthOpen(true);
                }
              }}
              className={`hover:text-[#141C18] transition-colors whitespace-nowrap shrink-0 pb-0.5 ${
                view === 'MY_ORDERS' ? 'text-[#0F5C3F] border-b border-[#0F5C3F]' : ''
              }`}
            >
              আমার অর্ডার
            </button>
            <button
              onClick={() => {
                setView('ABOUT');
                window.scrollTo(0, 0);
              }}
              className={`hover:text-[#141C18] transition-colors whitespace-nowrap shrink-0 pb-0.5 ${
                view === 'ABOUT' ? 'text-[#0F5C3F] border-b border-[#0F5C3F]' : ''
              }`}
            >
              আমাদের সম্পর্কে
            </button>
            <button
              onClick={() => {
                setView('ADMIN');
                window.scrollTo(0, 0);
              }}
              className={`hover:text-[#141C18] transition-colors whitespace-nowrap shrink-0 pb-0.5 ${
                view === 'ADMIN' ? 'text-[#0F5C3F] border-b border-[#0F5C3F]' : ''
              }`}
            >
              অ্যাডমিন
            </button>
            <button
              onClick={() => {
                if (currentUser) {
                  setView('PROFILE');
                  window.scrollTo(0, 0);
                } else {
                  setIsAuthOpen(true);
                }
              }}
              className={`hover:text-[#141C18] transition-colors whitespace-nowrap shrink-0 pb-0.5 ${
                view === 'PROFILE' ? 'text-[#0F5C3F] border-b border-[#0F5C3F]' : ''
              }`}
            >
              {currentUser ? 'অ্যাকাউন্ট' : 'লগইন'}
            </button>
          </nav>

          {/* Zone 3: Primary Bag Action (+ mobile menu toggle) */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => setIsCartOpen(true)}
              className="h-10 px-4 bg-[#0F5C3F] hover:bg-[#0B4630] text-white rounded-lg text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
            >
              <ShoppingBag size={16} />
              <span className="tabular-nums">ব্যাগ ({cartCount})</span>
            </button>
            <button
              className="lg:hidden p-2 text-[#141C18] hover:bg-[#F1F3EF] rounded-lg"
              onClick={() => setIsMobileMenuOpen(true)}
              aria-label="মেনু"
            >
              <Menu size={22} />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Drawer */}
      {isMobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-[70] bg-white p-6 flex flex-col justify-between animate-fade-in">
          <div>
            <div className="flex items-center justify-between pb-5 border-b border-[#E2E6E1]">
              <span className="font-display text-xl text-[#0F5C3F]">{storeConfig.storeName}</span>
              <button onClick={() => setIsMobileMenuOpen(false)} aria-label="বন্ধ করুন">
                <X size={24} />
              </button>
            </div>
            <nav className="flex flex-col divide-y divide-[#E2E6E1] mt-2 text-base font-medium">
              <button
                onClick={() => {
                  setView('STORE');
                  setIsMobileMenuOpen(false);
                }}
                className="py-4 text-left"
              >
                হোম
              </button>
              <button
                onClick={() => {
                  if (currentUser) setView('MY_ORDERS');
                  else setIsAuthOpen(true);
                  setIsMobileMenuOpen(false);
                }}
                className="py-4 text-left"
              >
                আমার অর্ডার
              </button>
              <button
                onClick={() => {
                  if (currentUser) setView('PROFILE');
                  else setIsAuthOpen(true);
                  setIsMobileMenuOpen(false);
                }}
                className="py-4 text-left"
              >
                {currentUser ? `${currentUser.name} (প্রোফাইল)` : 'লগইন করুন'}
              </button>
              <button
                onClick={() => {
                  setView('ABOUT');
                  setIsMobileMenuOpen(false);
                }}
                className="py-4 text-left"
              >
                আমাদের সম্পর্কে
              </button>
              <button
                onClick={() => {
                  setView('ADMIN');
                  setIsMobileMenuOpen(false);
                }}
                className="py-4 text-left"
              >
                অ্যাডমিন প্যানেল
              </button>
            </nav>
          </div>
          {currentUser && (
            <button
              onClick={() => {
                handleLogout();
                setIsMobileMenuOpen(false);
              }}
              className="h-11 rounded-lg border border-red-200 text-red-700 font-semibold text-sm"
            >
              লগআউট
            </button>
          )}
        </div>
      )}

      <main className="flex-1">
        {view === 'STORE' && (
          <div className="animate-fade-in">
            {/* Section 1: Storefront Hero */}
            {activeSlide && (
              <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 sm:pt-8">
                <div className="relative rounded-3xl overflow-hidden border border-[#E2E6E1] bg-[#141C18] min-h-[340px] sm:min-h-[460px] flex items-end">
                  <SmartImage
                    src={activeSlide.image}
                    alt={activeSlide.title}
                    className="absolute inset-0 w-full h-full object-cover"
                    loading="eager"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-black/10" />

                  <div className="relative z-10 w-full p-6 sm:p-12 lg:p-16 flex flex-col md:flex-row md:items-end justify-between gap-6">
                    <div className="max-w-2xl">
                      <p className="text-xs sm:text-sm text-emerald-200 font-medium mb-2.5">
                        {storeConfig.address} · ১ ঘণ্টায় ডেলিভারি
                      </p>
                      <h1 className="font-display text-3xl sm:text-5xl text-white leading-[1.18] [text-wrap:balance]">
                        {activeSlide.title}
                      </h1>
                      <p className="text-sm sm:text-base text-white/85 mt-3.5 max-w-xl leading-relaxed">
                        {activeSlide.subtitle}
                      </p>
                      <div className="mt-6 flex flex-wrap items-center gap-3">
                        <button
                          onClick={() =>
                            document
                              .getElementById('catalog')
                              ?.scrollIntoView({ behavior: 'smooth' })
                          }
                          className="h-11 px-6 bg-white hover:bg-[#F1F3EF] text-[#141C18] rounded-xl text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
                        >
                          <span>{activeSlide.buttonText}</span>
                          <ArrowRight size={16} />
                        </button>
                      </div>
                    </div>

                    {slides.length > 1 && (
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          onClick={() =>
                            setCurrentSlide((prev) => (prev - 1 + slides.length) % slides.length)
                          }
                          className="w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center backdrop-blur-sm transition-colors"
                          aria-label="পূর্ববর্তী"
                        >
                          <ChevronLeft size={18} />
                        </button>
                        <button
                          onClick={() => setCurrentSlide((prev) => (prev + 1) % slides.length)}
                          className="w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center backdrop-blur-sm transition-colors"
                          aria-label="পরবর্তী"
                        >
                          <ChevronRight size={18} />
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Full-width quiet service strip below hero */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-8 py-6 mt-2 border-b border-[#E2E6E1] text-sm">
                  <div className="flex items-center gap-3">
                    <Clock size={18} className="text-[#0F5C3F] shrink-0" />
                    <div>
                      <p className="font-semibold text-[#141C18]">১ ঘণ্টায় হোম ডেলিভারি</p>
                      <p className="text-xs text-[#6C7771]">বদলগাছী সদরের ভেতরে দ্রুত সেবা</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <ShieldCheck size={18} className="text-[#0F5C3F] shrink-0" />
                    <div>
                      <p className="font-semibold text-[#141C18]">ক্যাশ অন ডেলিভারি</p>
                      <p className="text-xs text-[#6C7771]">পণ্য বুঝে পেয়ে মূল্য পরিশোধ</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Truck size={18} className="text-[#0F5C3F] shrink-0" />
                    <div>
                      <p className="font-semibold text-[#141C18]">
                        ৳{storeConfig.freeDeliveryMin}+ অর্ডারে ফ্রি ডেলিভারি
                      </p>
                      <p className="text-xs text-[#6C7771]">সাধারণ চার্জ মাত্র ৳{storeConfig.deliveryFee}</p>
                    </div>
                  </div>
                </div>
              </section>
            )}

            {/* Section 2: Featured & Filterable Product Catalog */}
            <section id="catalog" className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-6">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div>
                  <h2 className="font-display text-3xl text-[#141C18]">নিত্যপ্রয়োজনীয় পণ্যসমূহ</h2>
                  <p className="text-sm text-[#6C7771] mt-1 tabular-nums">
                    {filteredProducts.length}টি পণ্য প্রদর্শিত হচ্ছে
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full md:w-auto">
                  <div className="relative flex-1 sm:w-64">
                    <Search
                      size={16}
                      className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6C7771]"
                    />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="পণ্য খুঁজুন..."
                      className="w-full h-10 pl-10 pr-3 bg-white border border-[#E2E6E1] focus:border-[#0F5C3F] rounded-lg text-sm outline-none"
                    />
                  </div>
                  <select
                    value={sortBy}
                    onChange={(e) =>
                      setSortBy(e.target.value as 'DEFAULT' | 'PRICE_ASC' | 'PRICE_DESC')
                    }
                    className="h-10 px-3 bg-white border border-[#E2E6E1] focus:border-[#0F5C3F] rounded-lg text-sm text-[#141C18] outline-none"
                    aria-label="দাম অনুযায়ী সাজান"
                  >
                    <option value="DEFAULT">সাজানো: ডিফল্ট</option>
                    <option value="PRICE_ASC">দাম: কম থেকে বেশি</option>
                    <option value="PRICE_DESC">দাম: বেশি থেকে কম</option>
                  </select>
                </div>
              </div>

              {/* Clean Segmented Category Filter Bar */}
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
                <button
                  onClick={() => {
                    setShowOffersOnly(!showOffersOnly);
                    if (!showOffersOnly) setActiveCategory(Category.ALL);
                  }}
                  className={`h-9 px-4 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    showOffersOnly
                      ? 'bg-[#141C18] text-white'
                      : 'bg-white border border-[#E2E6E1] text-[#141C18] hover:border-[#0F5C3F]'
                  }`}
                >
                  বিশেষ অফার
                </button>
                {Object.values(Category).map((cat) => (
                  <button
                    key={cat}
                    onClick={() => {
                      setActiveCategory(cat);
                      setShowOffersOnly(false);
                    }}
                    className={`h-9 px-4 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      activeCategory === cat && !showOffersOnly
                        ? 'bg-[#0F5C3F] text-white'
                        : 'bg-white border border-[#E2E6E1] text-[#4B5751] hover:text-[#141C18]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              {filteredProducts.length === 0 ? (
                <div className="py-20 text-center bg-white border border-[#E2E6E1] rounded-2xl">
                  <Search size={32} className="mx-auto text-[#6C7771] mb-3" />
                  <p className="text-base font-medium text-[#141C18]">কোনো পণ্য পাওয়া যায়নি</p>
                  <button
                    onClick={() => {
                      setSearchQuery('');
                      setActiveCategory(Category.ALL);
                      setShowOffersOnly(false);
                    }}
                    className="mt-3 text-sm font-semibold text-[#0F5C3F] hover:underline"
                  >
                    সব পণ্য দেখুন
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
                  {filteredProducts.map((p) => (
                    <ProductCard
                      key={p.id}
                      product={p}
                      onAddToCart={addToCart}
                      onQuickView={() => setSelectedProduct(p)}
                    />
                  ))}
                </div>
              )}
            </section>

            {/* Section 3: Customer Reviews + Submit Review */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12 border-t border-[#E2E6E1] space-y-10">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold text-[#0F5C3F] mb-1">গ্রাহকদের অভিজ্ঞতা</p>
                  <h2 className="font-display text-3xl text-[#141C18]">
                    স্থানীয় গ্রাহকদের মতামত
                  </h2>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {reviews.slice(0, 6).map((r) => (
                  <article
                    key={r.id}
                    className="bg-white border border-[#E2E6E1] rounded-2xl p-6 flex flex-col justify-between gap-5"
                  >
                    <div className="space-y-3">
                      <div className="flex text-amber-600 gap-0.5">
                        {[...Array(Math.min(5, Math.max(1, r.rating)))].map((_, i) => (
                          <Star key={i} size={14} fill="currentColor" />
                        ))}
                      </div>
                      <p className="text-sm text-[#141C18] leading-relaxed">“{r.comment}”</p>
                    </div>
                    <div className="pt-4 border-t border-[#F1F3EF]">
                      <p className="text-sm font-semibold text-[#141C18]">{r.customerName}</p>
                      <p className="text-xs text-[#6C7771]">{r.location}</p>
                    </div>
                  </article>
                ))}
              </div>

              {/* Clean Review Submission Strip */}
              <div className="bg-white border border-[#E2E6E1] rounded-2xl p-6 sm:p-8">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                  <div className="max-w-md">
                    <h3 className="font-display text-xl text-[#141C18]">আপনার অভিজ্ঞতা শেয়ার করুন</h3>
                    <p className="text-sm text-[#4B5751] mt-1">
                      আমাদের সেবা ও পণ্যের মান সম্পর্কে আপনার মতামত জানান।
                    </p>
                  </div>

                  {!currentUser ? (
                    <button
                      onClick={() => setIsAuthOpen(true)}
                      className="h-10 px-5 bg-[#141C18] hover:bg-[#0F5C3F] text-white rounded-lg text-sm font-semibold transition-colors whitespace-nowrap self-start lg:self-center"
                    >
                      মতামত দিতে লগইন করুন
                    </button>
                  ) : (
                    <form
                      onSubmit={handleSubmitCustomerReview}
                      className="flex-1 grid grid-cols-1 sm:grid-cols-12 gap-3"
                    >
                      <select
                        value={reviewRating}
                        onChange={(e) => setReviewRating(Number(e.target.value))}
                        className="sm:col-span-2 h-10 px-3 bg-[#F8F9F7] border border-[#E2E6E1] rounded-lg text-sm outline-none"
                      >
                        <option value={5}>৫ স্টার</option>
                        <option value={4}>৪ স্টার</option>
                        <option value={3}>৩ স্টার</option>
                      </select>
                      <input
                        maxLength={100}
                        value={reviewLocation}
                        onChange={(e) => setReviewLocation(e.target.value)}
                        placeholder="আপনার এলাকা"
                        className="sm:col-span-3 h-10 px-3 bg-[#F8F9F7] border border-[#E2E6E1] rounded-lg text-sm outline-none"
                      />
                      <input
                        required
                        minLength={5}
                        maxLength={500}
                        value={reviewComment}
                        onChange={(e) => setReviewComment(e.target.value)}
                        placeholder="আপনার মতামত লিখুন..."
                        className="sm:col-span-5 h-10 px-3 bg-[#F8F9F7] border border-[#E2E6E1] rounded-lg text-sm outline-none"
                      />
                      <button
                        type="submit"
                        disabled={submittingReview}
                        className="sm:col-span-2 h-10 bg-[#0F5C3F] hover:bg-[#0B4630] text-white rounded-lg text-sm font-semibold transition-colors whitespace-nowrap disabled:opacity-60"
                      >
                        {submittingReview ? 'পাঠানো হচ্ছে...' : 'জমা দিন'}
                      </button>
                    </form>
                  )}
                </div>
              </div>
            </section>
          </div>
        )}

        {view === 'CHECKOUT' && (
          <div className="max-w-5xl mx-auto py-10 px-4 sm:px-6 animate-fade-in">
            <button
              onClick={() => setView('STORE')}
              className="text-sm font-medium text-[#4B5751] hover:text-[#0F5C3F] mb-6 inline-flex items-center gap-1.5"
            >
              <ChevronLeft size={16} /> কেনাকাটায় ফিরে যান
            </button>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-7 bg-white border border-[#E2E6E1] rounded-2xl p-6 sm:p-8 space-y-6">
                <div>
                  <h2 className="font-display text-2xl sm:text-3xl text-[#141C18]">
                    ডেলিভারি তথ্য
                  </h2>
                  <p className="text-sm text-[#6C7771] mt-1">
                    ক্যাশ অন ডেলিভারি · বদলগাছী সদরে ১ ঘণ্টায় পৌঁছে যাবে
                  </p>
                </div>

                {!currentUser ? (
                  <div className="p-4 rounded-xl bg-[#EBF4F0] border border-[#CBE2D6] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-0.5">
                      <p className="text-sm font-semibold text-[#141C18]">
                        চাইলে Gmail দিয়ে দ্রুত লগইন করুন (ঐচ্ছিক)
                      </p>
                      <p className="text-xs text-[#4B5751]">
                        লগইন করলে ঠিকানা সেভ থাকবে ও বিশেষ অফার পাবেন — অথবা নিচে সরাসরি গেস্ট হিসেবেই অর্ডার করুন।
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsAuthOpen(true)}
                      className="h-9 px-4 bg-[#0F5C3F] hover:bg-[#0B4630] text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
                    >
                      <Mail size={14} />
                      <span>Gmail দিয়ে লগইন</span>
                    </button>
                  </div>
                ) : (
                  <div className="px-4 py-3 rounded-xl bg-[#F8F9F7] border border-[#E2E6E1] flex items-center justify-between gap-3 text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <CheckCircle size={15} className="text-[#0F5C3F] shrink-0" />
                      <span className="text-[#4B5751] truncate">
                        লগইন করা অ্যাকাউন্ট: <strong className="text-[#141C18]">{currentUser.email}</strong>
                      </span>
                    </div>
                  </div>
                )}

                <form onSubmit={placeOrder} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-medium text-[#4B5751] block mb-1">
                        আপনার নাম *
                      </label>
                      <input
                        required
                        maxLength={100}
                        value={checkoutName}
                        onChange={(e) => setCheckoutName(e.target.value)}
                        placeholder="যেমন: মোঃ রাশেদুল ইসলাম"
                        className="w-full h-11 px-3.5 bg-[#F8F9F7] border border-[#E2E6E1] focus:border-[#0F5C3F] rounded-lg text-sm outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-[#4B5751] block mb-1">
                        মোবাইল নম্বর *
                      </label>
                      <input
                        required
                        type="tel"
                        minLength={10}
                        maxLength={20}
                        value={checkoutPhone}
                        onChange={(e) => setCheckoutPhone(e.target.value)}
                        placeholder="017XXXXXXXX"
                        className="w-full h-11 px-3.5 bg-[#F8F9F7] border border-[#E2E6E1] focus:border-[#0F5C3F] rounded-lg text-sm font-mono-tabular outline-none"
                      />
                    </div>
                  </div>

                  {currentUser && currentUser.addresses.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-xs font-medium text-[#4B5751]">সংরক্ষিত ঠিকানা বেছে নিন</p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {currentUser.addresses.map((addr) => (
                          <button
                            key={addr.id}
                            type="button"
                            onClick={() => setCheckoutAddress(addr.address)}
                            className={`p-3 rounded-lg border text-left text-xs transition-colors ${
                              checkoutAddress === addr.address
                                ? 'border-[#0F5C3F] bg-[#EBF4F0]/50'
                                : 'border-[#E2E6E1] bg-white hover:border-[#0F5C3F]/50'
                            }`}
                          >
                            <span className="font-semibold text-[#141C18] block">
                              {addr.label}
                            </span>
                            <span className="text-[#4B5751] line-clamp-1 mt-0.5">
                              {addr.address}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="text-xs font-medium text-[#4B5751] block mb-1">
                      পূর্ণাঙ্গ ডেলিভারি ঠিকানা *
                    </label>
                    <textarea
                      required
                      rows={3}
                      minLength={5}
                      maxLength={300}
                      value={checkoutAddress}
                      onChange={(e) => setCheckoutAddress(e.target.value)}
                      placeholder="গ্রাম/মহল্লা, বাড়ি নং, বদলগাছী সদর, নওগাঁ"
                      className="w-full p-3.5 bg-[#F8F9F7] border border-[#E2E6E1] focus:border-[#0F5C3F] rounded-lg text-sm outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-medium text-[#4B5751] block mb-1">
                      অতিরিক্ত নির্দেশনা (ঐচ্ছিক)
                    </label>
                    <input
                      maxLength={300}
                      value={checkoutNotes}
                      onChange={(e) => setCheckoutNotes(e.target.value)}
                      placeholder="যেমন: সন্ধ্যার আগে ডেলিভারি করলে ভালো হয়"
                      className="w-full h-11 px-3.5 bg-[#F8F9F7] border border-[#E2E6E1] focus:border-[#0F5C3F] rounded-lg text-sm outline-none"
                    />
                  </div>

                  {!currentUser && (
                    <div>
                      <label className="text-xs font-medium text-[#4B5751] block mb-1">
                        ইমেইল ঠিকানা (ঐচ্ছিক — বিশেষ অফার ও রসিদের জন্য)
                      </label>
                      <input
                        type="email"
                        maxLength={160}
                        value={checkoutEmail}
                        onChange={(e) => setCheckoutEmail(e.target.value)}
                        placeholder="example@gmail.com"
                        className="w-full h-11 px-3.5 bg-[#F8F9F7] border border-[#E2E6E1] focus:border-[#0F5C3F] rounded-lg text-sm outline-none"
                      />
                    </div>
                  )}

                  <div className="space-y-2.5 pt-1">
                    {currentUser && (
                      <label className="flex items-center gap-2 text-xs text-[#4B5751] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={saveAddressToProfile}
                          onChange={(e) => setSaveAddressToProfile(e.target.checked)}
                          className="w-4 h-4 accent-[#0F5C3F]"
                        />
                        <span>এই ঠিকানাটি ভবিষ্যতের জন্য প্রোফাইলে সংরক্ষণ করুন</span>
                      </label>
                    )}

                    <label className="flex items-center gap-2 text-xs text-[#4B5751] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={marketingOptIn}
                        onChange={(e) => setMarketingOptIn(e.target.checked)}
                        className="w-4 h-4 accent-[#0F5C3F]"
                      />
                      <span>ভবিষ্যতের বিশেষ অফার, কুপন ও ছাড়ের খবর ইমেইল/ফোনে পেতে চাই</span>
                    </label>
                  </div>

                  <button
                    type="submit"
                    disabled={isPlacingOrder || cart.length === 0}
                    className="w-full h-12 bg-[#0F5C3F] hover:bg-[#0B4630] text-white rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
                  >
                    {isPlacingOrder && <Loader2 size={16} className="animate-spin" />}
                    <span className="tabular-nums">অর্ডার কনফার্ম করুন · ৳{cartTotal}</span>
                  </button>
                </form>
              </div>

              {/* Sticky Order Summary */}
              <aside className="lg:col-span-5 bg-white border border-[#E2E6E1] rounded-2xl p-6 space-y-5 lg:sticky lg:top-24">
                <div className="flex items-center justify-between pb-3 border-b border-[#E2E6E1]">
                  <h3 className="font-display text-xl text-[#141C18]">অর্ডার বিবরণ</h3>
                  <span className="text-xs text-[#6C7771] tabular-nums">{cart.length}টি আইটেম</span>
                </div>

                <div className="space-y-3 max-h-64 overflow-y-auto no-scrollbar">
                  {cart.map((item) => (
                    <div key={item.product.id} className="flex items-center justify-between gap-3 text-sm">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-11 h-11 rounded-lg overflow-hidden border border-[#E2E6E1] shrink-0">
                          <ProductImage
                            src={item.product.image}
                            alt={item.product.name}
                            category={item.product.category}
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium text-[#141C18] truncate">{item.product.name}</p>
                          <p className="text-xs text-[#6C7771] tabular-nums">
                            ৳{item.product.price} × {item.quantity}
                          </p>
                        </div>
                      </div>
                      <span className="font-mono-tabular font-semibold text-[#141C18] shrink-0">
                        ৳{item.product.price * item.quantity}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="pt-4 border-t border-[#E2E6E1] space-y-2 text-sm text-[#4B5751]">
                  <div className="flex justify-between">
                    <span>সাবটোটাল</span>
                    <span className="font-mono-tabular text-[#141C18]">৳{cartSubtotal}</span>
                  </div>
                  {discountAmount > 0 && (
                    <div className="flex justify-between text-[#0F5C3F]">
                      <span>কুপন ({appliedCoupon?.code})</span>
                      <span className="font-mono-tabular">-৳{discountAmount}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span>ডেলিভারি চার্জ</span>
                    <span className="font-mono-tabular text-[#141C18]">
                      {actualDeliveryFee === 0 ? 'ফ্রি' : `৳${actualDeliveryFee}`}
                    </span>
                  </div>
                  <div className="flex justify-between items-baseline pt-3 border-t border-[#E2E6E1] text-[#141C18]">
                    <span className="font-semibold">সর্বমোট প্রদেয়</span>
                    <span className="font-mono-tabular text-2xl font-semibold">৳{cartTotal}</span>
                  </div>
                </div>
              </aside>
            </div>
          </div>
        )}

        {view === 'ORDER_SUCCESS' && (
          <div className="max-w-lg mx-auto py-16 px-4 text-center animate-fade-in space-y-6">
            <div className="w-14 h-14 rounded-2xl bg-[#EBF4F0] text-[#0F5C3F] flex items-center justify-center mx-auto">
              <CheckCircle size={28} />
            </div>
            <div>
              <h2 className="font-display text-3xl text-[#141C18]">অর্ডার সফলভাবে গৃহীত হয়েছে</h2>
              {lastOrder && (
                <div className="mt-4 p-4 rounded-xl bg-white border border-[#E2E6E1] text-left text-sm space-y-1.5">
                  <div className="flex justify-between">
                    <span className="text-[#6C7771]">অর্ডার নম্বর</span>
                    <span className="font-mono-tabular font-semibold text-[#141C18]">
                      #{lastOrder.id.slice(-6).toUpperCase()}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#6C7771]">গ্রাহক</span>
                    <span className="font-medium text-[#141C18]">{lastOrder.customerName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#6C7771]">মোবাইল</span>
                    <span className="font-mono-tabular text-[#141C18]">{lastOrder.phone}</span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-[#E2E6E1]">
                    <span className="font-medium text-[#141C18]">সর্বমোট বিল (COD)</span>
                    <span className="font-mono-tabular font-semibold text-[#0F5C3F]">
                      ৳{lastOrder.total}
                    </span>
                  </div>
                </div>
              )}
              <p className="text-sm text-[#6C7771] mt-4 leading-relaxed">
                ধন্যবাদ! আমাদের প্রতিনিধি শীঘ্রই আপনাকে কল করে নিশ্চিত করবেন এবং নির্ধারিত ঠিকানায় পৌঁছে দেবেন।
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              {currentUser ? (
                <button
                  onClick={() => setView('MY_ORDERS')}
                  className="h-11 px-5 border border-[#E2E6E1] bg-white hover:border-[#0F5C3F] rounded-xl text-sm font-semibold text-[#141C18] transition-colors"
                >
                  অর্ডার ট্র্যাক করুন
                </button>
              ) : (
                <button
                  onClick={() => setIsAuthOpen(true)}
                  className="h-11 px-5 border border-[#E2E6E1] bg-white hover:border-[#0F5C3F] rounded-xl text-sm font-semibold text-[#141C18] transition-colors"
                >
                  ভবিষ্যতে দ্রুত অর্ডারে Gmail লগইন
                </button>
              )}
              <button
                onClick={() => setView('STORE')}
                className="h-11 px-6 bg-[#0F5C3F] hover:bg-[#0B4630] text-white rounded-xl text-sm font-semibold transition-colors"
              >
                আরও কেনাকাটা করুন
              </button>
            </div>
          </div>
        )}

        {view === 'PROFILE' && currentUser && (
          <UserProfileView
            user={currentUser}
            onUpdateUser={setCurrentUser}
            onLogout={handleLogout}
            onBackToStore={() => setView('STORE')}
            showToast={showToast}
          />
        )}

        {view === 'MY_ORDERS' && (
          <OrderHistory
            orders={userOrders}
            onReorder={handleReorder}
            onCancelOrder={handleCancelOrder}
            onBackToStore={() => setView('STORE')}
          />
        )}

        {view === 'ABOUT' && (
          <div className="max-w-3xl mx-auto py-14 px-4 sm:px-6 animate-fade-in space-y-8">
            <div className="text-center space-y-2">
              <p className="text-xs font-semibold text-[#0F5C3F]">আমাদের পরিচয়</p>
              <h2 className="font-display text-4xl text-[#141C18]">{storeConfig.storeName}</h2>
            </div>

            <div className="bg-white border border-[#E2E6E1] rounded-2xl p-8 space-y-6">
              <p className="text-base text-[#4B5751] leading-relaxed">
                বদলগাছী, নওগাঁর মানুষের দৈনন্দিন বাজার সহজ ও নির্ভরযোগ্য করতে আমাদের এই উদ্যোগ। স্থানীয় কৃষক এবং বিশ্বস্ত পাইকারি উৎস থেকে সতেজ চাল, তেল, শাক-সবজি ও গৃহস্থালি পণ্য বাছাই করে সরাসরি আপনার ঘরের দরজায় পৌঁছে দেওয়া হয়।
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#E2E6E1]">
                <div className="pt-4">
                  <h4 className="font-semibold text-[#141C18] mb-1">দ্রুততম ডেলিভারি</h4>
                  <p className="text-sm text-[#4B5751] leading-relaxed">
                    বদলগাছী সদরের ভেতর অর্ডারের ১ ঘণ্টার মধ্যে পণ্য পৌঁছে দেওয়ার চেষ্টা করি।
                  </p>
                </div>
                <div className="pt-4">
                  <h4 className="font-semibold text-[#141C18] mb-1">মান ও ন্যায্য মূল্য</h4>
                  <p className="text-sm text-[#4B5751] leading-relaxed">
                    সঠিক ওজন, খাঁটি পণ্য এবং বাজারদরের সাথে সামঞ্জস্যপূর্ণ মূল্য নিশ্চিত করি।
                  </p>
                </div>
              </div>
              <div className="pt-4 border-t border-[#E2E6E1] flex flex-wrap gap-6 text-sm text-[#4B5751]">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin size={15} className="text-[#0F5C3F]" /> {storeConfig.address}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Phone size={15} className="text-[#0F5C3F]" /> {storeConfig.phone}
                </span>
              </div>
            </div>
          </div>
        )}

        {view === 'ADMIN' && (
          <AdminPanel
            isSignedIn={Boolean(firebaseUser)}
            isAdmin={isAdmin}
            userEmail={firebaseUser?.email || undefined}
            products={products}
            slides={slides}
            storeConfig={storeConfig}
            setStoreConfig={setStoreConfig}
            onRefreshStorefront={loadStorefrontData}
            showToast={showToast}
          />
        )}
      </main>

      {/* Product Detail Modal */}
      {selectedProduct &&
        (() => {
          const isOutOfStock = selectedProduct.stock <= 0;
          const shareUrl = `${window.location.origin}${window.location.pathname}?product=${selectedProduct.id}`;

          const handleCopyLink = async () => {
            try {
              await navigator.clipboard.writeText(shareUrl);
              setCopiedLink(true);
              showToast('পণ্যের লিংক কপি হয়েছে');
              setTimeout(() => setCopiedLink(false), 2000);
            } catch {
              showToast('লিংক কপি করা যায়নি', 'error');
            }
          };

          return (
            <div
              className="fixed inset-0 z-[100] bg-[#141C18]/50 backdrop-blur-sm flex items-center justify-center p-4"
              onClick={() => setSelectedProduct(null)}
            >
              <div
                className="bg-white border border-[#E2E6E1] rounded-2xl w-full max-w-3xl overflow-hidden grid grid-cols-1 md:grid-cols-2 animate-fade-in"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="relative aspect-[4/3] md:aspect-auto md:h-full bg-[#F1F3EF]">
                  <ProductImage
                    src={selectedProduct.image}
                    alt={selectedProduct.name}
                    category={selectedProduct.category}
                  />
                  <button
                    onClick={() => setSelectedProduct(null)}
                    className="md:hidden absolute top-3 right-3 w-9 h-9 rounded-full bg-white/90 text-[#141C18] flex items-center justify-center"
                  >
                    <X size={18} />
                  </button>
                </div>

                <div className="p-6 sm:p-8 flex flex-col justify-between gap-6">
                  <div className="space-y-4">
                    <div className="flex items-start justify-between gap-4">
                      <p className="text-xs text-[#6C7771]">
                        {selectedProduct.category} · প্রতি {selectedProduct.unit}
                      </p>
                      <button
                        onClick={() => setSelectedProduct(null)}
                        className="hidden md:block p-1 text-[#6C7771] hover:text-[#141C18]"
                      >
                        <X size={20} />
                      </button>
                    </div>

                    <h3 className="font-display text-2xl sm:text-3xl text-[#141C18] leading-snug">
                      {selectedProduct.name}
                    </h3>

                    <p className="text-sm text-[#4B5751] leading-relaxed">
                      {selectedProduct.description}
                    </p>

                    <div className="flex items-baseline gap-2.5 pt-2">
                      <span className="font-mono-tabular text-3xl font-semibold text-[#141C18]">
                        ৳{selectedProduct.price}
                      </span>
                      {selectedProduct.originalPrice &&
                        selectedProduct.originalPrice > selectedProduct.price && (
                          <span className="font-mono-tabular text-sm text-[#6C7771] line-through">
                            ৳{selectedProduct.originalPrice}
                          </span>
                        )}
                    </div>

                    <p className={`text-xs font-medium ${isOutOfStock ? 'text-red-700' : 'text-[#0F5C3F]'}`}>
                      {isOutOfStock
                        ? 'বর্তমানে স্টকে নেই'
                        : `স্টকে আছে (${selectedProduct.stock} ${selectedProduct.unit})`}
                    </p>
                  </div>

                  <div className="space-y-3 pt-4 border-t border-[#E2E6E1]">
                    <button
                      disabled={isOutOfStock}
                      onClick={() => {
                        addToCart(selectedProduct);
                        setSelectedProduct(null);
                        setIsCartOpen(true);
                      }}
                      className={`w-full h-11 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-colors ${
                        isOutOfStock
                          ? 'bg-[#F1F3EF] text-[#6C7771] cursor-not-allowed'
                          : 'bg-[#0F5C3F] hover:bg-[#0B4630] text-white'
                      }`}
                    >
                      <ShoppingBag size={17} />
                      <span>{isOutOfStock ? 'স্টক শেষ' : 'ব্যাগে যোগ করুন'}</span>
                    </button>

                    <button
                      onClick={handleCopyLink}
                      className="w-full h-10 rounded-xl border border-[#E2E6E1] text-xs font-semibold text-[#4B5751] hover:text-[#141C18] inline-flex items-center justify-center gap-1.5 transition-colors"
                    >
                      {copiedLink ? <Check size={14} className="text-[#0F5C3F]" /> : <Share2 size={14} />}
                      <span>{copiedLink ? 'লিংক কপি হয়েছে' : 'পণ্যের লিংক শেয়ার করুন'}</span>
                      {!copiedLink && <Copy size={12} className="opacity-60" />}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })()}

      {/* Calm Footer */}
      <footer className="bg-white border-t border-[#E2E6E1] mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
          <div className="space-y-2">
            <h2 className="font-display text-2xl text-[#0F5C3F]">{storeConfig.storeName}</h2>
            <p className="text-sm text-[#4B5751]">
              {storeConfig.address} · ফোন: {storeConfig.phone}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-sm text-[#4B5751]">
            <button onClick={() => setView('STORE')} className="hover:text-[#0F5C3F]">
              হোম
            </button>
            <button onClick={() => setView('ABOUT')} className="hover:text-[#0F5C3F]">
              আমাদের সম্পর্কে
            </button>
            <button onClick={() => setView('ADMIN')} className="hover:text-[#0F5C3F]">
              অ্যাডমিন
            </button>
            <a
              href={`https://wa.me/88${storeConfig.whatsapp.replace(/[^0-9]/g, '')}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-[#0F5C3F] font-semibold hover:underline"
            >
              <MessageCircle size={15} />
              <span>হোয়াটসঅ্যাপ</span>
            </a>
          </div>
        </div>
        <div className="border-t border-[#E2E6E1] py-5 text-center text-xs text-[#6C7771]">
          © {new Date().getFullYear()} {storeConfig.storeName} · সর্বস্বত্ব সংরক্ষিত
        </div>
      </footer>

      <CartSidebar
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        cart={cart}
        updateQuantity={(id, delta) =>
          setCart((prev) =>
            prev.map((i) => {
              if (i.product.id !== id) return i;
              const nextQty = i.quantity + delta;
              if (delta > 0 && nextQty > i.product.stock) {
                showToast('স্টকের চেয়ে বেশি যোগ করা সম্ভব নয়', 'error');
                return i;
              }
              return { ...i, quantity: Math.max(1, nextQty) };
            })
          )
        }
        removeFromCart={(id) => setCart((prev) => prev.filter((i) => i.product.id !== id))}
        onCheckout={() => {
          setIsCartOpen(false);
          setView('CHECKOUT');
          window.scrollTo(0, 0);
        }}
        coupons={coupons}
        appliedCoupon={appliedCoupon}
        setAppliedCoupon={setAppliedCoupon}
        deliveryFee={storeConfig.deliveryFee}
        freeDeliveryMin={storeConfig.freeDeliveryMin}
      />

      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        onAuthSuccess={(profile) => {
          setCurrentUser(profile);
          setCheckoutName((prev) => prev || profile.name);
          setCheckoutPhone((prev) => prev || profile.phone);
          setCheckoutEmail(profile.email || '');
          setMarketingOptIn(profile.marketingOptIn !== false);
          const defaultAddr =
            profile.addresses.find((a) => a.isDefault)?.address || profile.addresses[0]?.address;
          if (defaultAddr) setCheckoutAddress((prev) => prev || defaultAddr);
        }}
        showToast={showToast}
      />
    </div>
  );
};

export default App;
