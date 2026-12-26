// Shared links from the Azaman app.
//
// A link such as https://azaman.tech/business/BIZ-123 opens the app on a phone
// that has it. Everyone else, and every chat app that draws a preview, gets
// the page made here: what was shared, a picture, and how to open it.
//
//   /.well-known/assetlinks.json              Android: these links are the app's
//   /.well-known/apple-app-site-association   iPhone: the same
//
// Settings (all optional):
//   APPLE_TEAM_ID         without it the iPhone file is not served
//   ANDROID_CERT_SHA256   more signing fingerprints, separated by commas; add
//                         the Play App Signing one when the app is on Play
//   PLAY_STORE_URL, APP_STORE_URL   shown once the app is in that store
//   AZAMAN_API            the public server the store details come from

const express = require("express");

const SITE = "https://azaman.tech";
const ANDROID_APP = "com.azaman.app";
const RELEASE_CERT =
  "D7:CB:D9:02:E2:F0:35:10:B9:56:B4:5D:F8:0D:20:B1:74:C5:9B:D3:9D:44:C5:E3:CB:7F:23:BF:4C:AF:6E:76";
const LINK_PATHS = [
  "/business/*",
  "/ride/*",
  "/storefront/*",
  "/susu/invite/*",
  "/invite/*",
  "/id/*",
  "/t/*",
  "/r/*",
  "/request/*",
  "/reset-password",
  "/reset-pin",
  "/approve-phone",
];

const KINDS = {
  FOOD_BEVERAGE: "Food and drink",
  RETAIL: "Shop",
  HOSPITALITY: "Place to stay",
  REAL_ESTATE: "Place to stay",
  LOGISTICS: "Travel",
  FUEL: "Fuel station",
};

// Links whose page says the same thing for everyone. Nothing is looked up, so
// a preview never shows a person's name, a table or an amount.
const PLAIN = {
  id: {
    title: "Add me on Azaman",
    text: "Open this link in Azaman to see who it is and add them.",
    pattern: /^AZM-\d{9}$/i,
  },
  t: {
    title: "Your table is ready",
    text: "Open this link in Azaman to see the menu, order and ask for the bill from your table.",
    pattern: /^[A-Za-z0-9_-]{16,128}$/,
  },
  request: {
    title: "A payment request on Azaman",
    text: "Open this link in Azaman to see who sent it and how much it is for.",
    pattern: /^[A-Za-z0-9._~-]{8,1024}$/,
  },
  invite: {
    title: "You are invited to Azaman",
    text: "Chat, order food, shop, book a stay and travel, in one app made for Ghana.",
    pattern: /^[A-Za-z0-9_-]{1,64}$/,
  },
  ride: {
    title: "A trip on Azaman",
    text: "Open this link in Azaman to see the route, the time and the seats left.",
    pattern: /^[A-Za-z0-9_-]{1,128}$/,
  },
};

// Links from an email that carry a secret.
const SECRET = {
  "reset-password": {
    title: "Choose a new password",
    text: "Open this link in Azaman to choose a new password. It works once, for a short time.",
  },
  "reset-pin": {
    title: "Choose a new PIN",
    text: "Open this link in Azaman to choose a new PIN. It works once, for a short time.",
  },
  "approve-phone": {
    title: "Sign in on your new phone",
    text: "Open this link on the phone you are signing in on, or type the code from the email there. If you did not ask for it, someone knows your PIN: open Azaman and set a new one.",
  },
};

const BUSINESS_ID = /^BIZ-[A-Za-z0-9_-]{1,64}$/;
const RECORD_ID = /^[A-Za-z0-9_-]{1,128}$/;

const text = (value, max) => {
  const clean = String(value ?? "").replace(/\s+/g, " ").trim();
  return clean.length > max ? `${clean.slice(0, max - 1).trimEnd()}…` : clean;
};

const webUrl = (value) => {
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.href : null;
  } catch {
    return null;
  }
};

