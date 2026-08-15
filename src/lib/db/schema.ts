import { sqliteTable, text, integer, real } from "drizzle-orm/sqlite-core";

/* ── Materijali: mirrors "Sirovine" sheet (zlato, srebro, platina, legure) ── */
export const sirovine = sqliteTable("sirovine", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  datum: text("datum").notNull(), // DD.MM.YYYY, as in the source spreadsheet
  brojDokumenta: text("broj_dokumenta"),
  dobavljac: text("dobavljac"),
  vrstaMetala: text("vrsta_metala").notNull(), // Au, Ag, Pt...
  cistoca: integer("cistoca").notNull(), // 585, 750, 925
  kolicinaG: real("kolicina_g").notNull(),
  cijenaPoG: real("cijena_po_g"),
  ukupno: real("ukupno"),
  smjer: text("smjer", { enum: ["ulaz", "izlaz"] }).notNull(),
  napomena: text("napomena"),
  status: text("status", { enum: ["na_stanju", "u_dolasku"] }).default(
    "na_stanju"
  ),
});

/* ── Materijali: mirrors "Kamenje" sheet ── */
export const kamenje = sqliteTable("kamenje", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  datum: text("datum").notNull(),
  brojDokumenta: text("broj_dokumenta"),
  dobavljac: text("dobavljac"),
  vrsta: text("vrsta").notNull(),
  velicinaKarat: text("velicina_karat"),
  kolicinaKom: real("kolicina_kom").notNull(),
  cijenaPoKom: real("cijena_po_kom"),
  ukupno: real("ukupno"),
  smjer: text("smjer", { enum: ["ulaz", "izlaz"] }).notNull(),
  napomena: text("napomena"),
  status: text("status", { enum: ["na_stanju", "u_dolasku"] }).default(
    "na_stanju"
  ),
});

/* ── Materijali: mirrors "Potrošni materijal" sheet ── */
export const potrosniMaterijal = sqliteTable("potrosni_materijal", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  datum: text("datum").notNull(),
  brojDokumenta: text("broj_dokumenta"),
  dobavljac: text("dobavljac"),
  nazivMaterijala: text("naziv_materijala").notNull(),
  jedinica: text("jedinica"),
  kolicina: real("kolicina").notNull(),
  cijenaPoJed: real("cijena_po_jed"),
  ukupno: real("ukupno"),
  smjer: text("smjer", { enum: ["ulaz", "izlaz"] }).notNull(),
  napomena: text("napomena"),
  status: text("status", { enum: ["na_stanju", "u_dolasku"] }).default(
    "na_stanju"
  ),
});

/* ── Proizvodnja: mirrors "Radni nalozi" sheet ── */
export const radniNalozi = sqliteTable("radni_nalozi", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  brojNaloga: text("broj_naloga").notNull().unique(),
  datumPocetka: text("datum_pocetka").notNull(),
  datumZavrsetka: text("datum_zavrsetka"),
  opisProizvoda: text("opis_proizvoda").notNull(),
  metal: text("metal"), // vrsta + čistoća, npr. "Au 585"
  utrosenoG: real("utroseno_g"),
  kamenjeOpis: text("kamenje_opis"),
  potrosniMaterijalOpis: text("potrosni_materijal_opis"),
  otpadG: real("otpad_g"),
  tezinaGotovogG: real("tezina_gotovog_g"),
  sifraGotovog: text("sifra_gotovog"),
  napomena: text("napomena"),
  status: text("status", {
    enum: ["u_izradi", "zavrseno", "otkazano"],
  }).default("u_izradi"),
  izvorNarudzbaId: integer("izvor_narudzba_id").references(() => narudzbe.id), // ako je nalog auto-generisan iz porudžbine
  potrebniMaterijali: text("potrebni_materijali"), // čitljiva lista nedostajućih materijala (auto-generisano)
});

/* ── Proizvodi: mirrors "Gotovi proizvodi" sheet, extended with Woo sync ── */
export const gotoviProizvodi = sqliteTable("gotovi_proizvodi", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  sifra: text("sifra").notNull().unique(),
  opis: text("opis").notNull(),
  metalCistoca: text("metal_cistoca"),
  tezinaG: real("tezina_g"),
  kamenjeOpis: text("kamenje_opis"),
  datumZavrsetka: text("datum_zavrsetka"),
  nabavnaVrijednost: real("nabavna_vrijednost"),
  prodajnaCijena: real("prodajna_cijena"), // CRM-native: editable retail price
  status: text("status", {
    enum: ["na_zalihi", "prodano", "rezervirano"],
  }).default("na_zalihi"),
  datumProdaje: text("datum_prodaje"),
  brojRacuna: text("broj_racuna"),
  napomena: text("napomena"),
  wooProductId: integer("woo_product_id"), // link to WooCommerce product
  wooSyncedAt: text("woo_synced_at"),
  wooSirovoJson: text("woo_sirovo_json"), // raw WooCommerce product JSON — full field set for the detail popup
});

