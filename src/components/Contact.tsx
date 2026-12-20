"use client";

import { useEffect, useRef, useState } from "react";
import Rich from "./Rich";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/getDictionary";
import { withBase } from "@/lib/basePath";
import type { ContactTopics } from "@/lib/contact";

/*
 * In production NEXT_PUBLIC_FORM_ENDPOINT is /api/contact (cloudflare/site-worker.js), which emails
 * the message to Elena. Without it (next dev) the visitor's email app opens, addressed to CONTACT_EMAIL.
 */
const FORM_ENDPOINT = process.env.NEXT_PUBLIC_FORM_ENDPOINT;
const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "hello@elarepka.com";
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type Status = "idle" | "sending" | "success" | "error";

type Props = { contact: Dictionary["contact"]; locale: Locale; topics: ContactTopics };

export default function Contact({ contact, locale, topics }: Props) {
  const [status, setStatus] = useState<Status>("idle");
  const pending = status === "sending";
  const interestRef = useRef<HTMLSelectElement>(null);
  const messageRef = useRef<HTMLTextAreaElement>(null);

  // Coming from a retreat or another offer (?about=…): what it is about is already filled in
  useEffect(() => {
    const about = new URLSearchParams(window.location.search).get("about");
    const topic = about && Object.hasOwn(topics, about) ? topics[about] : undefined;
    if (!topic) return;
    if (interestRef.current) interestRef.current.selectedIndex = topic.interest;
    if (messageRef.current && !messageRef.current.value && topic.message) messageRef.current.value = topic.message;
  }, [topics]);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    if (data.get("company")) return setStatus("success"); // honeypot: bots fill this hidden field

    const name = String(data.get("name") ?? "").trim();
    const email = String(data.get("email") ?? "").trim();
    const interest = String(data.get("interest") ?? "").trim();
    const message = String(data.get("message") ?? "").trim();
    if (!name || !emailPattern.test(email) || message.length < 2) return setStatus("error");
    data.set("locale", locale);

    if (!FORM_ENDPOINT) {
      const body = `${message}\n\n${interest}\n${name} <${email}>`;
      window.location.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(`Aurea: ${interest}`)}&body=${encodeURIComponent(body)}`;
      return setStatus("success");
    }

    setStatus("sending");
    try {
      const response = await fetch(FORM_ENDPOINT, {
        method: "POST",
        headers: { Accept: "application/json" },
        body: data,
      });
      setStatus(response.ok ? "success" : "error");
    } catch {
      setStatus("error");
    }
  }

  return (
    <section id="contact" className="h-contact" aria-labelledby="contact-title">
      <div className="container h-contact-grid">
        <div className="h-contact-text">
          <h2 id="contact-title" className="h-h2">
            <Rich text={contact.title} />
          </h2>
          <p className="h-lead">
            <Rich text={contact.intro} />
          </p>
        </div>

        <form className="h-form" onSubmit={onSubmit}>
          {status === "success" ? (
            <p className="form-success" role="status">
              {contact.success}
            </p>
          ) : (
            <>
              <div className="field-row">
                <div className="field">
                  <label htmlFor="name">{contact.name}</label>
                  <input id="name" name="name" autoComplete="name" required />
                </div>
                <div className="field">
                  <label htmlFor="email">{contact.email}</label>
                  <input id="email" name="email" type="email" autoComplete="email" required />
                </div>
              </div>
              <div className="field">
                <label htmlFor="interest">{contact.interest}</label>
                <select ref={interestRef} id="interest" name="interest" defaultValue={contact.interestOptions[0]}>
                  {contact.interestOptions.map((option) => (
                    <option key={option}>{option}</option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="message">{contact.message}</label>
                <textarea ref={messageRef} id="message" name="message" rows={5} required />
              </div>
              <div className="honeypot" aria-hidden="true">
                <label htmlFor="company">Company</label>
                <input id="company" name="company" tabIndex={-1} autoComplete="off" />
              </div>

              <div className="form-footer">
                <p className="form-note">
                  <a href={withBase(`/${locale}/privacy/`)}>{contact.privacy}</a>
                </p>
                <button type="submit" className="btn btn--olive" disabled={pending}>
                  {pending ? contact.sending : contact.submit}
                </button>
              </div>
              <p role="status" className="form-error">
                {status === "error" ? contact.error : ""}
              </p>
            </>
          )}
        </form>
      </div>
    </section>
  );
}
