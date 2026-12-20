"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { withBase } from "@/lib/basePath";
import { BOOKINGS_KEY_STORE as KEY_STORE } from "@/lib/bookingsKey";
import { productPhotos } from "@/lib/products";
import Photo from "../Photo";
import { EventsPanel, People } from "./BookingsEvents";
import CalSessions from "./CalSessions";
import { active, euro, plural, sortEntries, statusText, time, today, weekday, type Entry, type Overview } from "./bookingsData";

/*
 * Elena's bookings page. It opens from her private link, elarepka.com/bookings/#key=…: the key is kept on her
 * device (so the plain address works afterwards) and sent to /api/bookings (cloudflare/bookings-overview.js),
 * which answers only that key. The part after # never reaches a server log.
 * One tab per kind of product, each with its photo: sessions (from Cal.com), retreats, workshops, masterclass.
 * "Download spreadsheet" saves everything as a CSV file.
 */

type Load =
  { name: "loading" } | { name: "noKey" } | { name: "badKey" } | { name: "error" } | { name: "ready"; data: Overview };

const storage = {
  get: () => {
    try {
      return localStorage.getItem(KEY_STORE) ?? "";
    } catch {
      return "";
    }
  },
  set: (key: string) => {
    try {
      localStorage.setItem(KEY_STORE, key);
    } catch {}
  },
  clear: () => {
    try {
      localStorage.removeItem(KEY_STORE);
    } catch {}
  },
};

/** The key from the link (#key=…), remembered on this device; the address bar is cleaned so it isn't shared by accident. */
function takeKey() {
  const fromLink = new URLSearchParams(window.location.hash.slice(1)).get("key");
  if (fromLink) {
    storage.set(fromLink);
    history.replaceState(null, "", window.location.pathname + window.location.search);
    return fromLink;
  }
  return storage.get();
}

export default function BookingsBoard() {
  const [load, setLoad] = useState<Load>({ name: "loading" });
  const key = useRef("");

  const refresh = useCallback(async () => {
    if (!key.current) return setLoad({ name: "noKey" });
    setLoad((current) => (current.name === "ready" ? current : { name: "loading" }));
    try {
      const response = await fetch(withBase("/api/bookings"), {
        headers: { Accept: "application/json", Authorization: `Bearer ${key.current}` },
        cache: "no-store",
      });
      if (response.status === 403 || response.status === 401) {
        storage.clear();
        return setLoad({ name: "badKey" });
      }
      if (!response.ok) return setLoad({ name: "error" });
      setLoad({ name: "ready", data: (await response.json()) as Overview });
    } catch {
      setLoad({ name: "error" });
    }
  }, []);

  useEffect(() => {
    key.current = takeKey();
    refresh();
  }, [refresh]);

  function forget() {
    storage.clear();
    key.current = "";
    setLoad({ name: "noKey" });
  }

  // Until the key is checked the page stays empty, so without the link it says nothing about what it is
  if (load.name === "noKey" || load.name === "loading") {
    return (
      <main className="adm-main adm-main--closed">
        {load.name === "noKey" && <p className="adm-note">This page opens only from a private link.</p>}
      </main>
    );
  }

  return (
    <main className="adm-main">
      <header className="adm-top">
        <a href={withBase("/")} className="adm-mark">
          Aurea
        </a>
        {load.name === "ready" && (
          <div className="adm-actions">
            <span className="adm-updated">Updated {time(load.data.updatedAt)}</span>
            <button type="button" className="adm-btn adm-btn--quiet" onClick={refresh}>
              Refresh
            </button>
            <button type="button" className="adm-btn" onClick={() => downloadCsv(load.data)}>
              Download spreadsheet
            </button>
          </div>
        )}
      </header>

      {load.name === "badKey" && (
        <p className="adm-note adm-note--top">
          This private link doesn&rsquo;t work anymore. Ask Andy for the new one.
        </p>
      )}
      {load.name === "error" && (
        <p className="adm-note adm-note--top">
          The bookings couldn&rsquo;t be loaded. Check your internet connection, then{" "}
          <button type="button" className="adm-link" onClick={refresh}>
            try again
          </button>
          .
        </p>
      )}
      {load.name === "ready" && <Board data={load.data} onForget={forget} />}
    </main>
  );
}

