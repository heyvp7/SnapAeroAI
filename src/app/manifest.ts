import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "SnapAeroAI — Urban Air Quality Assistant",
    short_name: "SnapAeroAI",
    description:
      "Snap room photos to get prioritized indoor air quality tasks alongside live outdoor AQI ventilation advice.",
    start_url: "/",
    display: "standalone",
    background_color: "#090d16",
    theme_color: "#0ea5e9",
    orientation: "any",
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
    ],
  };
}