/* ── Materijali potrebni po proizvodu (BOM) — koliko zlata/srebra/dijamanata/
   cirkona itd. je potrebno za IZRADU JEDNOG KOMADA datog proizvoda. Ovo je
   osnova za automatsko generisanje radnog naloga kad porudžbina stigne a
   materijal nije na stanju. ── */
export const proizvodMaterijali = sqliteTable("proizvod_materijali", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  proizvodId: integer("proizvod_id")
    .notNull()
    .references(() => gotoviProizvodi.id),
  tip: text("tip", {
    enum: ["zlato", "srebro", "platina", "dijamant", "cirkon", "kamenje", "ostalo"],
  }).notNull(),
  naziv: text("naziv").notNull(), // npr. "Au 585" ili "Dijamant 0.05ct VS1"
  potrebnaKolicina: real("potrebna_kolicina").notNull(),
  jedinica: text("jedinica").notNull(), // g, kom, ct
});

/* ── Inventura ── */
export const inventura = sqliteTable("inventura", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  datumInventure: text("datum_inventure").notNull(),
  vrsta: text("vrsta", {
    enum: ["sirovina", "kamenje", "potrosni", "gotovo"],
  }).notNull(),
  opisSifra: text("opis_sifra").notNull(),
  knjigovodstvenoStanje: real("knjigovodstveno_stanje"),
  stvarnoIzmjereno: real("stvarno_izmjereno"),
  razlika: real("razlika"),
  jedinica: text("jedinica"),
  napomenaOdluka: text("napomena_odluka"),
});

/* ── Kupci: synced from WooCommerce, extended in-CRM ── */
export const kupci = sqliteTable("kupci", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  wooCustomerId: integer("woo_customer_id").unique(),
  ime: text("ime").notNull(),
  email: text("email").notNull().unique(),
  telefon: text("telefon"),
  grad: text("grad"),
  ukupnoPotroseno: real("ukupno_potroseno").default(0),
  brojNarudzbi: integer("broj_narudzbi").default(0),
  prijavljenNaNewsletter: integer("prijavljen_na_newsletter", {
    mode: "boolean",
  }).default(false),
  napomena: text("napomena"),
  kreiran: text("kreiran"),
});

/* ── Newsletter kampanje ── */
export const newsletterKampanje = sqliteTable("newsletter_kampanje", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  naslov: text("naslov").notNull(),
  sadrzaj: text("sadrzaj"),
  status: text("status", {
    enum: ["nacrt", "poslano", "zakazano"],
  }).default("nacrt"),
  datumSlanja: text("datum_slanja"),
  brojPrimatelja: integer("broj_primatelja"),
  brojOtvaranja: integer("broj_otvaranja"),
});

/* ── Affiliate ── */
export const affiliatePartneri = sqliteTable("affiliate_partneri", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  ime: text("ime").notNull(),
  email: text("email").notNull().unique(),
  kodZaPracenje: text("kod_za_pracenje").notNull().unique(),
  provizijaPosto: real("provizija_posto").default(10),
  status: text("status", { enum: ["aktivan", "neaktivan", "na_cekanju"] })
    .notNull()
    .default("na_cekanju"),
  ukupnoZaraceno: real("ukupno_zaraceno").default(0),
  brojNarudzbi: integer("broj_narudzbi").default(0),
  kreiran: text("kreiran"),
});

export const affiliateNarudzbe = sqliteTable("affiliate_narudzbe", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  affiliateId: integer("affiliate_id")
    .notNull()
    .references(() => affiliatePartneri.id),
  wooOrderId: integer("woo_order_id").notNull(),
  iznosNarudzbe: real("iznos_narudzbe").notNull(),
  provizija: real("provizija").notNull(),
  datum: text("datum").notNull(),
});

/* ── Upiti: contact-form submissions and inquiry-list signups from the site ── */
export const upiti = sqliteTable("upiti", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  ime: text("ime").notNull(),
  email: text("email").notNull(),
  telefon: text("telefon"),
  poruka: text("poruka"),
  izvor: text("izvor", {
    enum: ["kontakt_forma", "newsletter", "ostalo"],
  }).default("kontakt_forma"),
  status: text("status", {
    enum: ["novo", "u_obradi", "zavrseno"],
  }).default("novo"),
  kreiran: text("kreiran").notNull(),
});

