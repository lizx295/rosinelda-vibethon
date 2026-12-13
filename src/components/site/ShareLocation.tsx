"use client";
import { useState } from "react";
import { Icon } from "@/components/Icon";

/** Comparte la ubicación del local: menú nativo del celular o, si no existe, copia el enlace. */
export function ShareLocation({ url, address }: { url: string; address: string }) {
  const [copied, setCopied] = useState(false);
  async function share() {
    const data = { title: "Rosinelda · Heladería en Ibarra", text: `Nos vemos en Rosinelda: ${address}`, url };
    try {
      if (navigator.share) return await navigator.share(data);
      await navigator.clipboard.writeText(`${data.text}\n${url}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      /* la persona canceló el menú de compartir */
    }
  }
  return (
    <button type="button" onClick={share} className="glass glass-interactive inline-flex h-12 items-center gap-2 rounded-full px-6 font-brand" aria-live="polite">
      <Icon name={copied ? "check" : "share"} className="size-5" /> {copied ? "Enlace copiado" : "Compartir ubicación"}
    </button>
  );
}
