"use client";
import { useEffect, useState } from "react";
import { api, useApi } from "@/lib/client";
import { Button, Card, ErrorState, Field, Input, PageHeader, Skeleton, Textarea, useToast } from "@/components/ui";

const FIELDS: [string, string, "input" | "textarea"][] = [
  ["store_name", "Nombre comercial", "input"],
  ["store_legal_name", "Razón social (ficticia)", "input"],
  ["store_ruc", "RUC (ficticio)", "input"],
  ["store_tagline", "Frase de marca", "input"],
  ["store_address", "Dirección", "input"],
  ["store_phone", "Teléfono", "input"],
  ["store_whatsapp", "WhatsApp", "input"],
  ["store_email", "Correo", "input"],
  ["store_hours", "Horario (texto visible)", "input"],
  ["store_open", "Abre (HH:MM, para Google)", "input"],
  ["store_close", "Cierra (HH:MM, para Google)", "input"],
  ["store_lat", "Latitud del local (mapa)", "input"],
  ["store_lng", "Longitud del local (mapa)", "input"],
  ["store_instagram", "Instagram", "input"],
  ["store_facebook", "Facebook (usuario de la página)", "input"],
  ["about_text", "Texto «Nuestra historia» del sitio", "textarea"],
];

export default function SettingsPage() {
  const toast = useToast();
  const { data, error, loading, reload } = useApi<{ settings: Record<string, string> }>("/api/settings");
  const [form, setForm] = useState<Record<string, string>>({});
  const [iva, setIva] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (data) {
      setForm(data.settings);
      setIva(String(Number(data.settings.iva_rate_bp ?? 1500) / 100));
    }
  }, [data]);

  async function save() {
    const bp = Math.round(Number(iva.replace(",", ".")) * 100);
    if (!Number.isFinite(bp) || bp < 0 || bp > 5000) return toast("IVA inválido (0 a 50 %).", "danger");
    setBusy(true);
    try {
      const payload = Object.fromEntries(FIELDS.map(([k]) => [k, form[k] ?? ""]));
      await api("/api/settings", { method: "PUT", json: { ...payload, iva_rate_bp: String(bp) } });
      toast("Ajustes guardados.");
      reload(true);
    } catch (e) {
      toast((e as Error).message, "danger");
    } finally {
      setBusy(false);
    }
  }

  if (error) return <ErrorState message={error} onRetry={() => reload()} />;
  if (loading || !data) return <div className="mx-auto max-w-4xl space-y-3"><Skeleton className="h-12" /><Skeleton className="h-96" /></div>;

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title="Ajustes" subtitle="Parámetros del sistema y datos que se muestran en el sitio y las facturas." actions={<Button variant="accent" icon="check" loading={busy} onClick={save}>Guardar cambios</Button>} />
      <Card className="mb-6 p-5">
        <h2 className="mb-1 font-display text-xl font-semibold text-primary">Impuestos</h2>
        <p className="mb-4 text-sm text-muted">Tarifa general del IVA en Ecuador: 15 %. Se aplica a las nuevas ventas; las ventas anteriores conservan su tarifa.</p>
        <Field label="IVA (%)" className="max-w-40"><Input inputMode="decimal" value={iva} onChange={(e) => setIva(e.target.value)} className="tabular text-lg" /></Field>
      </Card>
      <Card className="p-5">
        <h2 className="mb-4 font-display text-xl font-semibold text-primary">Datos del local (demostración)</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {FIELDS.map(([k, label, kind]) => (
            <Field key={k} label={label} className={kind === "textarea" ? "sm:col-span-2" : ""}>
              {kind === "textarea" ? <Textarea rows={3} value={form[k] ?? ""} onChange={(e) => setForm({ ...form, [k]: e.target.value })} /> : <Input value={form[k] ?? ""} onChange={(e) => setForm({ ...form, [k]: e.target.value })} />}
            </Field>
          ))}
        </div>
      </Card>
    </div>
  );
}
