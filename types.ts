
export enum Category {
  RICE = 'চাল',
  OIL = 'তেল',
  VEGETABLES = 'শাক-সবজি',
  FRUITS = 'ফল',
  SNACKS = 'নাস্তা',
  BEVERAGES = 'পানীয়',
  HOUSEHOLD = 'গৃহস্থালি',
  ALL = 'সব পণ্য'
}

export interface Product {
  id: string;
  name: string;
  price: number;
  originalPrice?: number;
  unit: string;
  category: Category;
  image: string;
  description: string;
  stock: number;
  isOffer?: boolean;
}

export interface Slide {
  id: string;
  image: string;
  title: string;
  subtitle: string;
  buttonText: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface Coupon {
  id: string;
  code: string;
  discountType: 'PERCENTAGE' | 'FIXED';
  discountValue: number;
  minOrderAmount: number;
  isActive: boolean;
}

export interface Review {
  id: string;
  customerName: string;
  location: string;
  rating: number;
  comment: string;
  date: string;
  isApproved?: boolean;
}

export interface StoreConfig {
  storeName: string;
  phone: string;
  whatsapp: string;
  address: string;
  deliveryFee: number;
  freeDeliveryMin: number;
  announcementText: string;
  isAnnouncementActive: boolean;
}

export interface Order {
  id: string;
  customerName: string;
  phone: string;
  address: string;
  items: CartItem[];
  subtotal?: number;
  discount?: number;
  deliveryFee?: number;
  total: number;
  couponCode?: string;
  status: 'Pending' | 'Delivered' | 'Cancelled';
  date: string;
  paymentMethod?: string;
  notes?: string;
}

export type ViewType = 'STORE' | 'ADMIN' | 'CHECKOUT' | 'ABOUT' | 'ORDER_SUCCESS' | 'SETUP_REQUIRED';

