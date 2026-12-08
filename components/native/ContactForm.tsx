"use client";

// The contact form.
//
// The message is posted to this site's own Worker, which stores it in the
// site's D1 database. Nothing is sent to a third party and no address is
// promised that the owner does not read.

import { useState } from "react";
import { formatMessage, type UiStrings } from "@/lib/ui-strings";

type Props = {
  t: UiStrings;
};

type Status = "idle" | "sending" | "sent" | "error";

export default function ContactForm({ t }: Props) {
  const [status, setStatus] = useState<Status>("idle");
  const [message, setMessage] = useState("");

  const send = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const name = String(data.get("name") ?? "").trim();
    const email = String(data.get("email") ?? "").trim();
    const body = String(data.get("message") ?? "").trim();

    if (!body) {
      setStatus("error");
      setMessage(t.contactEmptyError);
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setStatus("error");
      setMessage(t.contactEmailError);
      return;
    }

    setStatus("sending");
    setMessage(t.contactSending);
    try {
      const response = await fetch("/api/_site/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, message: body, path: "/contact/" }),
      });
      if (!response.ok) throw new Error("contact_failed");
      setStatus("sent");
      setMessage(t.contactSuccess);
      form.reset();
    } catch {
      setStatus("error");
      setMessage(t.contactFailure);
    }
  };

  return (
    <form
      className="contact-form"
      data-shipsite-contact
      data-capability="contact-message"
      data-tool-id="contact-message"
      data-operation="tool-spec"
      onSubmit={send}
      noValidate
    >
      <div className="contact-row">
        <label className="label" htmlFor="contact-name">
          {t.contactNameLabel}
        </label>
        <input
          id="contact-name"
          name="name"
          type="text"
          className="input"
          autoComplete="name"
        />
      </div>
      <div className="contact-row">
        <label className="label" htmlFor="contact-email">
          {t.contactEmailLabel}
        </label>
        <input
          id="contact-email"
          name="email"
          type="email"
          className="input"
          autoComplete="email"
        />
      </div>
      <div className="contact-row">
        <label className="label" htmlFor="contact-message">
          {t.contactMessageLabel}
        </label>
        <textarea
          id="contact-message"
          name="message"
          className="input"
          rows={7}
          placeholder={t.contactMessagePlaceholder}
        />
      </div>
      <div className="contact-actions">
        <button
          type="submit"
          className="btn btn-primary"
          data-jtbd-action="contact"
          aria-busy={status === "sending"}
        >
          {status === "sending" ? t.contactSending : t.contactSubmit}
        </button>
      </div>
      <p
        className={`contact-status contact-status-${status}`}
        data-shipsite-status
        data-form-status={status}
        role="status"
        aria-live="polite"
      >
        {status === "idle" ? "" : message}
      </p>
      <p className="sr-only">{formatMessage(t.contactSuccess, {})}</p>
    </form>
  );
}
