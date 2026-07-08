// Real Scapin family photos, bundled as local assets (no hotlinking).
export const DISH_IMAGES: Record<string, any> = {
  "ravioli-amarone": require("../assets/dishes/ravioli.jpg"),
  "bigoli-ragu": require("../assets/dishes/bigoli.jpg"),
  "guancetta-valpolicella": require("../assets/dishes/guancetta.jpg"),
  "baccala-mantecato": require("../assets/dishes/baccala.jpg"),
  "risotto-amarone": require("../assets/dishes/risotto.jpg"),
  "tiramisu-coppetta": require("../assets/dishes/tiramisu.jpg"),
};

export const BRAND = {
  cover: require("../assets/brand/cover.jpg"),
  exterior: require("../assets/brand/exterior.jpg"),
  counter: require("../assets/brand/counter.jpg"),
  erminio: require("../assets/brand/erminio.jpg"),
};

// Backend filenames (served at /api/img/<file>) for OG images on shared links.
export const DISH_IMAGE_FILE: Record<string, string> = {
  "ravioli-amarone": "amarone-tortelli.jpg",
  "bigoli-ragu": "duck-ragout-bigoli.jpg",
  "guancetta-valpolicella": "drunken-cheek.jpg",
  "baccala-mantecato": "bacalenta.jpg",
  "risotto-amarone": "amarone-risotto.jpg",
  "tiramisu-coppetta": "tiramisu.jpg",
};
