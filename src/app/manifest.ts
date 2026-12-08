import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "VENORA — Flexible Commercial Space",
    short_name: "VENORA",
    description: "Flexible commercial space, made simpler. Find · Book · Grow in Delhi NCR.",
    start_url: "/",
    display: "standalone",
    background_color: "#123D2F",
    theme_color: "#123D2F",
    icons: [
      {
        src: "/images/spaces/office.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}
