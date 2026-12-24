const crypto = require("crypto");
const express = require("express");
const fs = require("fs");
const compression = require("compression")
const path = require("path");
const preloadables = require("./preloadables");
const { createLinks, webUrl } = require("./links");
const app = express();
const port = process.env.port || 3000;

const publicDir = path.join(__dirname, "public");

// A file's address changes with its content, so nobody is left with an old
// script after an update.
app.locals.asset = (name) => {
  const hash = crypto.createHash("sha256").update(fs.readFileSync(path.join(publicDir, name))).digest("hex");
  return `/${name}?v=${hash.slice(0, 10)}`;
};

app.use(
  express.static(publicDir, {
    setHeaders: (res, file) => {
      if (/\.(webp|png|woff2|otf)$/.test(file)) {
        res.setHeader("Cache-Control", "public, max-age=86400, stale-while-revalidate=604800");
      }
    },
  })
);
app.use(compression())
app.set("views", path.join(__dirname, "views"));
app.set("view engine", "pug");

app.get("/", (req, res) => {
  res.render("pages/home", {
    preloadables,
    storeUrls: {
      ios: webUrl(process.env.APP_STORE_URL),
      android: webUrl(process.env.PLAY_STORE_URL),
    },
  });
});

app.get("/privacy", (req, res) => {
  res.render("pages/privacy");
});

app.get("/terms", (req, res) => {
  res.render("pages/terms");
});

const links = createLinks();
app.use(links);

app.get("/:invalid", (req, res) => {
  res.redirect("/");
});

app.use((req, res) => links.gone(res));

if (require.main === module) {
  app.listen(port, () => {
    console.log(
      `\x1b[32m Server listening at\x1b[0m`,
      `\x1b[4mhttp://localhost:${port}\x1b[0m`
    );
  });
}

module.exports = app;
