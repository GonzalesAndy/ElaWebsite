"use client";

import { useState } from "react";
import Photo from "../Photo";
import {
  day,
  euro,
  plural,
  restDueBy,
  sortEntries,
  statusText,
  today,
  type BookableEvent,
  type Entry,
  type Overview,
} from "./bookingsData";

/* Retreats, workshops and the masterclass on the bookings page: one card per event, with its people. */

export function EventsPanel({
  events,
  kind,
  removed,
  links,
}: {
  events: BookableEvent[];
  kind: "retreat" | "workshop";
  removed: Overview["removed"];
  links: boolean;
}) {
  const now = today();
  const mine = events.filter((e) => e.kind === kind);
  const upcoming = mine.filter((e) => !e.hidden && e.end >= now).sort((a, b) => a.start.localeCompare(b.start));
  const past = mine
    .filter((e) => e.end < now || (e.hidden && e.entries.length > 0))
    .sort((a, b) => b.start.localeCompare(a.start));
  const noun = kind === "retreat" ? "retreat" : "workshop";

  return (
    <>
      {upcoming.length === 0 && <p className="adm-empty">No upcoming {noun}s on the site.</p>}
      {upcoming.map((event) => (
        <EventCard key={event.slug} event={event} links={links} />
      ))}
      {(past.length > 0 || (kind === "retreat" && removed.length > 0)) && (
        <details className="adm-past">
          <summary>Past {noun}s</summary>
          {past.map((event) => (
            <EventCard key={event.slug} event={event} links={links} isPast />
          ))}
          {kind === "retreat" &&
            removed.map((group) => (
              <article key={group.slug} className="adm-card">
                <div className="adm-card-info">
                  <h3 className="adm-h3">{group.title}</h3>
                  <p className="adm-meta">No longer on the admin page · {euro(group.received)} received</p>
                </div>
                <People entries={sortEntries(group.entries)} links={links} />
              </article>
            ))}
        </details>
      )}
    </>
  );
}

function EventCard({ event, links, isPast = false }: { event: BookableEvent; links: boolean; isPast?: boolean }) {
  const booked = event.entries.filter((e) => e.type === "book" && e.status === "paid").length;
  const applied = event.entries.filter((e) => e.status === "applied").length;
  const waiting = event.entries.filter((e) => e.status === "waiting").length;
  const cancelled = event.entries.filter((e) => e.status === "cancelled").length;
  const taken = Math.min(event.places, event.places - event.left);

  return (
    <article className="adm-card" id={event.slug} aria-labelledby={`${event.slug}-title`}>
      <div className="adm-card-photo">
        <Photo src={event.image} sizes="(max-width: 760px) 100vw, 18rem" focus="50% 45%" />
      </div>
      <div className="adm-card-info">
        <p className="adm-dates">
          {event.dates}
          {event.example && <span className="adm-kind">Example on the site</span>}
          {event.mode === "apply" && <span className="adm-kind">By application</span>}
        </p>
        <h3 id={`${event.slug}-title`} className="adm-h3">
          {event.title}
        </h3>
        {isPast ? (
          <p className="adm-meta">{plural(booked, "booking")}</p>
        ) : (
          <div className="adm-places">
            <div
              className="adm-places-bar"
              role="meter"
              aria-valuemin={0}
              aria-valuemax={event.places}
              aria-valuenow={taken}
              aria-label="Places taken"
            >
              <span style={{ width: `${event.places ? (taken / event.places) * 100 : 0}%` }} />
            </div>
            <p className="adm-meta">
              {taken} of {plural(event.places, "place")} taken · {event.left} left
            </p>
          </div>
        )}
        <p className="adm-meta">
          {[
            applied > 0 && plural(applied, "application"),
            waiting > 0 && `${waiting} on the waiting list`,
            cancelled > 0 && `${cancelled} cancelled`,
          ]
            .filter(Boolean)
            .join(" · ")}
        </p>
        <dl className="adm-money">
          <div>
            <dt>Received</dt>
            <dd>{euro(event.received)}</dd>
          </div>
          {event.due > 0 && (
            <div className="adm-money-due">
              <dt>Still to collect</dt>
              <dd>{euro(event.due)}</dd>
            </div>
          )}
        </dl>
      </div>
      <People entries={sortEntries(event.entries)} links={links} start={event.start} empty="No bookings yet." />
    </article>
  );
}

