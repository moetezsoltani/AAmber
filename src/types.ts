export interface Product {
  id: string;
  name: string;
  brand: string;
  category: string;
  description: string;
  price: number;
  oldPrice?: number;
  rating: number;
  reviewsCount: number;
  stock: number;
  images: string[];
  specifications: Record<string, string>;
  deliveryEstimate: string;
  sku: string;
  weight: string;
  warranty: string;
  barcode: string;
  isFeatured?: boolean;
  isBackInStock?: boolean;
  isDiscounted?: boolean;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface Address {
  country: string;
  state: string;
  city: string;
  street: string;
  building: string;
  postalCode: string;
}

export interface GPSLocation {
  lat: number;
  lng: number;
}

export interface OrderTimelineStep {
  status: 'received' | 'confirmed' | 'packaging' | 'shipped' | 'delivered' | 'cancelled';
  date: string;
  time: string;
  note: string;
}

export interface Order {
  id: string;
  customerId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  address: Address;
  gps?: GPSLocation;
  items: {
    productId: string;
    productName: string;
    price: number;
    quantity: number;
    image: string;
  }[];
  subtotal: number;
  shippingFee: number;
  discount: number;
  tax: number;
  total: number;
  couponCode?: string;
  status: 'received' | 'confirmed' | 'packaging' | 'shipped' | 'delivered' | 'cancelled';
  trackingTimeline: OrderTimelineStep[];
  date: string;
  time: string;
  notes?: string;
  paymentMethod: string;
}

export interface Review {
  id: string;
  productId: string;
  customerName: string;
  rating: number;
  text: string;
  date: string;
  imageUrls?: string[];
}

export interface ProductQuestion {
  id: string;
  productId: string;
  question: string;
  answer?: string;
  customerName: string;
  date: string;
}

export interface Notification {
  id: string;
  text: string;
  type: 'info' | 'success' | 'alert' | 'promo';
  date: string;
  isRead: boolean;
}

export interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string;
  address?: Address;
  totalSpent: number;
  orderCount: number;
  lastLogin: string;
  favoriteProducts: string[];
  rewardPoints: number;
  status: 'active' | 'inactive';
  password?: string;
}

export interface Coupon {
  code: string;
  discountType: 'percent' | 'fixed';
  discountValue: number;
  minPurchase: number;
  isActive: boolean;
}

export interface ActivityLog {
  id: string;
  ip: string;
  timestamp: string;
  action: string;
  userRole: string;
  details: string;
}

export interface AbandonedCart {
  id: string;
  customerId: string;
  customerName: string;
  customerEmail: string;
  items: {
    productId: string;
    productName: string;
    price: number;
    quantity: number;
    image: string;
  }[];
  total: number;
  time: string;
}

export interface VisitorStats {
  visitorsToday: number;
  liveVisitors: number;
  countries: { name: string; value: number }[];
  browsers: { name: string; value: number }[];
  devices: { name: string; value: number }[];
  trafficSources: { name: string; value: number }[];
}

export interface CategorySetting {
  name: string;
  iconName: string;
  color: string;
}

export interface SliderSlide {
  id: string;
  image: string;
  brand?: string;
  name?: string;
  highlight?: string;
  tagline?: string;
  features?: string[];
  price?: string;
  oldPrice?: string;
  badge?: string;
}

export interface SiteSettings {
  heroShow: boolean;
  heroBadge: string;
  heroTitle: string;
  heroSubtitle: string;
  categoriesShow: boolean;
  categoriesTitle: string;
  categoriesSubtitle: string;
  categoriesList: CategorySetting[];
  catalogShow: boolean;
  catalogTitle: string;
  catalogSubtitle: string;
  defaultShippingFee: number;
  freeShippingThreshold: number;
  taxRate: number;
  sliderShow?: boolean;
  sliderSlides?: SliderSlide[];
}

