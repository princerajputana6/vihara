"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export function TenantActions({ id, status }: { id: string; status: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function toggle() {
    setLoading(true);
    const target = status === "active" ? "suspend" : "activate";
    try {
      await fetch(`/api/tenants/${id}/${target}`, { method: "PATCH" });
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <button onClick={toggle} disabled={loading} className="btn-ghost text-xs">
      {loading ? "…" : status === "active" ? "Suspend" : "Activate"}
    </button>
  );
}
