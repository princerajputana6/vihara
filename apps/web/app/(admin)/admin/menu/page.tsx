import { headers } from "next/headers";
import { callService } from "@/lib/api";
import { MenuManager } from "./MenuManager";

interface MenuItem {
  _id: string;
  name: string;
  description?: string;
  price: number;
  discountedPrice?: number;
  isVegetarian?: boolean;
  isAvailable: boolean;
  tags?: string[];
  category: string;
  preparationTime?: number;
  spiceLevel?: number;
}
interface Category { _id: string; name: string; sortOrder?: number }

export default async function MenuPage() {
  const h = await headers();
  const slug = h.get("x-hotel-slug") ?? "";
  const data = await callService<{ items: MenuItem[]; categories: Category[] }>(
    "menu",
    `/api/menu/by-slug/${slug}`,
  ).catch(() => ({ items: [], categories: [] }));

  return <MenuManager initialItems={data.items} categories={data.categories} />;
}
