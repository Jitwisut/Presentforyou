import type { MetadataRoute } from "next";
import { brand, catalog } from "@/lib/seo/catalog";

/**
 * Name, icons and full screen for "Add to Home Screen" (components/InstallCard shows people how).
 * On iPhone the app has its own cookies, apart from Safari: see separateApp in lib/install.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: brand,
    short_name: brand,
    description: catalog["/"].description,
    lang: "th-TH",
    id: "/",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#fff9f4",
    theme_color: "#fff9f4",
    icons: [
      { src: "/app-icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/app-icon-512.png", sizes: "512x512", type: "image/png" },
      // Android cuts this one into a circle or a rounded square, so the picture stays well inside
      { src: "/app-icon-maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
