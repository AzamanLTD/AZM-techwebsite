const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const vm = require("node:vm");
const express = require("express");
const { createLinks } = require("../links");

const STORE = {
  businessName: 'Ama\'s "Kitchen" <b>',
  category: "FOOD_BEVERAGE",
  description: "Jollof by the river",
  coverPhotoUrl: "https://img.test/cover.jpg",
  logoUrl: "http://img.test/logo.jpg",
  contactEmail: "private@example.com",
};
const PRODUCTS = [
  { id: "p1", name: "Jollof", description: "Smoky", priceGhs: 45, priceUsdc: 3, imageUrls: ["https://img.test/j.jpg"] },
  { id: "p2", name: "Waakye", priceGhs: null, priceUsdc: 4, imageUrls: [] },
];

async function open(link, { env = {}, down = false } = {}) {
  const asked = [];
  const app = express();
  app.set("views", path.join(__dirname, "..", "views"));
  app.set("view engine", "pug");
  const links = createLinks({
    env,
    fetchJson: async (p) => {
      asked.push(p);
      if (down) return { status: 0, body: null };
      if (p === "/api/business/BIZ-1") return { status: 200, body: { business: STORE } };
      if (p.startsWith("/api/business/BIZ-1/products")) return { status: 200, body: { products: PRODUCTS } };
      if (p.startsWith("/api/storefront/s1/")) return { status: 200, body: { data: { business: { name: "Ama", category: "RETAIL" } } } };
      return { status: 404, body: null };
    },
  });
  app.use(links);
  app.use((req, res) => links.gone(res));
  const server = app.listen(0);
  try {
    const res = await fetch(`http://127.0.0.1:${server.address().port}${link}`);
    return { status: res.status, type: res.headers.get("content-type"), cache: res.headers.get("cache-control"), referrer: res.headers.get("referrer-policy"), body: await res.text(), asked };
  } finally {
    server.close();
  }
}

test("a store link shows the store, and only its public side", async () => {
  const r = await open("/business/BIZ-1");
  assert.equal(r.status, 200);
  assert.match(r.body, /property="og:title" content="Ama's &quot;Kitchen&quot; &lt;b&gt;"/);
  assert.match(r.body, /property="og:image" content="https:\/\/img\.test\/cover\.jpg"/);
  assert.match(r.body, /property="og:url" content="https:\/\/azaman\.tech\/business\/BIZ-1"/);
  assert.match(r.body, /href="azaman:\/\/business\/BIZ-1"/);
  assert.doesNotMatch(r.body, /private@example\.com|http:\/\/img\.test|noindex/);
});

test("a product link shows its cedi price, and no price when there is none", async () => {
  const jollof = await open("/business/BIZ-1?product=p1");
  assert.match(jollof.body, /<h1>Jollof<\/h1>/);
  assert.match(jollof.body, /GH₵ 45\.00/);
  assert.match(jollof.body, /href="azaman:\/\/business\/BIZ-1\?product=p1"/);
  const waakye = await open("/business/BIZ-1?product=p2");
  assert.match(waakye.body, /<h1>Waakye<\/h1>/);
  assert.doesNotMatch(waakye.body, /GH₵|USDC|\$/);
  // A product that is gone still leads to its store.
  assert.match((await open("/business/BIZ-1?product=old")).body, /Jollof by the river/);
});

test("a store that does not exist is a 404; an unreachable server is not", async () => {
  const missing = await open("/business/BIZ-9");
  assert.equal(missing.status, 404);
  assert.doesNotMatch(missing.body, /azaman:\/\//);
  const down = await open("/business/BIZ-1", { down: true });
  assert.equal(down.status, 200);
  assert.equal(down.cache, "no-store");
  assert.match(down.body, /A store on Azaman/);
});

test("personal links look nothing up and stay out of search engines", async () => {
  for (const link of [
    "/id/AZM-123456789",
    "/t/AbCdEfGhIjKlMnOpQrStUvWx",
    "/request/abcdefgh.ijkl",
    "/invite/KWESI123",
    "/ride/trip-1",
    "/susu/invite/tok-9",
  ]) {
    const r = await open(link);
    assert.equal(r.status, 200, link);
    assert.deepEqual(r.asked, [], link);
    assert.match(r.body, /noindex/, link);
    assert.ok(r.body.includes(`href="azaman:/${link}"`), link);
  }
});

for (const name of ["reset-password", "reset-pin", "approve-phone"]) test(`the ${name} page is kept nowhere and hands its secret to the app itself`, async () => {
  const r = await open(`/${name}`);
  assert.equal(r.status, 200);
  assert.equal(r.cache, "no-store");
  assert.equal(r.referrer, "no-referrer");
  assert.deepEqual(r.asked, []);
  assert.match(r.body, /noindex/);

  const script = r.body.match(/<script>([\s\S]*?)<\/script>/)[1];
  for (const userAgent of ["Android 14", "iPhone"]) {
    const button = { href: "", dataset: { location: `/${name}`, secret: "" } };
    vm.runInNewContext(script, {
      document: { getElementById: () => button },
      navigator: { userAgent },
      location: { hash: "#one-use-secret" },
    });
    assert.equal(button.href, `azaman://${name}#one-use-secret`);
  }
  // Other links are untouched by it.
  assert.doesNotMatch((await open("/invite/K")).body, /data-secret/);
});

test("a malformed link is refused before anything is asked", async () => {
  for (const link of ["/business/..%2Fadmin", "/business/BIZ-1%22%3E", "/id/me", "/t/short", "/a/b/c"]) {
    const r = await open(link);
    assert.equal(r.status, 404, link);
    assert.deepEqual(r.asked, [], link);
  }
});

test("Android's file carries the release key and any added ones", async () => {
  const added = Array(32).fill("ab").join(":");
  const r = await open("/.well-known/assetlinks.json", { env: { ANDROID_CERT_SHA256: `${added}, nonsense` } });
  assert.match(r.type, /application\/json/);
  const [{ target }] = JSON.parse(r.body);
  assert.equal(target.package_name, "com.azaman.app");
  assert.deepEqual(target.sha256_cert_fingerprints.map((c) => c.slice(0, 5)), ["D7:CB", "AB:AB"]);
});

test("the iPhone file waits for the Apple team", async () => {
  assert.equal((await open("/.well-known/apple-app-site-association")).status, 404);
  const r = await open("/.well-known/apple-app-site-association", { env: { APPLE_TEAM_ID: "AB12CD34EF" } });
  assert.match(r.type, /application\/json/);
  const [details] = JSON.parse(r.body).applinks.details;
  assert.deepEqual(details.appIDs, ["AB12CD34EF.com.azaman.app"]);
  for (const path of ["/reset-password", "/reset-pin", "/approve-phone"]) {
    assert.ok(details.components.some((c) => c["/"] === path), path);
  }
});

test("the store buttons appear only when the app is in a store", async () => {
  assert.doesNotMatch((await open("/invite/K")).body, /<a href="[^"]*">Google Play/);
  const r = await open("/invite/K", { env: { PLAY_STORE_URL: "https://play.google.com/store/apps/details?id=com.azaman.app" } });
  assert.match(r.body, />Google Play<\/a>/);
});
