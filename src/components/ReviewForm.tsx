"use client";

import { useState } from "react";

export default function ReviewForm({
  entityType,
  entityId,
  entityName,
}: {
  entityType: "place" | "event";
  entityId: string;
  entityName: string;
}) {
  const [author, setAuthor] = useState("");
  const [rating, setRating] = useState(5);
  const [body, setBody] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [message, setMessage] = useState("");

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setStatus("sending");
    setMessage("");
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ entityType, entityId, entityName, author, rating, body }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(data.error || "Gagal mengirim review");
      }
      setStatus("done");
      setMessage("Terima kasih! Review Anda akan tampil setelah moderasi.");
      setAuthor("");
      setBody("");
      setRating(5);
    } catch (err) {
      setStatus("error");
      setMessage(err instanceof Error ? err.message : "Gagal mengirim review");
    }
  }

  if (status === "done") {
    return <p className="review-success">{message}</p>;
  }

  return (
    <form className="review-form" onSubmit={handleSubmit}>
      <h3>Berikan review</h3>
      <label className="field">
        <span>Nama</span>
        <input value={author} onChange={(e) => setAuthor(e.target.value)} required minLength={2} maxLength={80} placeholder="Nama kamu" />
      </label>
      <label className="field">
        <span>Rating</span>
        <select value={rating} onChange={(e) => setRating(Number(e.target.value))}>
          <option value={5}>★★★★★ Luar biasa</option>
          <option value={4}>★★★★☆ Bagus</option>
          <option value={3}>★★★☆ Cukup</option>
          <option value={2}>★★☆☆ Kurang</option>
          <option value={1}>★☆☆☆☆ Buruk</option>
        </select>
      </label>
      <label className="field">
        <span>Ulasan</span>
        <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={3} maxLength={5000} placeholder="Ceritakan pengalamanmu" />
      </label>
      <button className="button" type="submit" disabled={status === "sending"}>
        {status === "sending" ? "Mengirim…" : "Kirim review"}
      </button>
      {status === "error" && <p className="review-error">{message}</p>}
    </form>
  );
}
