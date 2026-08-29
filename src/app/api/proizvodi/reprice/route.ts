import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { gotoviProizvodi } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { getSvePostavke } from "@/lib/settings";
import { wooAzurirajCijenu } from "@/lib/woocommerce";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const { id, cijena, posaljiUWoo } = await req.json();

  if (typeof id !== "number" || typeof cijena !== "number") {
    return NextResponse.json({ error: "Nevažeći podaci" }, { status: 400 });
  }

  const [proizvod] = await db
    .update(gotoviProizvodi)
    .set({ prodajnaCijena: cijena })
    .where(eq(gotoviProizvodi.id, id))
    .returning();

  if (!proizvod) {
    return NextResponse.json({ error: "Proizvod nije pronađen" }, { status: 404 });
  }

  if (posaljiUWoo && proizvod.wooProductId) {
    const p = await getSvePostavke();
    const siteUrl = p.WC_SITE_URL || p.WP_SITE_URL;

    if (!siteUrl || !p.WOOCOMMERCE_CONSUMER_KEY || !p.WOOCOMMERCE_CONSUMER_SECRET) {
      return NextResponse.json(
        { ok: true, proizvod, wooSync: "preskočeno — WooCommerce ključevi nisu podešeni" },
        { status: 200 }
      );
    }

    try {
      await wooAzurirajCijenu(
        {
          siteUrl,
          consumerKey: p.WOOCOMMERCE_CONSUMER_KEY,
          consumerSecret: p.WOOCOMMERCE_CONSUMER_SECRET,
        },
        proizvod.wooProductId,
        cijena
      );

      await db
        .update(gotoviProizvodi)
        .set({ wooSyncedAt: new Date().toISOString() })
        .where(eq(gotoviProizvodi.id, id));

      return NextResponse.json({ ok: true, proizvod, wooSync: "poslano" });
    } catch (e) {
      return NextResponse.json(
        {
          ok: true,
          proizvod,
          wooSync: `greška — ${e instanceof Error ? e.message : "nepoznata greška"}`,
        },
        { status: 200 }
      );
    }
  }

  return NextResponse.json({ ok: true, proizvod });
}
