import { db } from "@/lib/db";
import { kupci } from "@/lib/db/schema";
import { desc, sql } from "drizzle-orm";
import { Users, Mail } from "lucide-react";
import StatCard from "@/components/StatCard";

export const revalidate = 0;

export default async function KupciPage() {
  const rows = await db.select().from(kupci).orderBy(desc(kupci.id)).limit(100);

  const [{ ukupno, naNewsletteru, ukupnoPotroseno }] = await db
    .select({
      ukupno: sql<number>`count(*)`,
      naNewsletteru: sql<number>`count(case when ${kupci.prijavljenNaNewsletter} = 1 then 1 end)`,
      ukupnoPotroseno: sql<number>`coalesce(sum(${kupci.ukupnoPotroseno}), 0)`,
    })
    .from(kupci);

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-[1400px]">
      <header className="mb-8">
        <h1 className="font-display text-3xl text-ink-100">Kupci</h1>
        <p className="text-ink-400 text-sm mt-1">
          Sinkronizovano sa WooCommerce preko REST API-ja i webhooka
        </p>
      </header>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        <StatCard label="Ukupno kupaca" value={String(ukupno ?? 0)} icon={Users} />
        <StatCard
          label="Prijavljeno na newsletter"
          value={String(naNewsletteru ?? 0)}
          icon={Mail}
          accent="silver"
        />
        <StatCard
          label="Ukupno potrošeno"
          value={`€${(ukupnoPotroseno ?? 0).toLocaleString("hr-HR")}`}
          icon={Users}
          accent="moss"
        />
      </div>

      <section className="rounded-md border border-ink-700 bg-ink-800 shadow-card">
        <div className="overflow-x-auto"><table className="w-full min-w-[800px] text-sm">
          <thead>
            <tr className="text-left text-ink-400 text-xs uppercase tracking-wide">
              <th className="px-5 py-3 font-normal">Ime</th>
              <th className="px-5 py-3 font-normal">Email</th>
              <th className="px-5 py-3 font-normal">Grad</th>
              <th className="px-5 py-3 font-normal">Broj narudžbi</th>
              <th className="px-5 py-3 font-normal">Ukupno potrošeno</th>
              <th className="px-5 py-3 font-normal">Newsletter</th>
              <th className="px-5 py-3 font-normal">Woo</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((k) => (
              <tr key={k.id} className="border-t border-ink-700">
                <td className="px-5 py-3 text-ink-100">{k.ime}</td>
                <td className="px-5 py-3 text-ink-400">{k.email}</td>
                <td className="px-5 py-3 text-ink-400">{k.grad || "—"}</td>
                <td className="px-5 py-3 font-mono text-ink-100">
                  {k.brojNarudzbi ?? 0}
                </td>
                <td className="px-5 py-3 font-mono text-ink-100">
                  €{(k.ukupnoPotroseno ?? 0).toLocaleString("hr-HR")}
                </td>
                <td className="px-5 py-3">
                  <span
                    className={`text-xs px-2 py-0.5 rounded-stamp border ${
                      k.prijavljenNaNewsletter
                        ? "border-moss/40 text-moss bg-moss/10"
                        : "border-ink-700 text-ink-400"
                    }`}
                  >
                    {k.prijavljenNaNewsletter ? "Prijavljen" : "Nije prijavljen"}
                  </span>
                </td>
                <td className="px-5 py-3 text-xs text-ink-400">
                  {k.wooCustomerId ? `#${k.wooCustomerId}` : "gost"}
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={7} className="px-5 py-6 text-center text-ink-400">
                  Nema kupaca još — uvezi ih iz Postavke → WooCommerce, ili
                  čekaj da stignu preko webhooka.
                </td>
              </tr>
            )}
          </tbody>
        </table></div>
      </section>
    </div>
  );
}
