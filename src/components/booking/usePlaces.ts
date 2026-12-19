"use client";

import { useEffect, useState } from "react";
import { withBase } from "@/lib/basePath";

/** Places left per event, from the site worker (/api/availability). One request per page, shared by every caller. */
export type Availability = Record<string, number>;

let request: Promise<Availability | null> | null = null;

function load() {
  request ??= fetch(withBase("/api/availability"), { headers: { Accept: "application/json" } })
    .then((response) => (response.ok ? response.json() : null))
    .catch(() => null);
  return request;
}

/** Places left for one event; undefined while loading or when the worker isn't reachable (e.g. next dev). */
export function usePlacesLeft(slug: string) {
  const [left, setLeft] = useState<number | undefined>();
  useEffect(() => {
    let live = true;
    load().then((availability) => {
      if (live && availability && slug in availability) setLeft(availability[slug]);
    });
    return () => {
      live = false;
    };
  }, [slug]);
  return left;
}