/* ── Narudžbe: WooCommerce orders, ingested via the WP connector webhook ── */
export const narudzbe = sqliteTable("narudzbe", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  wooOrderId: integer("woo_order_id").notNull().unique(),
  kupacIme: text("kupac_ime"),
  kupacEmail: text("kupac_email"),
  iznos: real("iznos").notNull(),
  status: text("status", {
    enum: ["na_cekanju", "u_obradi", "poslano", "zavrseno", "otkazano"],
  }).notNull(),
  datum: text("datum").notNull(),
  napomena: text("napomena"),
});

/* ── Stavke narudžbe — koji proizvod i u kojoj količini, potrebno za
   automatsku provjeru materijala i generisanje radnog naloga ── */
export const narudzbaStavke = sqliteTable("narudzba_stavke", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  narudzbaId: integer("narudzba_id")
    .notNull()
    .references(() => narudzbe.id),
  wooProductId: integer("woo_product_id"),
  proizvodId: integer("proizvod_id").references(() => gotoviProizvodi.id),
  naziv: text("naziv").notNull(),
  kolicina: integer("kolicina").notNull(),
});

/* ── Dolazne fakture: accounts payable — dobavljači zlata, dijamanata itd.
   NAPOMENA: datumIzdavanja i rokPlacanja se čuvaju u ISO formatu
   (YYYY-MM-DD), za razliku od "datum" polja u tablicama koje prate
   originalnu Excel tablicu (DD.MM.YYYY) — ovdje je ISO neophodan jer se
   datumi porede (kasni li faktura) i mapiraju na kalendar. ── */
export const dolazneFakture = sqliteTable("dolazne_fakture", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  brojFakture: text("broj_fakture").notNull(),
  dobavljac: text("dobavljac").notNull(),
  kategorija: text("kategorija", {
    enum: ["zlato", "srebro", "dijamanti", "kamenje", "potrosni", "ostalo"],
  }).notNull(),
  iznos: real("iznos").notNull(),
  valuta: text("valuta").default("EUR"),
  datumIzdavanja: text("datum_izdavanja").notNull(), // YYYY-MM-DD
  rokPlacanja: text("rok_placanja").notNull(), // YYYY-MM-DD
  status: text("status", {
    enum: ["neplaceno", "placeno", "kasni"],
  }).default("neplaceno"),
  datumPlacanja: text("datum_placanja"),
  napomena: text("napomena"),
});

/* ── Obaveze: calendar tasks — manual entries + ones linked to a fakturu ── */
export const obaveze = sqliteTable("obaveze", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  naslov: text("naslov").notNull(),
  opis: text("opis"),
  datum: text("datum").notNull(), // YYYY-MM-DD
  tip: text("tip", {
    enum: ["faktura", "radni_nalog", "ostalo"],
  }).default("ostalo"),
  povezanaFakturaId: integer("povezana_faktura_id").references(
    () => dolazneFakture.id
  ),
  zavrseno: integer("zavrseno", { mode: "boolean" }).default(false),
});

/* ── Postavke: runtime-konfigurabilni ključevi (API konekcije) — čita se
   prije env varijabli, tako da se sve može povezati klikom u UI umjesto
   ručnog editovanja .env fajla na serveru ── */
export const postavke = sqliteTable("postavke", {
  kljuc: text("kljuc").primaryKey(),
  vrijednost: text("vrijednost").notNull(),
  azurirano: text("azurirano").notNull(),
});

/* ── Dnevnik: dnevne bilješke o radu (ljevanje, problemi, itd.) — jedan
   zapis po danu, editabilan, pretraživ po datumu ── */
export const dnevnikZapisi = sqliteTable("dnevnik_zapisi", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  datum: text("datum").notNull().unique(), // YYYY-MM-DD
  sadrzaj: text("sadrzaj").notNull(),
  azuriran: text("azuriran").notNull(),
});

/* ── Cijena zlata: hourly cache from goldprice.dev, read by the dashboard ── */
export const cijenaZlataPovijest = sqliteTable("cijena_zlata_povijest", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  vrijeme: text("vrijeme").notNull(),
  cijenaEurPoUnci: real("cijena_eur_po_unci").notNull(),
  cijenaEurPoGramu925: real("cijena_eur_po_gramu_925"),
  cijenaEurPoGramu750: real("cijena_eur_po_gramu_750"),
  cijenaEurPoGramu585: real("cijena_eur_po_gramu_585"),
});
