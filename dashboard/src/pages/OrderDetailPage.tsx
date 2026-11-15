import { useState } from "react";
import { useParams } from "react-router";
import {
  sendMessage, setFinalPrice, setStatus, signedPhotoUrl, uploadProgressPhoto, useOrderDetail,
} from "../features/orders/api";
import { formatDateTime, formatRupiah } from "../lib/supabase";
import { ARTISAN_NEXT, ORDER_STATUS_LABEL, REJECTION_LABEL } from "../types/domain";

export default function OrderDetailPage() {
  const { id = "" } = useParams();
  const { order, events, messages } = useOrderDetail(id);
  const [price, setPrice] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [note, setNote] = useState("");
  const [photo, setPhoto] = useState<File | null>(null);
  const [chat, setChat] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  const o = order.data;
  if (order.error) return <p className="error">{order.error}</p>;
  if (!o) return <p>Memuat…</p>;
  const next = ARTISAN_NEXT[o.status];

  async function run(fn: () => Promise<void>) {
    setBusy(true);
    setError(undefined);
    try {
      await fn();
      setNote(""); setPhoto(null); setPrice(""); setDueDate("");
      order.reload(); events.reload();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <h1>{o.products?.name}</h1>
      <span className="badge">{ORDER_STATUS_LABEL[o.status]}</span>

      <section className="card">
        <h2>Spesifikasi</h2>
        <p><strong>Ukuran:</strong> L {o.width_cm} × D {o.depth_cm} × T {o.height_cm} cm</p>
        <p><strong>Material:</strong> {o.materials?.name}</p>
        <p><strong>Konsumen:</strong> {o.profiles?.full_name ?? "-"} {o.profiles?.phone ? `· ${o.profiles.phone}` : ""}</p>
        {o.notes && <p><strong>Catatan:</strong> {o.notes}</p>}
        {o.ai_brief?.rationale && <p className="muted">Saran AI: {o.ai_brief.rationale}</p>}
        <p><strong>Estimasi sistem:</strong> {formatRupiah(o.estimated_price)}
          {o.final_price != null && <> · <strong>Harga final:</strong> {formatRupiah(o.final_price)}</>}
          {o.due_date && <> · <strong>Tenggat:</strong> {new Date(o.due_date).toLocaleDateString("id-ID", { dateStyle: "medium" })}</>}</p>
      </section>

      {o.dp_paid_at && (
        <section className="card">
          <h2>Pembayaran & pengiriman</h2>
          <p><strong>DP diterima:</strong> {formatRupiah(o.dp_amount)} · {formatDateTime(o.dp_paid_at)}
            {o.payment_method && <span className="muted"> · {({ qris: "QRIS", va: "Virtual Account", ewallet: "E-wallet" } as const)[o.payment_method]}</span>}</p>
          <p><strong>Ongkir:</strong> {formatRupiah(o.shipping_fee)} <span className="muted">(ditagih saat pelunasan)</span></p>
          {o.shipping_address && (
            <p><strong>Kirim ke:</strong> {o.shipping_address.recipient_name} · {o.shipping_address.phone}<br />
              {[o.shipping_address.street, o.shipping_address.district, o.shipping_address.city,
                o.shipping_address.province, o.shipping_address.postal_code].filter(Boolean).join(", ")}</p>
          )}
        </section>
      )}

      <section className="card">
        <h2>Tindakan</h2>
        {o.status === "submitted" && o.rejection_reason && (
          <div className="card" style={{ background: "#fee8de", borderColor: "#963417" }}>
            <strong>Usulan sebelumnya ditolak pembeli:</strong> {REJECTION_LABEL[o.rejection_reason]}
            {o.rejection_note && <div className="muted">“{o.rejection_note}”</div>}
            <div className="muted">Ajukan harga/tenggat baru di bawah.</div>
          </div>
        )}
        {(o.status === "submitted" || o.status === "quoted") && (
          <>
            {o.status === "quoted" && <p className="muted">Usulan terkirim — menunggu persetujuan pembeli. Kamu masih bisa merevisinya.</p>}
            <label>Harga final (Rp)
              <input type="number" min={1} value={price} placeholder={String(o.estimated_price)}
                     onChange={(e) => setPrice(e.target.value)} />
            </label>
            <label>Perkiraan selesai (tenggat)
              <input type="date" value={dueDate} min={new Date(Date.now() + 86400000).toISOString().slice(0, 10)}
                     onChange={(e) => setDueDate(e.target.value)} />
            </label>
            <label>Alasan perubahan untuk pembeli (opsional)
              <textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000}
                        placeholder="Contoh: harga kayu jati grade A sedang naik" />
            </label>
            <div className="row">
              <button disabled={busy || !(Number(price) > 0) || !dueDate}
                      onClick={() => run(() => setFinalPrice(o.id, Number(price), note || undefined, dueDate))}>
                Ajukan harga & tenggat
              </button>
              {o.status === "submitted" && (
                <button className="danger" disabled={busy}
                        onClick={() => run(() => setStatus(o.id, "rejected", note || "Pesanan tidak dapat dikerjakan"))}>
                  Tolak
                </button>
              )}
            </div>
          </>
        )}
        {o.status === "accepted" && !o.dp_paid_at && (
          <p className="muted">⏳ Menunggu pembeli membayar DP. Produksi bisa dimulai setelah DP diterima.</p>
        )}
        {next && (o.status !== "accepted" || o.dp_paid_at) && (
          <>
            <label>Catatan progres (opsional)
              <textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} />
            </label>
            <label>Foto progres (opsional)
              <input type="file" accept="image/*" capture="environment"
                     onChange={(e) => setPhoto(e.target.files?.[0] ?? null)} />
            </label>
            <button disabled={busy} onClick={() => run(async () => {
              const path = photo ? await uploadProgressPhoto(o.id, photo) : undefined;
              await setStatus(o.id, next.status, note || undefined, path);
            })}>
              {next.label}
            </button>
          </>
        )}
        {!next && o.status !== "submitted" && o.status !== "quoted" && (
          <p className="muted">Tidak ada tindakan untuk status ini.</p>
        )}
        {error && <p className="error">{error}</p>}
      </section>

      <section className="card">
        <h2>Riwayat</h2>
        <ul className="timeline">
          {events.data?.map((e) => (
            <li key={e.id}>
              <strong>{ORDER_STATUS_LABEL[e.status]}</strong> <span className="muted">{formatDateTime(e.created_at)}</span>
              {e.note && <div>{e.note}</div>}
              {e.photo_path && <PhotoLink path={e.photo_path} />}
            </li>
          ))}
        </ul>
      </section>

      <section className="card">
        <h2>Chat</h2>
        <div className="chat">
          {messages.data?.map((m) => (
            <div key={m.id} className={`bubble ${m.sender_id === o.artisan_id ? "mine" : ""}`}>{m.body}</div>
          ))}
        </div>
        <form className="row" onSubmit={(e) => {
          e.preventDefault();
          if (!chat.trim()) return;
          sendMessage(o.id, chat.trim()).then(() => setChat("")).catch((err: Error) => setError(err.message));
        }}>
          <input style={{ flex: 1 }} value={chat} onChange={(e) => setChat(e.target.value)} maxLength={2000} placeholder="Tulis pesan…" />
          <button type="submit">Kirim</button>
        </form>
      </section>
    </>
  );
}

function PhotoLink({ path }: { path: string }) {
  return (
    <button className="secondary" style={{ padding: "4px 10px", marginTop: 4 }}
            onClick={async () => window.open(await signedPhotoUrl(path), "_blank", "noopener")}>
      Lihat foto
    </button>
  );
}
