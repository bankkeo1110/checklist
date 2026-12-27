"use client";

import { useState } from "react";
import { blockScript, parseEmails, UNBLOCK_SCRIPT } from "@/lib/browserBlock";

function ScriptCard({ title, script }: { title: string; script: string }) {
  const [message, setMessage] = useState<string | null>(null);

  async function copy() {
    try {
      await navigator.clipboard.writeText(script);
      setMessage("✅ Đã copy.");
    } catch {
      setMessage("Không copy được. Hãy bôi đen script rồi copy tay.");
    }
  }

  return (
    <section className="flex flex-col gap-2.5 rounded-[20px] bg-white p-4 shadow-md">
      <div className="flex flex-wrap items-center gap-2.5">
        <h2 className="font-display text-[15px] font-bold">{title}</h2>
        <button
          type="button"
          onClick={copy}
          className="rounded-2xl px-4 py-2.5 text-[13.5px] font-extrabold text-white"
          style={{ background: "linear-gradient(135deg,#B983FF,#9C6BE0)" }}
        >
          Copy
        </button>
        <p role="status" className="text-sm font-semibold text-muted">{message}</p>
      </div>
      <pre tabIndex={0} className="max-h-64 overflow-auto rounded-xl bg-divider p-3 text-[12px]">{script}</pre>
    </section>
  );
}

export default function BrowserBlockScripts() {
  const [input, setInput] = useState("");
  const emails = parseEmails(input);
  const script = emails && blockScript(emails);

  return (
    <>
      <label className="flex flex-col gap-2 rounded-[20px] bg-white p-4 text-[13.5px] font-bold shadow-md">
        Email được phép đăng nhập Chrome (của con và của bạn, cách nhau bằng dấu phẩy)
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="be@gmail.com, bome@gmail.com"
          className="w-full rounded-xl border-2 border-divider px-3 py-2 text-[13.5px] font-semibold focus:border-blue focus:outline-none"
        />
        {!script && (
          <span className={input.trim() ? "text-coral-text" : "text-muted"}>
            {input.trim() ? "Có email chưa đúng." : "Nhập email để hiện script."}
          </span>
        )}
      </label>
      {/* key: đổi email thì xóa thông báo "Đã copy" của script cũ */}
      {script && <ScriptCard key={script} title="🚫 Bật chặn" script={script} />}
      <ScriptCard title="↩️ Gỡ chặn" script={UNBLOCK_SCRIPT} />
    </>
  );
}
