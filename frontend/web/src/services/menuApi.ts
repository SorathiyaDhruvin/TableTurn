
import axios from "axios";
import type { MenuResponse, MenuItem } from "../types/menu";

const API = (import.meta.env.VITE_API_URL || "http://localhost:5000/api").replace(/\/+$/, "");

export async function fetchMenu(
  outletId: string
): Promise<MenuResponse> {
  const response = await axios.get(
    `${API}/outlets/${outletId}/menu`
  );

  return response.data;
}

export async function fetchMenuItem(
  id: string
): Promise<MenuItem> {
  const response = await axios.get(
    `${API}/menu/${id}`
  );

  return response.data.data;
}



export interface OutletOption {
  id: string;
  name: string;
}

export async function fetchOutlets(): Promise<OutletOption[]> {
  const response = await axios.get(`${API}/outlets`);
  return response.data.data;
}
