import { callService } from "@/lib/api";
import { getAccessToken } from "@/lib/session";
import { KitchenBoard, type KdsOrder } from "./KitchenBoard";

export default async function KDS() {
  const token = await getAccessToken();
  const all = await callService<KdsOrder[]>("order", "/api/orders?limit=50", { token }).catch(() => []);
  const active = all.filter((o) => ["pending", "confirmed", "preparing"].includes(o.status));
  return <KitchenBoard initial={active} />;
}
