export type TagActionType = 'menu' | 'review' | 'wifi' | 'custom';
export type TagCardType = 'pre_programmed' | 'blank';
export type TagStatus = 'active' | 'damaged' | 'inactive';
export type OrderStatus = 'pending_payment' | 'paid' | 'preparing' | 'ready' | 'served' | 'cancelled';

export interface Venue {
  id: string;
  ownerEmail: string;
  name: string;
  slug: string;
  city: string;
  address: string;
  wifiSsid: string;
  wifiPassword: string;
  googleReviewUrl: string;
  isActive: boolean;
  createdAt: string;
}

export interface NfcTag {
  id: string;
  uid: string;
  venueId: string;
  tableLabel: string;
  cardType: TagCardType;
  actionType: TagActionType;
  customUrl?: string;
  status: TagStatus;
  tapsToday: number;
  totalTaps: number;
  lastTappedAt: string;
}

export interface MenuCategory {
  id: string;
  venueId: string;
  name: string;
  sortOrder: number;
}

export interface MenuItem {
  id: string;
  venueId: string;
  categoryId: string;
  name: string;
  description: string;
  priceInr: number;
  isVeg: boolean;
  isAvailable: boolean;
  isBestseller?: boolean;
  spiceLevel?: 'mild' | 'medium' | 'spicy';
  prepMinutes: number;
}

export interface OrderItem {
  id: string;
  menuItemId: string;
  itemName: string;
  quantity: number;
  unitPriceInr: number;
  lineTotalInr: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  venueId: string;
  venueName: string;
  nfcUid: string;
  tableLabel: string;
  customerName: string;
  customerPhone: string;
  notes?: string;
  subtotalInr: number;
  gstInr: number;
  totalInr: number;
  status: OrderStatus;
  razorpayOrderId: string;
  razorpayPaymentId: string;
  paymentMethod: 'upi' | 'card' | 'wallet';
  createdAt: string;
  items: OrderItem[];
}

export interface TapLog {
  id: string;
  nfcUid: string;
  venueId: string;
  venueName: string;
  tableLabel: string;
  actionType: TagActionType;
  timestamp: string;
  convertedToOrder?: boolean;
  amountInr?: number;
}

export interface CardReorderRequest {
  id: string;
  venueId: string;
  venueName: string;
  preProgrammedQty: number;
  blankQty: number;
  totalInr: number;
  status: 'requested_demo' | 'processing' | 'dispatched';
  createdAt: string;
}

export interface WorkspaceSettings {
  ownerName: string;
  businessName: string;
  email: string;
  phone: string;
  razorpayKeyId: string;
  razorpayKeySecret: string;
  razorpayTestMode: boolean;
  soundAlert: boolean;
  browserNotifications: boolean;
  planName: string;
  setupFeeInr: number;
  annualAmcInr: number;
  cardQuota: number;
}
