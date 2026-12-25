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
  sortOrder?: number;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface OrderItem {
  productId: string;
  name: string;
  price: number;
  unit: string;
  quantity: number;
  image: string;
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
  userId?: string;
  customerName: string;
  location: string;
  rating: number;
  comment: string;
  date: string;
  isApproved: boolean;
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

export interface SavedAddress {
  id: string;
  label: string;
  address: string;
  isDefault: boolean;
}

export interface UserProfile {
  id: string;
  uid: string;
  email: string;
  name: string;
  phone: string;
  photoURL?: string;
  marketingOptIn?: boolean;
  addresses: SavedAddress[];
}

export type OrderStatus = 'Pending' | 'Processing' | 'Delivered' | 'Cancelled';

export interface Order {
  id: string;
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
  paymentMethod: 'COD';
  status: OrderStatus;
  date: string;
}

export type ViewType =
  | 'STORE'
  | 'ADMIN'
  | 'CHECKOUT'
  | 'ABOUT'
  | 'ORDER_SUCCESS'
  | 'MY_ORDERS'
  | 'PROFILE';
