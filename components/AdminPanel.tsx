import React, { useState, useMemo, useRef } from 'react';
import { Package, ClipboardList, TrendingUp, LogOut, Plus, Trash2, X, Database, Copy, CheckCircle2, RefreshCw, CheckCircle, Settings, Phone, MapPin, Edit, Upload, ImageIcon, Loader2, Search, Tag, MessageSquare, Megaphone, Star } from 'lucide-react';
import { Product, Order, Slide, Category, Coupon, Review, StoreConfig } from '../types';
import { supabase } from '../supabase';
import { INITIAL_PRODUCTS, INITIAL_SLIDES } from '../data';

interface AdminPanelProps {
  products: Product[];
  setProducts: React.Dispatch<React.SetStateAction<Product[]>>;
  slides: Slide[];
  setSlides: React.Dispatch<React.SetStateAction<Slide[]>>;
  orders: Order[];
  setOrders: React.Dispatch<React.SetStateAction<Order[]>>;
  coupons: Coupon[];
  setCoupons: React.Dispatch<React.SetStateAction<Coupon[]>>;
  reviews: Review[];
  setReviews: React.Dispatch<React.SetStateAction<Review[]>>;
  storeConfig: StoreConfig;
  setStoreConfig: React.Dispatch<React.SetStateAction<StoreConfig>>;
  needsSetup?: boolean;
  fetchData: () => Promise<void>;
}