type Tab = "sessions" | "retreats" | "workshops" | "masterclass";
const tabIds: Tab[] = ["sessions", "retreats", "workshops", "masterclass"];

function Board({ data, onForget }: { data: Overview; onForget: () => void }) {
  const [tab, setTab] = useState<Tab>("sessions");
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  // The open tab is kept in the address (#retreats), so a refresh or a bookmark comes back to it
  useEffect(() => {
    const fromHash = window.location.hash.slice(1) as Tab;
    if (tabIds.includes(fromHash)) setTab(fromHash);
  }, []);
  function choose(next: Tab, focus = false) {
    setTab(next);
    history.replaceState(null, "", `#${next}`);
    if (focus) tabRefs.current[tabIds.indexOf(next)]?.focus();
  }
  function onKey(e: React.KeyboardEvent) {
    const i = tabIds.indexOf(tab);
    const next =
      e.key === "ArrowRight"
        ? (i + 1) % tabIds.length
        : e.key === "ArrowLeft"
          ? (i + tabIds.length - 1) % tabIds.length
          : -1;
    if (next >= 0) {
      e.preventDefault();
      choose(tabIds[next], true);
    }
  }

  const now = today();
  const upcomingOf = (kind: "retreat" | "workshop") =>
    data.events.filter((e) => e.kind === kind && !e.hidden && e.end >= now);
  const people = (kind: "retreat" | "workshop") => upcomingOf(kind).reduce((n, e) => n + active(e.entries).length, 0);
  const sum = (kind: "retreat" | "workshop", key: "received" | "due") =>
    data.events.filter((e) => e.kind === kind).reduce((n, e) => n + e[key], 0);

  const all = [...data.events, data.masterclass, ...data.removed];
  const received = all.reduce((n, item) => n + item.received, 0);
  const due = all.reduce((n, item) => n + item.due, 0);
  const dueCount = all.flatMap((item) => item.entries).filter((e) => e.due > 0).length;
  const nextSession = data.sessions.upcoming[0];

  const tabs: Record<Tab, { label: string; photo: { src: string; focus?: string }; count: number; summary: string }> = {
    sessions: {
      label: "Sessions",
      photo: productPhotos.sessions.cover,
      count: data.sessions.upcoming.length + data.sessions.unconfirmed.length,
      summary: nextSession
        ? `Next: ${weekday(nextSession.start)} at ${time(nextSession.start)} with ${nextSession.attendees[0]?.name || "a guest"}`
        : "Booked through Cal.com",
    },
    retreats: {
      label: "Retreats",
      photo: productPhotos.retreats.cover,
      count: people("retreat"),
      summary: moneyLine(
        upcomingOf("retreat").length,
        "upcoming retreat",
        sum("retreat", "received"),
        sum("retreat", "due"),
      ),
    },
    workshops: {
      label: "Workshops",
      photo: productPhotos.workshops.cover,
      count: people("workshop"),
      summary: moneyLine(
        upcomingOf("workshop").length,
        "upcoming workshop",
        sum("workshop", "received"),
        sum("workshop", "due"),
      ),
    },
    masterclass: {
      label: "Masterclass",
      photo: productPhotos.masterclass.cover,
      count: active(data.masterclass.entries).length,
      summary: `${plural(active(data.masterclass.entries).length, "participant")} · ${euro(data.masterclass.received)} received`,
    },
  };
  const current = tabs[tab];
  const bannerFocus: Record<Tab, string | undefined> = {
    sessions: "40% 34%",
    retreats: undefined,
    workshops: "45% 45%",
    masterclass: undefined,
  };

  return (
    <>
      <div className="adm-head">
        <h1 className="adm-title">Bookings</h1>
        <p className="adm-summary">
          <span>
            <strong>{euro(received)}</strong> received
          </span>
          {due > 0 && (
            <span className="adm-summary-due">
              <strong>{euro(due)}</strong> still to collect from {plural(dueCount, "deposit")}
            </span>
          )}
        </p>
      </div>

      <div className="adm-tabs" role="tablist" aria-label="Products" onKeyDown={onKey}>
        {tabIds.map((id, i) => (
          <button
            key={id}
            ref={(el) => {
              tabRefs.current[i] = el;
            }}
            type="button"
            role="tab"
            id={`tab-${id}`}
            aria-selected={tab === id}
            aria-controls={`panel-${id}`}
            tabIndex={tab === id ? 0 : -1}
            className="adm-tab"
            onClick={() => choose(id)}
          >
            <span className="adm-tab-photo">
              <Photo src={tabs[id].photo.src} focus={tabs[id].photo.focus} sizes="3rem" />
            </span>
            <span className="adm-tab-label">{tabs[id].label}</span>
            {tabs[id].count > 0 && <span className="adm-tab-count">{tabs[id].count}</span>}
          </button>
        ))}
      </div>

      <section className="adm-panel" role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
        <div className="adm-banner">
          <Photo
            src={current.photo.src}
            focus={bannerFocus[tab] ?? current.photo.focus}
            sizes="(max-width: 1200px) 100vw, 72rem"
          />
          <div className="adm-banner-text">
            <h2 className="adm-h2">{tab === "masterclass" ? data.masterclass.title : current.label}</h2>
            <p>{current.summary}</p>
          </div>
        </div>

        {tab === "sessions" && <CalSessions sessions={data.sessions} />}
        {tab === "retreats" && (
          <EventsPanel events={data.events} kind="retreat" removed={data.removed} links={data.links} />
        )}
        {tab === "workshops" && <EventsPanel events={data.events} kind="workshop" removed={[]} links={data.links} />}
        {tab === "masterclass" && (
          <article className="adm-card adm-card--plain">
            <People entries={sortEntries(data.masterclass.entries)} links={data.links} empty="No one has joined yet." />
          </article>
        )}
      </section>

      <p className="adm-foot">
        This device remembers the private link.{" "}
        <button type="button" className="adm-link" onClick={onForget}>
          Forget it on this device
        </button>
      </p>
    </>
  );
}

