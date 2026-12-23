import { MousePointer2, Pointer } from "lucide-react";
import { messages, type Locale } from "@/lib/content";

// The cue on the radiator (the user, 22 December 2026, late evening: « just like an indication of click on it … permanent … like the
// fabricant tunisien thing … in a way that encourages user to actually click on that to change the color »; then: « bottom right, at the
// edge of every product »). The ring of « Fabricant tunisien », smaller, at the lower right edge of the radiator that changes colour,
// with one word in the same small capitals where there is room beside it: a mouse's arrow and « Cliquez » on a computer; on a phone the
// ring alone, with a finger. It is always there; like that cue's arrow, the ring keeps calling until the visitor has done it, and fills
// under a mouse (globals.css). It is part of the radiator's own button, so a click on it counts too.
export function TouchCue({ locale, calls }: { locale: Locale; calls: boolean }) {
  const { mouse, finger } = messages[locale].touchCue;
  return <span className={`touch-cue${calls ? " is-calling" : ""}`} aria-hidden="true">
    <span className="cue-ring"><MousePointer2 className="by-mouse" /><Pointer className="by-finger" /></span>
    <span className="touch-cue-word"><span className="by-mouse">{mouse}</span><span className="by-finger">{finger}</span></span>
  </span>;
}
