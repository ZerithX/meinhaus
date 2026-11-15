import { useState } from "react";
import { Link } from "react-router";
import { useArtisanOrders } from "../features/orders/api";
import { formatDateTime, formatRupiah } from "../lib/supabase";
import { ORDER_STATUS_LABEL, type OrderStatus } from "../types/domain";

const FILTERS: { key: string; label: string; statuses: OrderStatus[] }[] = [
  { key: "new", label: "Perlu tindakan", statuses: ["submitted", "accepted"] },
  { key: "active", label: "Dikerjakan", statuses: ["in_production", "finishing"] },
  { key: "waiting", label: "Menunggu konsumen", statuses: ["quoted", "shipped"] },
  { key: "done", label: "Selesai/Batal", statuses: ["completed", "rejected", "cancelled"] },
];

export default function OrdersPage() {
  const { data, error } = useArtisanOrders();
  const [filter, setFilter] = useState("new");
  const active = FILTERS.find((f) => f.key === filter)!;
  const list = data?.filter((o) => active.statuses.includes(o.status));

  return (
    <>
      <h1>Pesanan</h1>
      <div className="tabs">
        {FILTERS.map((f) => (
          <button key={f.key} className={f.key === filter ? "" : "secondary"} onClick={() => setFilter(f.key)}>
            {f.label} ({data?.filter((o) => f.statuses.includes(o.status)).length ?? 0})
          </button>
        ))}
      </div>
      {error && <p className="error">{error}</p>}
      {!data && !error && <p>Memuat…</p>}
      {list?.length === 0 && <p className="muted">Tidak ada pesanan di sini.</p>}
      {list?.map((o) => (
        <Link key={o.id} to={`/orders/${o.id}`} style={{ textDecoration: "none", color: "inherit" }}>
          <div className="card">
            <div className="row" style={{ justifyContent: "space-between" }}>
              <strong>{o.products?.name}</strong>
              <span className={`badge ${o.status === "submitted" ? "new" : ""}`}>{ORDER_STATUS_LABEL[o.status]}</span>
            </div>
            <div className="muted">
              {o.width_cm}×{o.depth_cm}×{o.height_cm} cm · {o.materials?.name} · {o.profiles?.full_name ?? "Konsumen"}
            </div>
            <div className="muted">{formatRupiah(o.final_price ?? o.estimated_price)} · {formatDateTime(o.created_at)}</div>
          </div>
        </Link>
      ))}
    </>
  );
}