export function People({
  entries,
  links,
  start,
  empty = "",
}: {
  entries: Entry[];
  links: boolean;
  start?: string;
  empty?: string;
}) {
  if (entries.length === 0) return empty ? <p className="adm-empty adm-card-rows">{empty}</p> : null;
  const dueBy = start ? restDueBy(start) : null;
  const overdue = dueBy ? dueBy.getTime() < Date.now() : false;
  return (
    <ul className="adm-rows adm-card-rows">
      {entries.map((entry) => (
        <li key={entry.id} className={entry.status === "cancelled" ? "adm-row adm-row--cancelled" : "adm-row"}>
          <div className="adm-person">
            <span className="adm-name">{entry.name || entry.email}</span>
            <a href={`mailto:${entry.email}`}>{entry.email}</a>
            {entry.phone && <a href={`tel:${entry.phone.replace(/[^\d+]/g, "")}`}>{entry.phone}</a>}
          </div>
          <div className="adm-choices">
            {entry.choices.map((choice) => (
              <span key={choice}>{choice}</span>
            ))}
            {entry.notes && <p className="adm-notes">{entry.notes}</p>}
          </div>
          <div className="adm-state">
            <span className={statusClass(entry)}>{statusText(entry)}</span>
            {entry.type === "book" && entry.status === "paid" && (
              <span className="adm-paid">
                {euro(entry.paid)} of {euro(entry.total)}
              </span>
            )}
            {entry.refunded > 0 && <span className="adm-paid">{euro(entry.refunded)} refunded</span>}
            {entry.due > 0 && dueBy && (
              <span className={overdue ? "adm-paid adm-overdue" : "adm-paid"}>
                {overdue ? "Rest was due " : "Rest due by "}
                {day(dueBy)}
              </span>
            )}
            {entry.type === "apply" && entry.status === "applied" && (
              <span className="adm-paid">{euro(entry.total)} if booked</span>
            )}
            <span className="adm-when">Booked {day(entry.bookedAt)}</span>
            {entry.due > 0 &&
              (entry.balance ? (
                <BalanceActions entry={entry} />
              ) : (
                !links && <span className="adm-when">Payment links aren&rsquo;t switched on yet</span>
              ))}
            {entry.stripeUrl && (
              <a className="adm-stripe" href={entry.stripeUrl} target="_blank" rel="noreferrer">
                {entry.status === "cancelled" ? "See in Stripe" : "Cancel or refund in Stripe"}
              </a>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}

const languageNames: Record<string, string> = { en: "English", de: "German", sk: "Slovak", it: "Italian" };

/**
 * The personal payment link for the rest of a booking, to copy and send to the guest (email, WhatsApp…).
 * It opens in the language the guest booked in.
 */
function BalanceActions({ entry }: { entry: Entry }) {
  const [copied, setCopied] = useState(false);
  const balance = entry.balance!;
  async function copy() {
    try {
      await navigator.clipboard.writeText(balance.url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      window.prompt("Copy this payment link:", balance.url);
    }
  }
  return (
    <div className="adm-balance" role="group" aria-label={`Payment link for the rest, ${entry.name}`}>
      <button type="button" className="adm-chip-btn" onClick={copy}>
        {copied ? "Link copied" : "Copy payment link"}
      </button>
      <span className="adm-when">Opens in {languageNames[entry.language] ?? "English"}</span>
    </div>
  );
}

const statusClass = (entry: Entry) =>
  entry.status === "paid"
    ? entry.due > 0
      ? "adm-status adm-status--due"
      : "adm-status adm-status--paid"
    : `adm-status adm-status--${entry.status}`;
