"use client";

import { fill } from "@/lib/events";
import { usePlacesLeft } from "./usePlaces";

type Labels = { placesLeft: string; onePlaceLeft: string; full: string };

/**
 * "4 places left" / "Fully booked". Shows nothing until the worker has answered, nor while a date that takes a
 * single booking (places: 1) is free: "1 place left" would be wrong when that booking can be for two guests.
 */
export default function PlacesLeft({ slug, places, labels }: { slug: string; places: number; labels: Labels }) {
  const left = usePlacesLeft(slug);
  if (left === undefined || (places === 1 && left > 0)) return null;
  const text = left <= 0 ? labels.full : left === 1 ? labels.onePlaceLeft : fill(labels.placesLeft, { n: left });
  return <span className={`places-left ${left <= 0 ? "places-left--full" : left <= 3 ? "places-left--few" : ""}`}>{text}</span>;
}
