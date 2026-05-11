import { callService } from "@/lib/api";
import { getAccessToken } from "@/lib/session";
import { InventoryTable, type InventoryItem } from "./InventoryTable";

export default async function InventoryPage() {
  const token = await getAccessToken();
  const items = await callService<InventoryItem[]>("inventory", "/api/inventory", { token }).catch(() => []);
  return <InventoryTable initial={items} />;
}
