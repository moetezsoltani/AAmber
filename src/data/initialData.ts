import { Product, Customer, Order, Coupon, Review, ProductQuestion, AbandonedCart, VisitorStats, ActivityLog } from '../types';

// No seed data. The store starts completely empty; all content comes from the database
// (or is created at runtime via the admin console / customer actions).

export const INITIAL_PRODUCTS: Product[] = [];

export const INITIAL_CUSTOMERS: Customer[] = [];

export const INITIAL_COUPONS: Coupon[] = [];

export const INITIAL_ORDERS: Order[] = [];

export const INITIAL_REVIEWS: Review[] = [];

export const INITIAL_QUESTIONS: ProductQuestion[] = [];

export const INITIAL_ABANDONED_CARTS: AbandonedCart[] = [];

export const INITIAL_VISITOR_STATS: VisitorStats = {
  visitorsToday: 0,
  liveVisitors: 0,
  countries: [],
  browsers: [],
  devices: [],
  trafficSources: []
};

export const INITIAL_ACTIVITY_LOGS: ActivityLog[] = [];
