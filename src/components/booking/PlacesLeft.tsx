"use client";

import { fill } from "@/lib/events";
import { usePlacesLeft } from "./usePlaces";

type Labels = { placesLeft: string; onePlaceLeft: string; full: string };

/** "4 places left" / "Fully booked". Shows nothing until the worker has answered. */
export default function PlacesLeft({ slug, labels }: { slug: string; labels: Labels }) {
  const left = usePlacesLeft(slug);
  if (left === undefined) return null;
  const text = left <= 0 ? labels.full : left === 1 ? labels.onePlaceLeft : fill(labels.placesLeft, { n: left });
  return <span className={`places-left ${left <= 0 ? "places-left--full" : left <= 3 ? "places-left--few" : ""}`}>{text}</span>;
}
