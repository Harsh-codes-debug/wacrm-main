export interface WooCommerceSyncOptions {
  customers: boolean;
  products: boolean;
  orders: boolean;
  inventory: boolean;
}

export interface WooCommerceProductRaw {
  id: number;
  name: string;
  sku?: string;
  price?: string;
  regular_price?: string;
  stock_quantity?: number | null;
  stock_status?: "instock" | "outofstock" | "onbackorder";
  short_description?: string;
  description?: string;
  categories?: Array<{ id: number; name: string; slug: string }>;
  images?: Array<{ src: string }>;
  date_modified_gmt?: string;
}

export interface WooCommerceCustomerRaw {
  id: number;
  first_name?: string;
  last_name?: string;
  email?: string;
  billing?: {
    phone?: string;
    city?: string;
    state?: string;
    address_1?: string;
  };
  date_created_gmt?: string;
}

export interface WooCommerceOrderRaw {
  id: number;
  number?: string;
  status: string;
  currency?: string;
  total?: string;
  discount_total?: string;
  shipping_total?: string;
  payment_method_title?: string;
  date_paid_gmt?: string | null;
  date_created_gmt?: string;
  billing?: {
    first_name?: string;
    last_name?: string;
    email?: string;
    phone?: string;
    address_1?: string;
    city?: string;
    state?: string;
    postcode?: string;
  };
  coupon_lines?: Array<{ code?: string }>;
  line_items?: Array<{
    product_id?: number;
    sku?: string;
    name?: string;
    quantity?: number;
    price?: number | string;
  }>;
}

export interface MappedOrderPayload {
  wooOrderId: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  status:
    | "pending_payment"
    | "confirmed"
    | "processing"
    | "shipped"
    | "delivered"
    | "cancelled"
    | "refunded";
  paymentStatus: "pending" | "paid" | "cod_pending" | "failed" | "refunded";
  paymentMethod: string;
  subtotalInr: number;
  discountInr: number;
  couponCode: string | null;
  shippingInr: number;
  totalInr: number;
  shippingAddress: string;
  items: Array<{
    productId: string;
    sku: string;
    name: string;
    quantity: number;
    unitPriceInr: number;
  }>;
  orderedAt: string;
}