const AdminPanel: React.FC<AdminPanelProps> = ({ 
  products, setProducts, 
  slides, setSlides, 
  orders, setOrders, 
  coupons, setCoupons,
  reviews, setReviews,
  storeConfig, setStoreConfig,
  needsSetup = false, 
  fetchData 
}) => {
  const [activeTab, setActiveTab] = useState<'DASHBOARD' | 'PRODUCTS' | 'ORDERS' | 'COUPONS' | 'REVIEWS' | 'SETTINGS'>(needsSetup ? 'SETTINGS' : 'DASHBOARD');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [password, setPassword] = useState('');
  const [isSeeding, setIsSeeding] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [productForm, setProductForm] = useState({ 
    name: '', 
    price: '', 
    originalPrice: '',
    unit: 'কেজি', 
    category: Category.VEGETABLES, 
    image: '', 
    description: '',
    stock: '0'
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

  const [orderSearchQuery, setOrderSearchQuery] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<'ALL' | 'Pending' | 'Delivered' | 'Cancelled'>('ALL');

  const filteredOrders = useMemo(() => {
    return orders.filter(o => {
      const matchesSearch = (o.customerName || '').toLowerCase().includes(orderSearchQuery.toLowerCase()) || 
                            (o.phone || '').includes(orderSearchQuery) || 
                            (o.address || '').toLowerCase().includes(orderSearchQuery.toLowerCase());
      const matchesStatus = orderStatusFilter === 'ALL' || o.status === orderStatusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [orders, orderSearchQuery, orderStatusFilter]);

  const stats = useMemo(() => {
    const totalSales = orders.filter(o => o.status === 'Delivered').reduce((sum, o) => sum + o.total, 0);
    const pendingOrders = orders.filter(o => o.status === 'Pending').length;
    return { totalSales, pendingOrders, totalOrders: orders.length };
  }, [orders]);

  const sqlSchema = `-- ১. টেবিলগুলো তৈরি করুন
CREATE TABLE products (id uuid DEFAULT gen_random_uuid() PRIMARY KEY, name text, price float8, originalPrice float8, unit text, category text, image text, description text, stock int DEFAULT 0, created_at timestamptz DEFAULT now());
CREATE TABLE slides (id uuid DEFAULT gen_random_uuid() PRIMARY KEY, image text, title text, subtitle text, buttonText text, created_at timestamptz DEFAULT now());
CREATE TABLE orders (id uuid DEFAULT gen_random_uuid() PRIMARY KEY, customerName text, phone text, address text, items jsonb, total float8, status text DEFAULT 'Pending', date timestamptz DEFAULT now());

-- ২. সিকিউরিটি বন্ধ করুন (পাবলিক এক্সেস)
ALTER TABLE products DISABLE ROW LEVEL SECURITY;
ALTER TABLE slides DISABLE ROW LEVEL SECURITY;
ALTER TABLE orders DISABLE ROW LEVEL SECURITY;

-- ৩. স্টোরেজ বাকেট তৈরি করুন (নাম: products)
INSERT INTO storage.buckets (id, name, public)
VALUES ('products', 'products', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Public Select" ON storage.objects;
DROP POLICY IF EXISTS "Public Insert" ON storage.objects;
DROP POLICY IF EXISTS "Public Update" ON storage.objects;
DROP POLICY IF EXISTS "Public Delete" ON storage.objects;

CREATE POLICY "Public Select" ON storage.objects FOR SELECT USING (bucket_id = 'products');
CREATE POLICY "Public Insert" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'products');
CREATE POLICY "Public Update" ON storage.objects FOR UPDATE USING (bucket_id = 'products');
CREATE POLICY "Public Delete" ON storage.objects FOR DELETE USING (bucket_id = 'products');`;

  const seedData = async () => {
    setIsSeeding(true);
    try {
      const shouldClear = confirm(
        "আপনি কি ডাটাবেসের পূর্বের সকল পণ্য মুছে ফেলে প্রতিটি ক্যাটাগরিতে ৫টি করে মোট ৩৫টি নতুন পণ্য লোড করতে চান?\n\n" +
        "[OK] চাপলে পূর্বের সব পণ্য মুছে গিয়ে নতুন ৩৫টি পণ্য সেটআপ হবে।\n" +
        "[Cancel] চাপলে আগের পণ্যগুলো রেখে তার সাথে নতুন পণ্যগুলো যুক্ত হবে।"
      );

      if (shouldClear) {
        await supabase.from('products').delete().neq('id', '00000000-0000-0000-0000-000000000000');
        await supabase.from('slides').delete().neq('id', '00000000-0000-0000-0000-000000000000');
      }

      await supabase.from('products').insert(INITIAL_PRODUCTS.map(({id, ...r}) => r));
      await supabase.from('slides').insert(INITIAL_SLIDES.map(({id, ...r}) => r));
      alert('ডেমো ডেটা সফলভাবে যোগ হয়েছে!');
      fetchData();
    } catch (e) { 
      alert('সেটআপ করতে সমস্যা হয়েছে। ডাটাবেস টেবিল আগে তৈরি করুন।'); 
    } finally { 
      setIsSeeding(false); 
    }
  };

  const deleteProduct = async (id: string) => {
    if (!confirm('আপনি কি এই পণ্যটি মুছে ফেলতে চান?')) return;
    try {
      const { error } = await supabase.from('products').delete().eq('id', id);
      if (error) throw error;
      setProducts(prev => prev.filter(p => p.id !== id));
      alert('পণ্যটি সফলভাবে মুছে ফেলা হয়েছে!');
    } catch (e: any) {
      alert('ডিলিট করতে সমস্যা হয়েছে: ' + (e.message || ''));
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreviewUrl(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const openAddModal = () => {
    setEditingProductId(null);
    setProductForm({ name: '', price: '', originalPrice: '', unit: 'কেজি', category: Category.VEGETABLES, image: '', description: '', stock: '0' });
    setSelectedFile(null);
    setPreviewUrl(null);
    setIsProductModalOpen(true);
  };

  const openEditModal = (product: Product) => {
    setEditingProductId(product.id);
    setProductForm({
      name: product.name,
      price: product.price.toString(),
      originalPrice: product.originalPrice ? product.originalPrice.toString() : '',
      unit: product.unit,
      category: product.category,
      image: product.image,
      description: product.description,
      stock: (product.stock || 0).toString()
    });
    setSelectedFile(null);
    setPreviewUrl(product.image);
    setIsProductModalOpen(true);
  };

  const compressImage = (file: File, maxWidth = 400, maxHeight = 400, quality = 0.7): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = (event) => {
        const img = new Image();
        img.src = event.target?.result as string;
        img.onload = () => {
          const canvas = document.createElement('canvas');
          let width = img.width;
          let height = img.height;

          if (width > height) {
            if (width > maxWidth) {
              height = Math.round((height * maxWidth) / width);
              width = maxWidth;
            }
          } else {
            if (height > maxHeight) {
              width = Math.round((width * maxHeight) / height);
              height = maxHeight;
            }
          }

          canvas.width = width;
          canvas.height = height;

          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(event.target?.result as string);
            return;
          }

          ctx.drawImage(img, 0, 0, width, height);
          const compressedDataUrl = canvas.toDataURL('image/jpeg', quality);
          resolve(compressedDataUrl);
        };
        img.onerror = (err) => reject(err);
      };
      reader.onerror = (err) => reject(err);
    });
  };

  const dataURLtoFile = (dataurl: string, filename: string): File => {
    const arr = dataurl.split(',');
    const mime = arr[0].match(/:(.*?);/)![1];
    const bstr = atob(arr[1]);
    let n = bstr.length;
    const u8arr = new Uint8Array(n);
    while (n--) {
      u8arr[n] = bstr.charCodeAt(n);
    }
    return new File([u8arr], filename, { type: mime });
  };

  const uploadImage = async (file: File): Promise<string> => {
    const fileExt = file.name.split('.').pop();
    const fileName = `${Date.now()}-${Math.random().toString(36).substring(2)}.${fileExt}`;
    const filePath = `product-images/${fileName}`;

    const { error: uploadError } = await supabase.storage
      .from('products')
      .upload(filePath, file, { cacheControl: '3600', upsert: false });

    if (uploadError) throw uploadError;

    const { data } = supabase.storage.from('products').getPublicUrl(filePath);
    return data.publicUrl;
  };

  const saveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile && !productForm.image) {
      alert('দয়া করে একটি ছবি আপলোড করুন');
      return;
    }

    setIsSaving(true);
    try {
      let imageUrl = productForm.image;

      if (selectedFile) {
        try {
          const compressedBase64 = await compressImage(selectedFile);
          try {
            const compressedFile = dataURLtoFile(compressedBase64, selectedFile.name);
            imageUrl = await uploadImage(compressedFile);
          } catch (uploadErr) {
            imageUrl = compressedBase64;
          }
        } catch (compressErr: any) {
          throw new Error(`ছবি প্রসেস করতে ত্রুটি হয়েছে: ${compressErr.message || 'Unknown error'}`);
        }
      }

      const origP = productForm.originalPrice ? parseFloat(productForm.originalPrice) : undefined;
      const payload: any = {
        name: productForm.name,
        price: parseFloat(productForm.price),
        originalPrice: origP,
        unit: productForm.unit,
        category: productForm.category,
        image: imageUrl,
        description: productForm.description,
        stock: parseInt(productForm.stock) || 0,
        isOffer: Boolean(origP && origP > parseFloat(productForm.price))
      };

      const { error } = editingProductId 
        ? await supabase.from('products').update(payload).eq('id', editingProductId)
        : await supabase.from('products').insert([payload]);
      
      if (error) throw error;

      alert(editingProductId ? 'পণ্য আপডেট করা হয়েছে!' : 'নতুন পণ্য যোগ করা হয়েছে!');
      setIsProductModalOpen(false);
      fetchData();
    } catch (error: any) {
      const errorMessage = error.message || 'অজানা একটি সমস্যা হয়েছে।';
      alert(`পণ্য সেভ করা যায়নি: ${errorMessage}`);
    } finally {
      setIsSaving(false);
    }
  };

  const updateOrderStatus = async (id: string, newStatus: 'Pending' | 'Delivered' | 'Cancelled') => {
    try {
      const { error } = await supabase.from('orders').update({ status: newStatus }).eq('id', id);
      if (error) throw error;
      setOrders(prev => prev.map(o => o.id === id ? { ...o, status: newStatus } : o));
    } catch (e: any) {
      alert('স্ট্যাটাস পরিবর্তন করতে ব্যর্থ হয়েছে: ' + e.message);
    }
  };

  // Coupons
  const handleAddCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponForm.code || !couponForm.discountValue) return;

    const newCoupon: Coupon = {
      id: Date.now().toString(),
      code: couponForm.code.trim().toUpperCase(),
      discountType: couponForm.discountType,
      discountValue: parseFloat(couponForm.discountValue),
      minOrderAmount: parseFloat(couponForm.minOrderAmount) || 0,
      isActive: true
    };

    setCoupons(prev => [newCoupon, ...prev]);
    setCouponForm({ code: '', discountType: 'FIXED', discountValue: '', minOrderAmount: '500' });
    alert('নতুন কুপন সফলভাবে যোগ হয়েছে!');
  };

  const handleDeleteCoupon = (id: string) => {
    setCoupons(prev => prev.filter(c => c.id !== id));
  };

  // Reviews
  const handleAddReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewForm.customerName || !reviewForm.comment) return;

    const newReview: Review = {
      id: Date.now().toString(),
      customerName: reviewForm.customerName,
      location: reviewForm.location || 'বদলগাছী, নওগাঁ',
      rating: parseInt(reviewForm.rating),
      comment: reviewForm.comment,
      date: new Date().toISOString().split('T')[0],
      isApproved: true
    };

    setReviews(prev => [newReview, ...prev]);
    setReviewForm({ customerName: '', location: 'বদলগাছী, নওগাঁ', rating: '5', comment: '' });
    alert('রিভিউ যোগ করা হয়েছে!');
  };

  const handleDeleteReview = (id: string) => {
    setReviews(prev => prev.filter(r => r.id !== id));
  };

  if (!isAuthenticated) {
    return (
      <div className="max-w-md mx-auto my-32 p-10 bg-white rounded-[2.5rem] shadow-2xl text-center animate-fade-in border">
        <div className="bg-emerald-600 w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-6 text-white shadow-lg"><Settings size={32}/></div>
        <h2 className="text-2xl font-black mb-6 text-emerald-950">অ্যাডমিন প্যানেল</h2>
        <input type="password" value={password} onChange={e => setPassword(e.target.value)} className="w-full p-4 border-2 focus:border-emerald-500 rounded-2xl mb-4 font-bold outline-none transition-all text-center" placeholder="পাসওয়ার্ড দিন" />
        <button onClick={() => { if(password === 'admin123') setIsAuthenticated(true); else alert('ভুল পাসওয়ার্ড'); }} className="w-full bg-emerald-600 text-white py-4 rounded-2xl font-black text-lg shadow-lg hover:bg-emerald-700 transition-all">প্রবেশ করুন</button>
        <p className="mt-6 text-xs text-gray-400 font-bold uppercase tracking-widest">Default Pass: admin123</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 flex flex-col lg:flex-row gap-8 animate-fade-in">
      <div className="w-full lg:w-72 space-y-2 shrink-0">
        <div className="p-6 bg-emerald-950 rounded-3xl mb-4 text-white">
          <p className="text-[10px] font-black uppercase tracking-[0.2em] text-emerald-400 mb-2">প্রশাসক</p>
          <h2 className="text-xl font-black">অ্যাডমিন ড্যাশবোর্ড</h2>
        </div>
        {[
          { id: 'DASHBOARD', label: 'সারসংক্ষেপ', icon: TrendingUp },
          { id: 'PRODUCTS', label: 'পণ্য তালিকা', icon: Package },
          { id: 'ORDERS', label: 'অর্ডারসমূহ', icon: ClipboardList },
          { id: 'COUPONS', label: 'কুপন কোড', icon: Tag },
          { id: 'REVIEWS', label: 'গ্রাহক মতামত', icon: MessageSquare },
          { id: 'SETTINGS', label: 'দোকান ও সেটিংস', icon: Settings },
        ].map(tab => (
          <button 
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)} 
            className={`w-full text-left px-6 py-4 rounded-2xl font-black flex items-center gap-4 transition-all ${activeTab === tab.id ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-100 translate-x-1' : 'text-gray-500 hover:bg-gray-100'}`}
          >
            <tab.icon size={20}/> {tab.label}
          </button>
        ))}
        <button onClick={() => setIsAuthenticated(false)} className="w-full text-left px-6 py-4 rounded-2xl font-black text-red-500 mt-10 flex items-center gap-4 hover:bg-red-50 transition-all"><LogOut size={20}/> লগআউট</button>
      </div>

      <div className="flex-grow">
        {activeTab === 'DASHBOARD' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-white p-8 rounded-[2rem] shadow-sm border border-gray-100">
                <p className="text-gray-400 font-bold text-xs uppercase mb-1 tracking-widest">মোট ডেলিভারি বিক্রয়</p>
                <p className="text-4xl font-black text-emerald-800">৳ {stats.totalSales}</p>
              </div>
              <div className="bg-white p-8 rounded-[2rem] shadow-sm border border-gray-100">
                <p className="text-gray-400 font-bold text-xs uppercase mb-1 tracking-widest">অপেক্ষমান অর্ডার</p>
                <p className="text-4xl font-black text-amber-500">{stats.pendingOrders}</p>
              </div>
              <div className="bg-white p-8 rounded-[2rem] shadow-sm border border-gray-100">
                <p className="text-gray-400 font-bold text-xs uppercase mb-1 tracking-widest">মোট পণ্য সংখ্যা</p>
                <p className="text-4xl font-black text-gray-800">{products.length}</p>
              </div>
            </div>
            
            <div className="bg-emerald-900 p-10 rounded-[2.5rem] text-white flex flex-col md:flex-row justify-between items-center gap-6">
              <div>
                <h3 className="text-2xl font-black mb-2">মার্কেট স্ট্যাটাস</h3>
                <p className="text-emerald-300 font-medium opacity-80">আপনার শপ এখন সক্রিয় আছে এবং গ্রাহকরা অর্ডার করতে পারছেন।</p>
              </div>
              <button onClick={fetchData} className="bg-emerald-600 px-8 py-3 rounded-xl font-bold flex items-center gap-2 hover:bg-emerald-700 transition-all shadow-xl shadow-emerald-950/20"><RefreshCw size={18}/> রিফ্রেশ করুন</button>
            </div>
          </div>
        )}

        {activeTab === 'PRODUCTS' && (
          <div className="bg-white rounded-[2rem] shadow-sm border border-gray-100 overflow-hidden">
            <div className="p-8 border-b flex justify-between items-center bg-gray-50/50">
              <h3 className="font-black text-xl text-gray-800">পণ্যের ডাটাবেস</h3>
              <button onClick={openAddModal} className="bg-emerald-600 text-white px-6 py-2.5 rounded-xl text-sm font-black flex items-center gap-2 shadow-lg hover:bg-emerald-700 active:scale-95 transition-all"><Plus size={18}/> নতুন পণ্য</button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 text-[10px] uppercase font-black text-gray-400 tracking-widest">
                  <tr><th className="p-6 text-left">নাম</th><th className="p-6 text-center">ক্যাটাগরি</th><th className="p-6 text-right">মূল্য</th><th className="p-6 text-center">অ্যাকশন</th></tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {products.map(p => (
                    <tr key={p.id} className="hover:bg-gray-50 transition-colors">
                      <td className="p-6 flex items-center gap-3">
                        <img src={p.image} className="w-10 h-10 rounded-lg object-cover bg-gray-100" />
                        <div>
                          <div className="font-bold text-gray-800 flex items-center gap-2">
                            {p.name}
                            {p.originalPrice && p.originalPrice > p.price && (
                              <span className="text-[10px] bg-red-100 text-red-600 font-black px-2 py-0.5 rounded-full">অফার</span>
                            )}
                          </div>
                          <span className="text-xs text-gray-400">স্টক: {p.stock} {p.unit}</span>
                        </div>
                      </td>
                      <td className="p-6 text-center"><span className="text-[10px] font-black bg-gray-100 px-3 py-1 rounded-full uppercase">{p.category}</span></td>
                      <td className="p-6 text-right font-black text-emerald-800">
                        ৳ {p.price} 
                        {p.originalPrice && <span className="text-xs text-gray-400 line-through ml-1.5">৳ {p.originalPrice}</span>}
                        <span className="text-[10px] text-gray-400 font-bold"> / {p.unit}</span>
                      </td>
                      <td className="p-6 text-center flex justify-center gap-2">
                        <button onClick={() => openEditModal(p)} className="text-emerald-600 p-3 hover:bg-emerald-50 rounded-xl transition-all" title="এডিট করুন"><Edit size={20}/></button>
                        <button onClick={() => deleteProduct(p.id)} className="text-red-500 p-3 hover:bg-red-50 rounded-xl transition-all" title="ডিলিট করুন"><Trash2 size={20}/></button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'ORDERS' && (
          <div className="space-y-4">
            <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm flex flex-col md:flex-row gap-4 items-center justify-between">
              <div className="relative w-full md:max-w-xs">
                <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                <input 
                  type="text" 
                  placeholder="গ্রাহকের নাম, ঠিকানা বা ফোন দিয়ে খুঁজুন..." 
                  value={orderSearchQuery} 
                  onChange={(e) => setOrderSearchQuery(e.target.value)} 
                  className="w-full bg-gray-50 border border-gray-200 focus:border-emerald-500 rounded-xl py-2.5 pl-11 pr-4 outline-none font-medium text-sm transition-all"
                />
              </div>
              <div className="flex gap-2 w-full md:w-auto overflow-x-auto no-scrollbar">
                {(['ALL', 'Pending', 'Delivered', 'Cancelled'] as const).map(status => (
                  <button
                    key={status}
                    onClick={() => setOrderStatusFilter(status)}
                    className={`px-4 py-2 rounded-xl text-xs font-black border transition-all whitespace-nowrap ${orderStatusFilter === status ? 'bg-emerald-600 border-emerald-600 text-white shadow-md' : 'bg-gray-50 border-gray-100 text-gray-500 hover:bg-gray-100'}`}
                  >
                    {status === 'ALL' ? 'সব অর্ডার' : status === 'Pending' ? 'অপেক্ষমান' : status === 'Delivered' ? 'ডেলিভারি সম্পন্ন' : 'বাতিল'}
                  </button>
                ))}
              </div>
            </div>

            {filteredOrders.length === 0 ? (
              <div className="text-center py-32 bg-white rounded-[2rem] border border-dashed border-gray-200 text-gray-300">
                <ClipboardList size={64} className="mx-auto mb-4 opacity-20" />
                <p className="font-black text-xl">কোনো অর্ডার পাওয়া যায়নি!</p>
              </div>
            ) : filteredOrders.map(o => (
              <div key={o.id} className="bg-white p-8 rounded-[2rem] border border-gray-100 shadow-sm flex flex-col lg:flex-row justify-between gap-8 group hover:shadow-md transition-all animate-fade-in">
                <div className="flex-grow">
                  <div className="flex flex-wrap items-center gap-3 mb-3">
                    <h4 className="text-xl font-black text-emerald-950">{o.customerName}</h4>
                    <span className={`text-[10px] font-black px-3 py-1 rounded-full ${o.status === 'Delivered' ? 'bg-emerald-100 text-emerald-700' : o.status === 'Pending' ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-700'}`}>
                      {o.status === 'Pending' ? 'পেন্ডিং' : o.status === 'Delivered' ? 'ডেলিভারি সম্পন্ন' : 'বাতিল'}
                    </span>
                    <span className="text-xs text-gray-400 font-bold ml-auto">{new Date(o.date).toLocaleString('bn-BD')}</span>
                  </div>

                  <p className="text-sm text-gray-600 font-bold flex items-center gap-2 mb-1"><Phone size={14}/> {o.phone}</p>
                  <p className="text-sm text-gray-500 font-medium flex items-center gap-2 mb-4"><MapPin size={14}/> {o.address}</p>

                  <div className="bg-gray-50 p-4 rounded-2xl space-y-2 border border-gray-100">
                    <p className="text-[10px] font-black uppercase text-gray-400 tracking-wider">অর্ডারের পণ্যসমূহ ({o.items?.length || 0}):</p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      {o.items?.map((item, idx) => (
                        <div key={idx} className="text-xs font-bold text-gray-700 flex justify-between bg-white p-2 rounded-xl border border-gray-100">
                          <span>{item.product?.name || 'পণ্য'} x {item.quantity}</span>
                          <span className="text-emerald-700">৳ {(item.product?.price || 0) * item.quantity}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex flex-col justify-between items-end border-t lg:border-t-0 lg:border-l pt-6 lg:pt-0 lg:pl-8 min-w-[200px]">
                  <div className="text-right">
                    <span className="text-xs font-bold text-gray-400 uppercase block">মোট সর্বমোট বিল</span>
                    <span className="text-3xl font-black text-emerald-800">৳ {o.total}</span>
                    {o.couponCode && (
                      <span className="text-[10px] font-mono bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded block mt-1">কুপন: {o.couponCode}</span>
                    )}
                  </div>

                  <div className="flex gap-2 mt-6">
                    <button onClick={() => updateOrderStatus(o.id, 'Delivered')} className="bg-emerald-600 text-white px-4 py-2 rounded-xl text-xs font-bold shadow hover:bg-emerald-700">সম্পন্ন</button>
                    <button onClick={() => updateOrderStatus(o.id, 'Cancelled')} className="bg-red-500 text-white px-4 py-2 rounded-xl text-xs font-bold shadow hover:bg-red-600">বাতিল</button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* COUPONS TAB */}
        {activeTab === 'COUPONS' && (
          <div className="space-y-6">
            <div className="bg-white p-8 rounded-[2rem] border border-gray-100 shadow-sm">
              <h3 className="text-xl font-black mb-6 text-gray-800 flex items-center gap-2">
                <Tag size={20} className="text-emerald-600" /> নতুন ডিসকাউন্ট কুপন তৈরি করুন
              </h3>
              <form onSubmit={handleAddCoupon} className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div>
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-1">কুপন কোড</label>
                  <input 
                    type="text" 
                    required 
                    placeholder="যেমন: SAMSUL50" 
                    value={couponForm.code} 
                    onChange={e => setCouponForm({...couponForm, code: e.target.value.toUpperCase()})}
                    className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl font-bold uppercase text-sm focus:border-emerald-500 outline-none"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-1">ছাড়ের ধরন</label>
                  <select 
                    value={couponForm.discountType}
                    onChange={e => setCouponForm({...couponForm, discountType: e.target.value as any})}
                    className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl font-bold text-sm focus:border-emerald-500 outline-none cursor-pointer"
                  >
                    <option value="FIXED">নির্দিষ্ট টাকা (৳)</option>
                    <option value="PERCENTAGE">শতকরা হার (%)</option>
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-1">ছাড়ের পরিমাণ</label>
                  <input 
                    type="number" 
                    required 
                    placeholder="যেমন: ৫০" 
                    value={couponForm.discountValue} 
                    onChange={e => setCouponForm({...couponForm, discountValue: e.target.value})}
                    className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl font-bold text-sm focus:border-emerald-500 outline-none"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-1">সর্বনিম্ন কেনাকাটা (৳)</label>
                  <input 
                    type="number" 
                    required 
                    placeholder="যেমন: ৫০০" 
                    value={couponForm.minOrderAmount} 
                    onChange={e => setCouponForm({...couponForm, minOrderAmount: e.target.value})}
                    className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl font-bold text-sm focus:border-emerald-500 outline-none"
                  />
                </div>
                <div className="md:col-span-4 flex justify-end">
                  <button type="submit" className="bg-emerald-600 text-white px-8 py-3 rounded-xl font-black text-sm hover:bg-emerald-700 transition shadow-lg">
                    কুপন সেভ করুন
                  </button>
                </div>
              </form>
            </div>

            <div className="bg-white rounded-[2rem] border border-gray-100 shadow-sm overflow-hidden">
              <div className="p-6 bg-gray-50 border-b font-black text-gray-800">সক্রিয় কুপন কোডসমূহ ({coupons.length})</div>
              <div className="divide-y">
                {coupons.map(c => (
                  <div key={c.id} className="p-5 flex items-center justify-between hover:bg-gray-50 transition">
                    <div className="flex items-center gap-4">
                      <span className="font-mono font-black text-emerald-800 bg-emerald-100 px-3 py-1 rounded-xl text-sm border border-emerald-200">{c.code}</span>
                      <div>
                        <p className="font-bold text-gray-800 text-sm">
                          ছাড়: {c.discountType === 'PERCENTAGE' ? `${c.discountValue}%` : `৳${c.discountValue}`}
                        </p>
                        <p className="text-xs text-gray-400">সর্বনিম্ন কেনাকাটা: ৳{c.minOrderAmount}</p>
                      </div>
                    </div>
                    <button onClick={() => handleDeleteCoupon(c.id)} className="text-red-500 hover:text-red-700 p-2">
                      <Trash2 size={18} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* REVIEWS TAB */}
        {activeTab === 'REVIEWS' && (
          <div className="space-y-6">
            <div className="bg-white p-8 rounded-[2rem] border border-gray-100 shadow-sm">
              <h3 className="text-xl font-black mb-6 text-gray-800 flex items-center gap-2">
                <MessageSquare size={20} className="text-emerald-600" /> নতুন গ্রাহক মতামত যোগ করুন
              </h3>
              <form onSubmit={handleAddReview} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-1">গ্রাহকের নাম</label>
                    <input 
                      type="text" 
                      required 
                      placeholder="যেমন: মোঃ কামরুল হাসান" 
                      value={reviewForm.customerName} 
                      onChange={e => setReviewForm({...reviewForm, customerName: e.target.value})}
                      className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl font-bold text-sm focus:border-emerald-500 outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-1">ঠিকানা / এলাকা</label>
                    <input 
                      type="text" 
                      placeholder="যেমন: বদলগাছী সদর, নওগাঁ" 
                      value={reviewForm.location} 
                      onChange={e => setReviewForm({...reviewForm, location: e.target.value})}
                      className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl font-bold text-sm focus:border-emerald-500 outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-1">রেটিং (স্টার)</label>
                    <select 
                      value={reviewForm.rating}
                      onChange={e => setReviewForm({...reviewForm, rating: e.target.value})}
                      className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl font-bold text-sm focus:border-emerald-500 outline-none"
                    >
                      <option value="5">⭐⭐⭐⭐⭐ (৫ স্টার)</option>
                      <option value="4">⭐⭐⭐⭐ (৪ স্টার)</option>
                      <option value="3">⭐⭐⭐ (৩ স্টার)</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-1">মতামত / ফিডব্যাক</label>
                  <textarea 
                    required 
                    rows={3} 
                    placeholder="গ্রাহকের সুন্দর মন্তব্য লিখুন..." 
                    value={reviewForm.comment}
                    onChange={e => setReviewForm({...reviewForm, comment: e.target.value})}
                    className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl font-medium text-sm focus:border-emerald-500 outline-none"
                  />
                </div>
                <button type="submit" className="bg-emerald-600 text-white px-8 py-3 rounded-xl font-black text-sm hover:bg-emerald-700 transition shadow-lg">
                  মতামত যোগ করুন
                </button>
              </form>
            </div>

            <div className="bg-white rounded-[2rem] border border-gray-100 shadow-sm p-6 space-y-4">
              <h4 className="font-black text-gray-800 text-lg">গ্রাহক রিভিউসমূহ ({reviews.length})</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {reviews.map(r => (
                  <div key={r.id} className="p-5 bg-gray-50 rounded-2xl border border-gray-100 flex flex-col justify-between">
                    <div>
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <h5 className="font-bold text-emerald-950 text-sm">{r.customerName}</h5>
                          <p className="text-[10px] text-gray-400 font-bold">{r.location}</p>
                        </div>
                        <div className="flex text-amber-400">
                          {[...Array(r.rating)].map((_, i) => <Star key={i} size={14} fill="currentColor" />)}
                        </div>
                      </div>
                      <p className="text-xs text-gray-600 font-medium italic">"{r.comment}"</p>
                    </div>
                    <div className="mt-4 pt-2 border-t flex justify-between items-center text-[10px] text-gray-400">
                      <span>{r.date}</span>
                      <button onClick={() => handleDeleteReview(r.id)} className="text-red-500 font-bold hover:underline">ডিলিট</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* SETTINGS TAB */}
        {activeTab === 'SETTINGS' && (
          <div className="space-y-6">
            <div className="bg-white p-8 rounded-[2.5rem] border border-gray-100 shadow-sm space-y-6">
              <h3 className="text-2xl font-black text-emerald-950 flex items-center gap-3">
                <Settings className="text-emerald-600" /> দোকান কনফিগারেশন
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-1">দোকানের ফোন নম্বর</label>
                  <input 
                    type="text" 
                    value={storeConfig.phone} 
                    onChange={e => setStoreConfig({...storeConfig, phone: e.target.value})}
                    className="w-full p-3.5 bg-gray-50 border border-gray-200 rounded-xl font-bold text-sm focus:border-emerald-500 outline-none"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-1">হোয়াটসঅ্যাপ নম্বর</label>
                  <input 
                    type="text" 
                    value={storeConfig.whatsapp} 
                    onChange={e => setStoreConfig({...storeConfig, whatsapp: e.target.value})}
                    className="w-full p-3.5 bg-gray-50 border border-gray-200 rounded-xl font-bold text-sm focus:border-emerald-500 outline-none"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-1">স্ট্যান্ডার্ড ডেলিভারি চার্জ (৳)</label>
                  <input 
                    type="number" 
                    value={storeConfig.deliveryFee} 
                    onChange={e => setStoreConfig({...storeConfig, deliveryFee: parseFloat(e.target.value) || 0})}
                    className="w-full p-3.5 bg-gray-50 border border-gray-200 rounded-xl font-bold text-sm focus:border-emerald-500 outline-none"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-1">ফ্রি ডেলিভারির জন্য সর্বনিম্ন কেনাকাটা (৳)</label>
                  <input 
                    type="number" 
                    value={storeConfig.freeDeliveryMin} 
                    onChange={e => setStoreConfig({...storeConfig, freeDeliveryMin: parseFloat(e.target.value) || 0})}
                    className="w-full p-3.5 bg-gray-50 border border-gray-200 rounded-xl font-bold text-sm focus:border-emerald-500 outline-none"
                  />
                </div>
              </div>

              {/* Announcement Bar */}
              <div className="bg-emerald-50 p-6 rounded-2xl border border-emerald-200 space-y-3">
                <div className="flex items-center justify-between">
                  <label className="font-bold text-emerald-950 text-sm flex items-center gap-2">
                    <Megaphone size={18} className="text-emerald-700" /> টপ নোটিশ / প্রমোশন বার
                  </label>
                  <input 
                    type="checkbox" 
                    checked={storeConfig.isAnnouncementActive} 
                    onChange={e => setStoreConfig({...storeConfig, isAnnouncementActive: e.target.checked})}
                    className="w-5 h-5 accent-emerald-600 rounded cursor-pointer"
                  />
                </div>
                <input 
                  type="text" 
                  value={storeConfig.announcementText} 
                  onChange={e => setStoreConfig({...storeConfig, announcementText: e.target.value})}
                  className="w-full p-3 bg-white border border-emerald-300 rounded-xl font-bold text-xs text-emerald-900 focus:border-emerald-600 outline-none"
                  placeholder="নোটিশের লেখা লিখুন..."
                />
              </div>

              <button 
                onClick={() => alert('দোকানের নতুন সেটিংস সফলভাবে সংরক্ষিত হয়েছে!')}
                className="bg-emerald-600 text-white px-8 py-3.5 rounded-xl font-black shadow-lg hover:bg-emerald-700 transition"
              >
                সেটিংস সেভ করুন
              </button>
            </div>

            {/* Database Setup Section */}
            <div className="bg-white p-8 rounded-[2.5rem] border border-gray-100 shadow-sm space-y-6">
              <h3 className="text-2xl font-black text-emerald-950 flex items-center gap-3">
                <Database className="text-emerald-600" /> ডাটাবেস সেটআপ কোড
              </h3>
              <p className="text-sm text-gray-500 font-medium leading-relaxed">
                Supabase SQL Editor-এ গিয়ে নিচের কোড রান করলে অটোমেটিক টেবিল ও ছবি আপলোডের জন্য স্টোরেজ বাকেট তৈরি হবে।
              </p>
              <div className="relative bg-gray-900 p-6 rounded-2xl text-emerald-400 font-mono text-xs overflow-x-auto max-h-60">
                <button 
                  onClick={() => { navigator.clipboard.writeText(sqlSchema); setCopied(true); setTimeout(() => setCopied(false), 2000); }} 
                  className="absolute top-4 right-4 bg-emerald-600 text-white px-4 py-2 rounded-xl font-bold flex items-center gap-2 text-xs"
                >
                  {copied ? <CheckCircle2 size={14}/> : <Copy size={14}/>} {copied ? 'কপি হয়েছে' : 'SQL কপি করুন'}
                </button>
                <pre>{sqlSchema}</pre>
              </div>
              <div className="flex flex-col sm:flex-row justify-center gap-4">
                <button disabled={isSeeding} onClick={seedData} className="bg-emerald-600 text-white px-8 py-4 rounded-2xl font-black flex items-center justify-center gap-3 shadow-xl hover:bg-emerald-700 transition-all disabled:opacity-50">
                  {isSeeding ? <RefreshCw className="animate-spin" size={20}/> : <Plus size={20}/>} ডেমো ডেটা যোগ করুন
                </button>
                <button onClick={fetchData} className="bg-gray-100 text-gray-700 px-8 py-4 rounded-2xl font-black hover:bg-gray-200 transition-all">কানেকশন চেক করুন</button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Product Add/Edit Modal */}
      {isProductModalOpen && (
        <div className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-xl rounded-[2.5rem] shadow-2xl p-10 overflow-y-auto max-h-[95vh] no-scrollbar">
            <div className="flex justify-between items-center mb-8">
              <h3 className="text-2xl font-black text-emerald-950">
                {editingProductId ? 'পণ্য এডিট করুন' : 'নতুন পণ্য যোগ'}
              </h3>
              <button onClick={() => setIsProductModalOpen(false)} className="p-2 hover:bg-gray-100 rounded-full"><X/></button>
            </div>
            <form onSubmit={saveProduct} className="space-y-6">
              {/* Image Upload Area */}
              <div className="space-y-2">
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-2">পণ্যের ছবি</label>
                <div 
                  onClick={() => fileInputRef.current?.click()}
                  className={`relative w-full aspect-video rounded-2xl border-2 border-dashed flex flex-col items-center justify-center cursor-pointer transition-all overflow-hidden ${previewUrl ? 'border-emerald-500 bg-emerald-50' : 'border-gray-200 hover:border-emerald-400 hover:bg-gray-50'}`}
                >
                  {previewUrl ? (
                    <>
                      <img src={previewUrl} alt="Preview" className="w-full h-full object-cover" />
                      <div className="absolute inset-0 bg-black/20 opacity-0 hover:opacity-100 flex items-center justify-center transition-opacity">
                        <Upload className="text-white" size={32} />
                      </div>
                    </>
                  ) : (
                    <div className="flex flex-col items-center text-gray-400">
                      <ImageIcon size={48} strokeWidth={1} className="mb-2" />
                      <p className="text-sm font-bold">ইমেজ আপলোড করতে ক্লিক করুন</p>
                      <p className="text-[10px] mt-1">PNG, JPG up to 5MB</p>
                    </div>
                  )}
                  <input 
                    type="file" 
                    ref={fileInputRef} 
                    className="hidden" 
                    accept="image/*" 
                    onChange={handleFileChange} 
                  />
                </div>
              </div>

              {/* Image URL fallback option */}
              <div className="space-y-1">
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-2">অথবা ছবির লিংক দিন (Image URL)</label>
                <input 
                  type="text" 
                  value={productForm.image} 
                  onChange={e => { 
                    setProductForm({...productForm, image: e.target.value}); 
                    setPreviewUrl(e.target.value); 
                  }} 
                  className="w-full p-4 bg-gray-50 border-2 border-transparent focus:border-emerald-500 rounded-xl font-bold outline-none transition-all text-sm" 
                  placeholder="https://images.unsplash.com/photo-..." 
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-2">পণ্যের নাম</label>
                <input required value={productForm.name} onChange={e => setProductForm({...productForm, name: e.target.value})} className="w-full p-4 bg-gray-50 border-2 border-transparent focus:border-emerald-500 rounded-xl font-bold outline-none transition-all" placeholder="যেমন: মিনিকেট চাল" />
              </div>
              
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-2">বিক্রয় মূল্য (৳)</label>
                  <input type="number" required value={productForm.price} onChange={e => setProductForm({...productForm, price: e.target.value})} className="w-full p-4 bg-gray-50 border-2 border-transparent focus:border-emerald-500 rounded-xl font-bold outline-none transition-all" placeholder="৬৫" />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-2">পূর্বের মূল্য (ছাড়ের জন্য)</label>
                  <input type="number" value={productForm.originalPrice} onChange={e => setProductForm({...productForm, originalPrice: e.target.value})} className="w-full p-4 bg-gray-50 border-2 border-transparent focus:border-emerald-500 rounded-xl font-bold outline-none transition-all" placeholder="৭৫" />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-2">স্টক পরিমাণ</label>
                  <input type="number" required value={productForm.stock} onChange={e => setProductForm({...productForm, stock: e.target.value})} className="w-full p-4 bg-gray-50 border-2 border-transparent focus:border-emerald-500 rounded-xl font-bold outline-none transition-all" placeholder="১০০" />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-2">একক</label>
                <input required value={productForm.unit} onChange={e => setProductForm({...productForm, unit: e.target.value})} className="w-full p-4 bg-gray-50 border-2 border-transparent focus:border-emerald-500 rounded-xl font-bold outline-none transition-all" placeholder="কেজি" />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-2">ক্যাটাগরি</label>
                <select 
                  value={productForm.category} 
                  onChange={e => setProductForm({...productForm, category: e.target.value as Category})}
                  className="w-full p-4 bg-gray-50 border-2 border-transparent focus:border-emerald-500 rounded-xl font-bold outline-none transition-all cursor-pointer"
                >
                  {Object.values(Category).filter(c => c !== Category.ALL).map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-2">সংক্ষিপ্ত বর্ণনা</label>
                <textarea value={productForm.description} onChange={e => setProductForm({...productForm, description: e.target.value})} className="w-full p-4 bg-gray-50 border-2 border-transparent focus:border-emerald-500 rounded-xl font-bold outline-none transition-all" placeholder="পণ্য সম্পর্কে বিস্তারিত" rows={3} />
              </div>

              <button 
                type="submit" 
                disabled={isSaving}
                className="w-full bg-emerald-600 text-white py-5 rounded-2xl font-black text-lg shadow-xl hover:bg-emerald-700 transition-all active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {isSaving ? (
                  <>
                    <Loader2 className="animate-spin" size={20}/>
                    প্রসেসিং হচ্ছে...
                  </>
                ) : (
                  <>
                    <CheckCircle size={20}/>
                    {editingProductId ? 'আপডেট করুন' : 'পণ্য সেভ করুন'}
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminPanel;
