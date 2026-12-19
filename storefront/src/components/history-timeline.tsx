"use client";

import { useRef, useState } from "react";
import { Asterisk } from "lucide-react";
import { isRtl, messages, type Locale } from "@/lib/content";

// « Parcours » as a timeline (EDDFA's five dated steps, 18 December 2026): one step at a time, the gold line fills up to
// the chosen one. Each step shows its date; the panel, the event. On phones the same steps stack and the chosen one
// opens under its own date (CSS order from --i and --active).
export function HistoryTimeline({ locale }: { locale: Locale }) {
  const t = messages[locale];
  const [active, setActive] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const count = t.history.length;
  const select = (index: number) => { const next = (index + count) % count; setActive(next); tabs.current[next]?.focus(); };
  const forward = isRtl(locale) ? "ArrowLeft" : "ArrowRight";
  const back = isRtl(locale) ? "ArrowRight" : "ArrowLeft";
  return <section id="historique" className="section plate history-section"><div className="container">
    <div className="section-intro"><h2 className="title">{t.historyTitle}</h2></div>
    <div className="timeline" style={{ "--progress": count > 1 ? active / (count - 1) : 1, "--active": active } as React.CSSProperties}>
      <div className="timeline-steps" role="tablist" aria-label={t.historyTitle}>
        {t.history.map((chapter, index) => <button key={chapter.title} ref={element => { tabs.current[index] = element; }} type="button" role="tab" id={`history-tab-${index}`} aria-selected={active === index} aria-controls="history-panel" tabIndex={active === index ? 0 : -1} style={{ "--i": index } as React.CSSProperties} className={index <= active ? "reached" : undefined}
          onClick={() => setActive(index)}
          onKeyDown={event => {
            if (event.key === forward) { event.preventDefault(); select(index + 1); }
            if (event.key === back) { event.preventDefault(); select(index - 1); }
            if (event.key === "Home") { event.preventDefault(); select(0); }
            if (event.key === "End") { event.preventDefault(); select(count - 1); }
          }}>
          <span className="timeline-dot"><Asterisk size={15} strokeWidth={3} /></span><span className="timeline-label">{chapter.date}</span>
        </button>)}
      </div>
      <div id="history-panel" role="tabpanel" aria-labelledby={`history-tab-${active}`} className="timeline-panel"><div key={active} className="timeline-copy"><h3>{t.history[active].title}</h3></div></div>
    </div>
  </div></section>;
}
