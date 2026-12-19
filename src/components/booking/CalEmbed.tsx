"use client";

import { useEffect, useRef } from "react";

/*
 * Elena's Cal.com booking calendar, shown inline on the page. calLink is her Cal.com page without the domain,
 * e.g. "elena-repka/intro" (set in the admin: src/content/shop.json). Empty → a placeholder for the preview.
 */
type CalFn = ((...args: unknown[]) => void) & { loaded?: boolean; ns?: Record<string, unknown>; q?: unknown[] };
declare global {
  interface Window {
    Cal?: CalFn;
  }
}

// Cal.com's official loader: queues calls until embed.js has loaded
function installCal() {
  if (window.Cal) return;
  const push = (api: { q: unknown[] }, args: unknown) => api.q.push(args);
  const cal = function (this: unknown, ...args: unknown[]) {
    const self = window.Cal!;
    if (!self.loaded) {
      self.ns = {};
      self.q = self.q || [];
      const script = document.createElement("script");
      script.src = "https://app.cal.com/embed/embed.js";
      document.head.appendChild(script);
      self.loaded = true;
    }
    push(self as { q: unknown[] }, args);
  } as CalFn;
  window.Cal = cal;
}

export default function CalEmbed({ calLink, placeholder }: { calLink: string; placeholder: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!calLink || !ref.current) return;
    installCal();
    window.Cal!("init", { origin: "https://cal.com" });
    window.Cal!("inline", { elementOrSelector: ref.current, calLink, layout: "month_view" });
    window.Cal!("ui", {
      cssVarsPerTheme: { light: { "cal-brand": "#a9483a" } },
      hideEventTypeDetails: false,
      layout: "month_view",
    });
  }, [calLink]);

  if (!calLink) {
    return (
      <div className="cal-placeholder">
        <div className="cal-placeholder-grid" aria-hidden="true">
          {Array.from({ length: 35 }, (_, i) => (
            <span key={i} className={[3, 8, 10, 15, 17, 22, 24, 29].includes(i) ? "is-open" : undefined} />
          ))}
        </div>
        <p>{placeholder}</p>
      </div>
    );
  }
  return <div ref={ref} className="cal-embed" />;
}
