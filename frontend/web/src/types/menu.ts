
export interface Outlet {
  id: string;
  name: string;
}

export interface KitchenStation {
  id: string;
  name: string;
}

export interface MenuPrice {
  id: string;
  outletId: string;
  seatingArea: "OPEN" | "AC";
  price: string | number;
  outlet: Outlet;
}

export interface MenuPortion {
  id: string;
  name: string;
  prices: MenuPrice[];
}

export interface MenuChoice {
  id: string;
  name: string;
  extraPrice: string | number;
}

export interface MenuTimeSlot {
  id: string;
  name: string;
  startTime: string;
  endTime: string;
}

export interface MenuItem {
  id: string;
  code: string;
  name: string;
  category: string;
  active: boolean;
  sourceRemark?: string | null;
  station: KitchenStation;
  portions: MenuPortion[];
  choices: MenuChoice[];
  timeSlots: MenuTimeSlot[];
}

export interface MenuResponse {
  success: boolean;
  count: number;
  data: MenuItem[];
}