const moneyLine = (count: number, noun: string, received: number, due: number) =>
  [plural(count, noun), `${euro(received)} received`, due > 0 ? `${euro(due)} still to collect` : ""]
    .filter(Boolean)
    .join(" · ");

/** Everything as one spreadsheet: semicolons and a byte-order mark, so Excel set up for German opens it in columns. */
function downloadCsv(data: Overview) {
  const header = [
    "Product",
    "Dates",
    "Name",
    "Email",
    "Phone",
    "Status",
    "Payment",
    "Total",
    "Paid",
    "Still due",
    "Refunded",
    "Choices",
    "Notes",
    "Booked on",
    "Language",
  ];
  const rows: (string | number)[][] = [];
  const add = (product: string, dates: string, entries: Entry[]) => {
    for (const e of sortEntries(entries)) {
      rows.push([
        product,
        dates,
        e.name,
        e.email,
        e.phone,
        statusText(e),
        e.type === "book" ? (e.payment === "deposit" ? "Deposit" : "Full amount") : "",
        e.total,
        e.paid,
        e.due,
        e.refunded,
        e.choices.join(", "),
        e.notes,
        e.bookedAt.slice(0, 10),
        e.language.toUpperCase(),
      ]);
    }
  };
  for (const s of [...data.sessions.upcoming, ...data.sessions.unconfirmed]) {
    const guest = s.attendees[0];
    const status = data.sessions.unconfirmed.includes(s) ? "Unconfirmed" : "Booked";
    rows.push([
      "Individual session",
      `${weekday(s.start)} ${time(s.start)}`,
      guest?.name ?? "",
      guest?.email ?? "",
      "",
      status,
      "",
      "",
      "",
      "",
      "",
      s.title,
      s.note,
      "",
      "",
    ]);
  }
  for (const event of data.events) add(event.title, event.dates, event.entries);
  add(data.masterclass.title, "", data.masterclass.entries);
  for (const group of data.removed) add(group.title, "", group.entries);

  const cell = (value: string | number) => {
    // Text from the booking form that starts like a formula is kept as plain text, so Excel never runs it
    const text = typeof value === "string" && /^[=+\-@\t\r]/.test(value) ? `'${value}` : String(value ?? "");
    return /[";\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  const csv = "﻿" + [header, ...rows].map((row) => row.map(cell).join(";")).join("\r\n");
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  link.download = `aurea-bookings-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