const cedis = (value) => {
  const amount = Number(value);
  if (value === null || value === undefined || !Number.isFinite(amount) || amount <= 0) return null;
  return `GH₵ ${amount.toLocaleString("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

// Ghana keeps UTC all year.
const day = (value) => {
  const at = new Date(value);
  return value && !Number.isNaN(at.getTime())
    ? at.toLocaleString("en-GB", { timeZone: "Africa/Accra", day: "numeric", month: "long", year: "numeric" })
    : null;
};
const clock = (value) => new Date(value).toLocaleString("en-GB", { timeZone: "Africa/Accra", hour: "2-digit", minute: "2-digit" });

/** An amount of a receipt as the server has it. Zero is an amount; one it does not have is a dash. */
const paper = (value) => {
  const amount = Number(value);
  if (value === null || value === undefined || value === "" || !Number.isFinite(amount)) return "—";
  return amount.toLocaleString("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};

const PAID_WITH = { CASH: "Cash", MOMO: "Mobile money", MOBILE_MONEY: "Mobile money", CARD: "Card" };

/** What views/pages/receipt.pug shows of GET /api/public/receipts/:token. */
function receiptView(receipt) {
  const cedi = receipt.currency === "GHS";
  const total = (value) => (cedi && paper(value) !== "—" ? `GH₵ ${paper(value)}` : "—");
  const shop = text(receipt.shop?.name, 80) || "A shop on Azaman";
  const branch = receipt.branch || {};
  return {
    shop,
    initial: shop[0].toUpperCase(),
    logo: webUrl(receipt.shop?.logoUrl),
    place: [text(branch.label, 80), text(branch.address, 140)].filter(Boolean).join(", ") || null,
    phone: text(branch.phone, 24) || null,
    number: text(receipt.number, 60),
    at: receipt.at,
    when: day(receipt.at) ? `${day(receipt.at)}, ${clock(receipt.at)}` : "—",
    lines: (receipt.lines || []).map((line) => ({
      name: text(line.name, 160), note: text(line.note, 160) || null, quantity: line.quantity,
      amount: cedi ? paper(line.lineTotal) : "—",
    })),
    subtotal: total(receipt.subtotal),
    taxes: (receipt.taxLines || []).map((tax) => ({ name: text(tax.name, 60), amount: total(tax.amount) })),
    total: total(receipt.total),
    paidWith: PAID_WITH[receipt.paidWith] || null,
    cashGiven: receipt.cashGiven == null ? null : total(receipt.cashGiven),
    change: total(receipt.change),
    takenBack: receipt.takenBack ? { amount: total(receipt.takenBack.amount), when: day(receipt.takenBack.at) || "a day not recorded" } : null,
  };
}

function createLinks({ env = process.env, fetchJson = readJson(env) } = {}) {
  const router = express.Router();

  const send = (res, view, status = 200, cache = "public, max-age=0, s-maxage=300, stale-while-revalidate=3600") => {
    res.set("Cache-Control", cache);
    res.status(status).render("pages/link", {
      kind: null,
      facts: [],
      image: null,
      logo: null,
      location: null,
      secret: false,
      index: false,
      androidApp: ANDROID_APP,
      playUrl: webUrl(env.PLAY_STORE_URL),
      appStoreUrl: webUrl(env.APP_STORE_URL),
      shareUrl: SITE,
      ...view,
    });
  };

  const gone = (res) =>
    send(res, {
      title: "This link leads nowhere",
      text: "It may be old, or a part of it may be missing. Ask the person who sent it for a new one.",
    }, 404);

  router.get("/.well-known/assetlinks.json", (req, res) => {
    const certs = [RELEASE_CERT, ...String(env.ANDROID_CERT_SHA256 || "").split(",")]
      .map((c) => c.trim().toUpperCase())
      .filter((c) => /^([0-9A-F]{2}:){31}[0-9A-F]{2}$/.test(c));
    res.json([
      {
        relation: ["delegate_permission/common.handle_all_urls"],
        target: {
          namespace: "android_app",
          package_name: ANDROID_APP,
          sha256_cert_fingerprints: [...new Set(certs)],
        },
      },
    ]);
  });

  router.get("/.well-known/apple-app-site-association", (req, res) => {
    const team = String(env.APPLE_TEAM_ID || "").trim();
    if (!/^[A-Z0-9]{10}$/.test(team)) return res.status(404).end();
    res.json({
      applinks: {
        details: [
          {
            appIDs: [`${team}.${ANDROID_APP}`],
            components: LINK_PATHS.map((path) => ({ "/": path })),
          },
        ],
      },
    });
  });

  router.get("/business/:id", async (req, res) => {
    const { id } = req.params;
    if (!BUSINESS_ID.test(id)) return gone(res);
    const [wanted, record] = ["product", "room"]
      .map((key) => [key, req.query[key]])
      .find(([, value]) => typeof value === "string" && RECORD_ID.test(value)) || [];
    const path = `/business/${id}${wanted ? `?${wanted}=${encodeURIComponent(record)}` : ""}`;

    const [store, products] = await Promise.all([
      fetchJson(`/api/business/${id}`),
      wanted === "product" ? fetchJson(`/api/business/${id}/products?limit=100`) : null,
    ]);
    if (store.status === 404) return gone(res);
    const business = store.body?.business;
    if (!business?.businessName) return unknownStore(res, path);

    const name = text(business.businessName, 80);
    const kind = KINDS[business.category] || null;
    const base = {
      kind,
      image: webUrl(business.coverPhotoUrl) || webUrl(business.logoUrl),
      logo: webUrl(business.logoUrl),
      location: path,
      shareUrl: SITE + path,
      index: !wanted,
    };
    const product = products?.body?.products?.find?.((p) => p.id === record);
    if (product?.name) {
      const price = cedis(product.priceGhs);
      return send(res, {
        ...base,
        title: text(product.name, 90),
        text: text(product.description, 180) || `From ${name} on Azaman.`,
        facts: [price, product.soldOut === true ? "Sold out" : null, name].filter(Boolean),
        image: webUrl(product.imageUrls?.[0]) || base.image,
      });
    }
    return send(res, {
      ...base,
      title: name,
      text: text(business.description, 180) || `${name} is on Azaman.`,
    });
  });

  router.get("/storefront/:id", async (req, res) => {
    const { id } = req.params;
    if (!RECORD_ID.test(id)) return gone(res);
    const path = `/storefront/${id}`;
    const store = await fetchJson(`/api/storefront/${id}/products?limit=1`);
    if (store.status === 404) return gone(res);
    const business = store.body?.data?.business;
    if (!business?.name) return unknownStore(res, path);
    const name = text(business.name, 80);
    return send(res, {
      title: name,
      text: `See what ${name} has on Azaman.`,
      kind: KINDS[business.category] || null,
      location: path,
      shareUrl: SITE + path,
    });
  });

  // The server did not answer: say what is certain, and do not keep it.
  const unknownStore = (res, path) =>
    send(res, {
      title: "A store on Azaman",
      text: "Open this link in Azaman to see the store.",
      location: path,
      shareUrl: SITE + path,
    }, 200, "no-store");

  // A receipt from a shop's till, instead of paper. A sale can be taken back
  // later, so the page is never kept, and the link is not told to other sites.
  router.get("/r/:token", async (req, res) => {
    const { token } = req.params;
    if (!/^[A-Za-z0-9_-]{24}$/.test(token)) return gone(res);
    res.set("Referrer-Policy", "no-referrer");
    const answer = await fetchJson(`/api/public/receipts/${token}`);
    if (answer.status === 404) return gone(res);
    if (!answer.body?.receipt) {
      return send(res, {
        title: "The receipt could not be read just now",
        text: "It is kept safe. Open this link again in a moment.",
      }, 503, "no-store");
    }
    res.set("Cache-Control", "no-store");
    return res.render("pages/receipt", {
      ...receiptView(answer.body.receipt),
      location: `/r/${token}`,
      androidApp: ANDROID_APP,
      playUrl: webUrl(env.PLAY_STORE_URL),
    });
  });

  router.get("/susu/invite/:code", (req, res) =>
    RECORD_ID.test(req.params.code)
      ? send(res, {
          title: "A Susu invitation on Azaman",
          text: "Open this link in Azaman to see the group and decide whether to join.",
          location: `/susu/invite/${req.params.code}`,
        })
      : gone(res));

  for (const [first, page] of Object.entries(PLAIN)) {
    router.get(`/${first}/:code`, (req, res) => {
      const { code } = req.params;
      if (!page.pattern.test(code)) return gone(res);
      return send(res, {
        title: page.title,
        text: page.text,
        location: `/${first}/${encodeURIComponent(code)}`,
      });
    });
  }

  // The secret is after the #, which a browser never sends, so nothing here
  // sees it; the page's own script hands it to the app.
  for (const [name, page] of Object.entries(SECRET)) {
    router.get(`/${name}`, (req, res) => {
      res.set("Referrer-Policy", "no-referrer");
      return send(res, { ...page, location: `/${name}`, secret: true }, 200, "no-store");
    });
  }

  router.gone = gone;
  return router;
}

// { status, body } from the public server, or { status: 0 } when it cannot be
// reached in time.
function readJson(env) {
  const base = env.AZAMAN_API || "https://azm-backend-9o0b.onrender.com";
  return async (path) => {
    try {
      const res = await fetch(base + path, {
        headers: { Accept: "application/json" },
        signal: AbortSignal.timeout(5000),
      });
      return { status: res.status, body: res.ok ? await res.json() : null };
    } catch {
      return { status: 0, body: null };
    }
  };
}

module.exports = { createLinks, webUrl };
