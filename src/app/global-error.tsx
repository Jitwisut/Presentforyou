"use client";
import PageError from "./error";
import "./globals.css";

export default function GlobalError(props: Parameters<typeof PageError>[0]) {
  return <html lang="th"><body><PageError {...props} /></body></html>;
}
