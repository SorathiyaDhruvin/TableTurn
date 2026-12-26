export type SeatingArea = "OPEN" | "AC";
export type PortionType = "HALF" | "FULL" | "REGULAR";

export interface Outlet {
  id: string;
  name: string;
}

export interface MenuCategory {
  id: string;
  name: string;
  hindiName?: string | null;
}

export interface KitchenStation {
  id: string;
  name: string;
}

export interface MenuPrice {
  id?: string;
  outletId: string;
  portionId?: string;
  area: SeatingArea;
  price: number;
}

export interface MenuPortion {
  id?: string;
  name: PortionType;
  prices: MenuPrice[];
}

export interface MenuChoice {
  id?: string;
  name: string;
  hindiName?: string;
  extraPrice: number;
  isAvailable: boolean;
}

export interface MenuTimeSlot {
  id?: string;
  name: string;
  startTime: string;
  endTime: string;
  isAvailable: boolean;
}

export interface MenuItem {
  id: string;
  name: string;
  hindiName?: string | null;
  description?: string | null;
  categoryId?: string | null;
  stationId: string;
  station?: KitchenStation;
  category?: MenuCategory;
  isAvailable: boolean;
  isMRP: boolean;
  mrpValue?: number | null;
  portions: MenuPortion[];
  choices: MenuChoice[];
  timeSlots: MenuTimeSlot[];
}
