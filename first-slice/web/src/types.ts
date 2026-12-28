export type Role = "ADMIN" | "MANAGER" | "CASHIER" | "CAPTAIN" | "KITCHEN_STATION" | "VIEWER";
export type Station = "TANDOOR" | "MAIN" | "HALWAI" | "CHAI";
export type Area = "OPEN" | "AC";

export interface Session {
  token: string;
  user: { id: string; name: string; role: Role; companyId: string; outletId: string | null; station: Station | null };
}

export interface Portion {
  id: string;
  name: "HALF" | "FULL" | "STANDARD";
  ratesPaise: Partial<Record<Area, number>>;
}
export interface MenuItem {
  id: string;
  code: string;
  nameEn: string | null;
  nameHi: string | null;
  station: Station | null;
  portions: Portion[];
}
export interface MenuCategory {
  id: string;
  nameEn: string;
  nameHi: string | null;
  items: MenuItem[];
}
export interface SoldOutItem {
  id: string;
  code: string;
  nameEn: string | null;
  nameHi: string | null;
}
export interface Menu {
  categories: MenuCategory[];
  soldOut: SoldOutItem[];
}
export interface TableInfo {
  id: string;
  tableNumber: number;
  area: Area;
}

export interface SentOrder {
  id: string;
  orderNumber: string;
  tableNumber: number;
  totalPaise: number;
}

export interface Ticket {
  id: string;
  sequenceNo: number;
  orderId: string;
  orderNumber: string;
  tableNumber: number;
  createdAt: string;
  item: { nameHi: string | null; nameEn: string | null; portion: string; quantity: number; note: string | null };
}
