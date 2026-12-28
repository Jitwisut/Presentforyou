import type { MetadataRoute } from "next";
import { brand, catalog } from "@/lib/seo/catalog";

/** Name and icon for "Add to Home Screen". It opens in the normal browser, where LINE login and the camera work. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: brand,
    short_name: brand,
    description: catalog["/"].description,
    lang: "th-TH",
    start_url: "/",
    display: "browser",
    background_color: "#fff9f4",
    theme_color: "#fff9f4",
    icons: [
      { src: "/icon.png", sizes: "256x256", type: "image/png" },
      { src: "/apple-icon.png", sizes: "180x180", type: "image/png" },
    ],
  };
}
