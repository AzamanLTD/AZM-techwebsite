const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const app = require("../index");

const open = async (env = {}) => {
  const before = {};
  for (const key of ["PLAY_STORE_URL", "APP_STORE_URL"]) {
    before[key] = process.env[key];
    if (env[key]) process.env[key] = env[key];
    else delete process.env[key];
  }
  const server = app.listen(0);
  try {
    const res = await fetch(`http://localhost:${server.address().port}/`);
    assert.equal(res.status, 200);
    return await res.text();
  } finally {
    server.close();
    for (const [key, value] of Object.entries(before)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
};

const choices = (html) => html.match(/<(a|button) class="download__choice"[^>]*>/g) || [];

test("before the app is in a store, both choices lead to the waitlist", async () => {
  const html = await open();
  assert.match(html, /Download Azaman/);
  assert.match(html, /Download for iOS<small>Coming to the App Store/);
  assert.match(html, /Download for Android<small>Coming to Google Play/);
  assert.equal(choices(html).length, 4);
  for (const choice of choices(html)) assert.match(choice, /^<button.*data-waitlist/);
  assert.doesNotMatch(html, /Try Azaman|azm-web-demo/);
});

test("a store address turns that choice into a link, and only a safe address does", async () => {
  const html = await open({
    PLAY_STORE_URL: "https://play.google.com/store/apps/details?id=com.azaman.app",
    APP_STORE_URL: "javascript:alert(1)",
  });
  const links = choices(html).filter((choice) => choice.startsWith("<a"));
  assert.equal(links.length, 2);
  for (const link of links) assert.match(link, /href="https:\/\/play\.google\.com\/store/);
  assert.match(html, /Download for iOS<small>Coming to the App Store/);
  assert.doesNotMatch(html, /javascript:alert/);
});

test("every picture on the page is one we ship", async () => {
  const html = await open();
  const pictures = new Set([...html.matchAll(/(?:src|href)="\/?(images\/[^"]+)"/g)].map((m) => m[1]));
  assert.ok(pictures.size > 10);
  for (const picture of pictures) {
    assert.ok(fs.existsSync(path.join(__dirname, "../public", picture)), picture);
  }
  assert.doesNotMatch(html, /nike|ikea|sephora|netflix|spotify|udemy/i);
});

test("each place the card can rest is in the page", async () => {
  const html = await open();
  const sections = [...html.matchAll(/data-section="(\w+)"/g)].map((m) => m[1]);
  assert.deepEqual(sections, ["hero", "mall", "chat", "split", "super", "lock", "footer"]);
  for (const section of sections) assert.match(html, new RegExp(`card-slot--${section}`));
});
