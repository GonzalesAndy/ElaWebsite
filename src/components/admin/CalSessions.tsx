"use client";

import { useState } from "react";
import { plural, time, weekday, type Session, type Sessions } from "./bookingsData";

/*
 * Individual sessions, laid out like Cal.com's own bookings screen (same groups, row layout and plain
 * grey-on-white look), with the data from Cal.com's API. Changes (reschedule, cancel, confirm) happen in Cal.com.
 */
const CAL = "https://app.cal.com";
type Group = "upcoming" | "unconfirmed" | "past" | "cancelled";
const groups: { id: Group; label: string; empty: [string, string] }[] = [
  {
    id: "upcoming",
    label: "Upcoming",
    empty: ["No upcoming sessions", "When someone books a session with you, it shows up here."],
  },
  {
    id: "unconfirmed",
    label: "Unconfirmed",
    empty: ["Nothing to confirm", "Sessions that wait for your confirmation show up here."],
  },
  { id: "past", label: "Past", empty: ["No past sessions", "Sessions that already took place show up here."] },
  {
    id: "cancelled",
    label: "Cancelled",
    empty: ["No cancelled sessions", "Sessions that were cancelled show up here."],
  },
];

export default function CalSessions({ sessions }: { sessions: Sessions }) {
  const [group, setGroup] = useState<Group>("upcoming");

  if (!sessions.connected) {
    return (
      <div className="cal">
        <Empty title="Cal.com isn't connected yet" text="Sessions show only in Cal.com for now." />
      </div>
    );
  }
  if (sessions.error) {
    return (
      <div className="cal">
        <Empty title="Cal.com didn't answer" text="Refresh in a moment, or look at the sessions in Cal.com." link />
      </div>
    );
  }

  const list = sessions[group];
  const todayKey = new Date().toDateString();
  const sections: [string, Session[]][] =
    group === "upcoming"
      ? (
          [
            ["Today", list.filter((s) => new Date(s.start).toDateString() === todayKey)],
            ["Next", list.filter((s) => new Date(s.start).toDateString() !== todayKey)],
          ] as [string, Session[]][]
        ).filter(([, items]) => items.length > 0)
      : [["", list]];

  return (
    <div className="cal">
      <div className="cal-bar">
        <div className="cal-tabs" role="tablist" aria-label="Sessions">
          {groups
            .filter((g) => g.id !== "unconfirmed" || sessions.unconfirmed.length > 0)
            .map((g) => (
              <button
                key={g.id}
                type="button"
                role="tab"
                aria-selected={group === g.id}
                className="cal-tab"
                onClick={() => setGroup(g.id)}
              >
                {g.label}
                {(g.id === "upcoming" || g.id === "unconfirmed") && sessions[g.id].length > 0 && (
                  <span className="cal-count">{sessions[g.id].length}</span>
                )}
              </button>
            ))}
        </div>
        <a className="cal-btn" href={`${CAL}/bookings/${group}`} target="_blank" rel="noreferrer">
          Open in Cal.com
        </a>
      </div>

      {list.length === 0 ? (
        <Empty
          title={groups.find((g) => g.id === group)!.empty[0]}
          text={groups.find((g) => g.id === group)!.empty[1]}
        />
      ) : (
        <div className="cal-list" role="tabpanel">
          {sections.map(([heading, items]) => (
            <section key={heading || group} aria-label={heading || undefined}>
              {heading && <h3 className="cal-heading">{heading}</h3>}
              <ul>
                {items.map((session) => (
                  <Row key={session.id} session={session} group={group} />
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
      {group === "past" && list.length > 0 && <p className="cal-foot">The last {plural(list.length, "session")}.</p>}
    </div>
  );
}

function Row({ session, group }: { session: Session; group: Group }) {
  const guests = session.attendees.map((a) => a.name || a.email);
  const who = guests.length ? `You and ${guests.join(", ")}` : "";
  return (
    <li className={`cal-row${group === "cancelled" ? " cal-row--cancelled" : ""}`}>
      <div className="cal-when">
        <span className="cal-date">{weekday(session.start)}</span>
        <span className="cal-time">
          {time(session.start)} - {time(session.end)}
        </span>
        {session.meetingUrl && group !== "cancelled" && group !== "past" && (
          <a className="cal-join" href={session.meetingUrl} target="_blank" rel="noreferrer">
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <path d="M3 6.5A1.5 1.5 0 0 1 4.5 5h7A1.5 1.5 0 0 1 13 6.5v7a1.5 1.5 0 0 1-1.5 1.5h-7A1.5 1.5 0 0 1 3 13.5v-7Zm10 2.2 3.2-2.1a.5.5 0 0 1 .8.4v6a.5.5 0 0 1-.8.4L13 11.3V8.7Z" />
            </svg>
            Join the call
          </a>
        )}
      </div>
      <div className="cal-what">
        <p className="cal-title">
          {session.title}
          {group === "unconfirmed" && <span className="cal-badge">Unconfirmed</span>}
          {group === "cancelled" && <span className="cal-badge cal-badge--muted">Cancelled</span>}
        </p>
        {session.note && <p className="cal-note">&ldquo;{session.note}&rdquo;</p>}
        {session.cancellationReason && <p className="cal-note">Reason: {session.cancellationReason}</p>}
        {who && <p className="cal-people">{who}</p>}
        {session.attendees.map((a) => (
          <a key={a.email} className="cal-mail" href={`mailto:${a.email}`}>
            {a.email}
          </a>
        ))}
        {session.location && <p className="cal-people">{session.location}</p>}
      </div>
      <div className="cal-actions">
        {session.uid && (
          <a className="cal-btn" href={`${CAL}/booking/${session.uid}`} target="_blank" rel="noreferrer">
            {group === "unconfirmed" ? "Confirm in Cal.com" : "Details"}
          </a>
        )}
      </div>
    </li>
  );
}

function Empty({ title, text, link = false }: { title: string; text: string; link?: boolean }) {
  return (
    <div className="cal-empty">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M7 3v2M17 3v2M4 9h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z" />
      </svg>
      <p className="cal-empty-title">{title}</p>
      <p className="cal-empty-text">{text}</p>
      {link && (
        <a className="cal-btn" href={`${CAL}/bookings/upcoming`} target="_blank" rel="noreferrer">
          Open Cal.com
        </a>
      )}
    </div>
  );
}
