import { callService } from "@/lib/api";
import { getAccessToken } from "@/lib/session";
import { ServiceBoard, type ServiceOrder } from "./ServiceBoard";

export default async function ServiceAssignments() {
  const token = await getAccessToken();
  const all = await callService<ServiceOrder[]>("order", "/api/orders?status=ready&limit=30", { token }).catch(() => []);
  return <ServiceBoard initial={all} />;
}
