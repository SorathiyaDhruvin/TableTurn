
import axios from "axios";
import type { MenuItem } from "../types/menu.types";

const api = axios.create({
  baseURL: "http://localhost:3000/api",
});

export const getMenuItems = async (): Promise<MenuItem[]> => {
  const response = await api.get("/menu");
  return response.data.data ?? response.data;
};

export const createMenuItem = async (data: unknown) => {
  const response = await api.post("/menu", data);
  return response.data;
};

export const updateMenuItem = async (
  id: string,
  data: unknown
) => {
  const response = await api.put(`/menu/${id}`, data);
  return response.data;
};

export const deleteMenuItem = async (id: string) => {
  const response = await api.delete(`/menu/${id}`);
  return response.data;
};
