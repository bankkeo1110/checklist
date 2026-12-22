"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import Spinner from "@/components/Spinner";
import { MAX_GIFT_MINUTES } from "@/lib/giftLimits";

export type GiftRow = { id: string; minutes: number; when: string; claimed: boolean };

export default function PlayGiftForm({ childId, label, gifts }: { childId: string; label: string; gifts: GiftRow[] }) {
  const router = useRouter();
  const [minutes, setMinutes] = useState("5");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function give() {
    const n = Number(minutes);
    if (!Number.isInteger(n) || n < 1 || n > MAX_GIFT_MINUTES) {
      setError(`Nhập số phút từ 1 đến ${MAX_GIFT_MINUTES}.`);
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/games/gift", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ childId, minutes: n }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        setError(data?.error ?? "Không tặng được, thử lại nhé.");
        return;
      }
      router.refresh();
    } catch {
      setError("Mất mạng, chưa tặng được.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex flex-1 flex-col gap-2.5 rounded-[20px] bg-white p-4 shadow-md">
      <p className="text-sm font-bold">{label}</p>
      <div className="flex flex-wrap items-center gap-2">
        {["5", "10", "15"].map((m) => (
          <button
            key={m}
            onClick={() => setMinutes(m)}
            aria-pressed={minutes === m}
            className={`rounded-full px-3 py-2 text-[13px] font-bold ${minutes === m ? "bg-blue-tint text-blue-text" : "bg-divider text-muted"}`}
          >
            {m} phút
          </button>
        ))}
        <input
          value={minutes}
          onChange={(e) => setMinutes(e.target.value)}
          type="number"
          min={1}
          max={MAX_GIFT_MINUTES}
          aria-label={`Số phút tặng ${label}`}
          className="w-20 rounded-xl border-2 border-divider px-3 py-2 text-[13.5px] font-semibold focus:border-blue focus:outline-none"
        />
        <button
          onClick={give}
          disabled={saving}
          className="flex items-center gap-1.5 rounded-full bg-blue px-4 py-2 text-[13px] font-bold text-white disabled:opacity-60"
        >
          {saving && <Spinner size={12} />}🎁 Tặng
        </button>
      </div>
      {error && <p role="alert" className="text-[12.5px] font-bold text-red-600">{error}</p>}
      {gifts.length > 0 && (
        <ul className="flex flex-col gap-1 text-[12.5px] font-semibold text-muted">
          {gifts.map((g) => (
            <li key={g.id} className="flex justify-between gap-2">
              <span>+{g.minutes} phút · {g.when}</span>
              <span className={g.claimed ? "text-green-text" : ""}>{g.claimed ? "✓ con đã nhận" : "chờ con mở game"}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
