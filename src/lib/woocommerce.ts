type WooKredencijali = {
  siteUrl: string;
  consumerKey: string;
  consumerSecret: string;
};

async function wooFetch(
  { siteUrl, consumerKey, consumerSecret }: WooKredencijali,
  putanja: string,
  opcije: { method?: string; body?: unknown } = {}
) {
  const url = new URL(
    `${siteUrl.replace(/\/$/, "")}/wp-json/wc/v3/${putanja}`
  );
  url.searchParams.set("consumer_key", consumerKey);
  url.searchParams.set("consumer_secret", consumerSecret);

  const res = await fetch(url.toString(), {
    method: opcije.method ?? "GET",
    headers: {
      Accept: "application/json",
      ...(opcije.body ? { "Content-Type": "application/json" } : {}),
    },
    body: opcije.body ? JSON.stringify(opcije.body) : undefined,
    cache: "no-store",
  });

  if (!res.ok) {
    const tijelo = await res.text();
    throw new Error(`WooCommerce API ${res.status}: ${tijelo.slice(0, 200)}`);
  }

  return res.json();
}

export async function wooDohvatiProizvode(kred: WooKredencijali, perPage = 20) {
  return wooFetch(kred, `products?per_page=${perPage}&status=publish`);
}

export async function wooDohvatiNarudzbe(kred: WooKredencijali, perPage = 20) {
  return wooFetch(kred, `orders?per_page=${perPage}`);
}

export async function wooDohvatiKupce(kred: WooKredencijali, perPage = 20) {
  return wooFetch(kred, `customers?per_page=${perPage}`);
}

export async function wooAzurirajCijenu(
  kred: WooKredencijali,
  productId: number,
  regularPrice: number
) {
  return wooFetch(kred, `products/${productId}`, {
    method: "PUT",
    body: { regular_price: String(regularPrice) },
  });
}
