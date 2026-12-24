const express = require("express");
const compression = require("compression")
const path = require("path");
const preloadables = require("./preloadables");
const { createLinks, webUrl } = require("./links");
const app = express();
const port = process.env.port || 3000;

app.use(express.static(path.join(__dirname, "public")));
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
