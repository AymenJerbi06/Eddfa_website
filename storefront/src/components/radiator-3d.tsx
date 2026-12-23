"use client";

import { useEffect, useRef, useState } from "react";
import { Rotate3d } from "lucide-react";
import { messages, type Locale } from "@/lib/content";
import { formatDecimal } from "@/lib/sizing";
import type { RadiatorPose } from "@/lib/radiator-model";
import type { RadiatorFrame, RadiatorView } from "@/lib/radiator-3d";
import { keep, reducedMotion, remember } from "./motion";

const turnedKey = "eddfa-3d-turned";

// EDDFA's radiator in 3D, to turn with a finger or the mouse (the user, 22 December 2026: « solid drawing in 3D », more
// interactive). It takes the shape it is given (`pose`): the size, the tubes, the valves or the thermostat and the colour,
// and moves from one to the next. The 3D part is loaded only when the visitor comes near it and draws only while
// something moves. `room`: it brings its own wall and daylight, like a photo ("phones": only there, where it opens the guide's
// card); otherwise it hangs on the page's wall. Turning it never needs a drag: the button (or a tap, or the arrow keys) turns it too. Without WebGL
// the `fallback` stays and `onFail` says so; with reduced motion it changes at once, without movement.
export function Radiator3D({ locale, pose, label, dims = true, heat = 0, room = false, margin, className = "", fallback, onFail }: { locale: Locale; pose: RadiatorPose; label: string; dims?: boolean; heat?: number; room?: boolean | "phones"; margin?: number; className?: string; fallback?: React.ReactNode; onFail?: () => void }) {
  const t = messages[locale];
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const lines = useRef<SVGPathElement>(null);
  const across = useRef<SVGTextElement>(null);
  const upward = useRef<SVGTextElement>(null);
  const view = useRef<RadiatorView | null>(null);
  const shown = useRef(pose);
  const from = useRef(pose);
  const failed = useRef(onFail);
  const [ready, setReady] = useState(false);
  const [turned, setTurned] = useState(false);
  failed.current = onFail;
  useEffect(() => { setTurned(remember(turnedKey, false)); }, []);

  useEffect(() => {
    const node = box.current, surface = canvas.current;
    if (!node || !surface) return;
    let gone = false, asked = false;
    // The two dimension lines follow the radiator as it turns; their figures run from the old size to the new one.
    const between = (value: number, a: number, b: number) => (Math.abs(value - b) < 0.4 ? b : Math.min(Math.max(value, Math.min(a, b)), Math.max(a, b)));
    const draw = ({ project, height, width }: RadiatorFrame) => {
      if (!lines.current || !across.current || !upward.current) return;
      const at = ([x, y]: [number, number]) => `${x.toFixed(1)} ${y.toFixed(1)}`;
      const left = -width / 2, right = width / 2, over = height + 5.5, aside = left - 5.5;
      lines.current.setAttribute("d", `M ${at(project(left, over))} L ${at(project(right, over))} M ${at(project(left, over - 1.7))} L ${at(project(left, over + 1.7))} M ${at(project(right, over - 1.7))} L ${at(project(right, over + 1.7))} M ${at(project(aside, 0))} L ${at(project(aside, height))} M ${at(project(aside - 1.7, 0))} L ${at(project(aside + 1.7, 0))} M ${at(project(aside - 1.7, height))} L ${at(project(aside + 1.7, height))}`);
      const write = (text: SVGTextElement, a: [number, number], b: [number, number], value: number) => {
        const angle = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
        text.setAttribute("transform", `translate(${((a[0] + b[0]) / 2).toFixed(1)} ${((a[1] + b[1]) / 2).toFixed(1)}) rotate(${angle.toFixed(2)})`);
        const next = `${formatDecimal(value, locale, 1)} cm`;
        if (text.textContent !== next) text.textContent = next;
      };
      write(across.current, project(left, over), project(right, over), between(width, from.current.width, shown.current.width));
      write(upward.current, project(aside, 0), project(aside, height), between(height, from.current.height, shown.current.height));
    };
    // `--pad`: the foot of the picture kept free for the button, where the stage asks for it (signature.css).
    const fit = () => view.current?.resize(node.clientWidth, node.clientHeight, Math.min(window.devicePixelRatio || 1, 2), parseFloat(getComputedStyle(node).getPropertyValue("--pad")) || 0);
    const start = async () => {
      asked = true;
      const { createRadiator } = await import("@/lib/radiator-3d");
      if (gone) return;
      const made = createRadiator(surface, shown.current, { still: reducedMotion(), bare: true, room: room === "phones" ? window.matchMedia("(max-width: 640px)").matches : room, margin, onFrame: draw });
      if (!made) { failed.current?.(); return; }
      view.current = made;
      fit();
      setReady(true);
      seen.observe(node);
    };
    const near = new IntersectionObserver(entries => { if (!asked && entries.some(entry => entry.isIntersecting)) { near.disconnect(); void start(); } }, { rootMargin: "320px" });
    // It rests while it is off the screen; the first time it is really in view, its tubes slide into place.
    const seen = new IntersectionObserver(entries => {
      const entry = entries[entries.length - 1];
      view.current?.sleep(!entry.isIntersecting);
      if (entry.intersectionRatio >= 0.45) view.current?.assemble();
    }, { threshold: [0, 0.45] });
    const size = new ResizeObserver(fit);
    near.observe(node);
    size.observe(node);
    return () => { gone = true; near.disconnect(); seen.disconnect(); size.disconnect(); view.current?.dispose(); view.current = null; };
    // Made once: the shape and its colour arrive through the effect below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const key = JSON.stringify(pose);
  useEffect(() => {
    if (JSON.stringify(shown.current) === key) return;
    from.current = shown.current;
    shown.current = pose;
    view.current?.pose(pose, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  useEffect(() => { if (heat) view.current?.heat(); }, [heat]);

  const discovered = () => { if (!turned) { setTurned(true); keep(turnedKey, true); } };
  const press = useRef<{ x: number; y: number; at: number; far: boolean } | null>(null);
  const end = (event: React.PointerEvent) => {
    const start = press.current;
    press.current = null;
    if (!start) return;
    box.current?.removeAttribute("data-held");
    view.current?.release();
    if (event.type === "pointerup" && !start.far && performance.now() - start.at < 350) { view.current?.flip(); discovered(); }
  };
  return <div ref={box} className={`radiator-3d ${className}`.trim()} data-ready={ready || undefined}>
    {!ready && fallback}
    <canvas ref={canvas} role="img" aria-label={label}
      onPointerDown={event => {
        if (event.button !== 0 || !view.current) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        press.current = { x: event.clientX, y: event.clientY, at: performance.now(), far: false };
        box.current?.setAttribute("data-held", "");
        view.current.grab();
      }}
      onPointerMove={event => {
        const start = press.current;
        if (!start || !box.current) return;
        const dx = event.clientX - start.x, dy = event.clientY - start.y;
        if (!start.far && Math.hypot(dx, dy) < 5) return;
        if (!start.far) { start.far = true; discovered(); }
        start.x = event.clientX; start.y = event.clientY;
        // A drag across the whole width turns it a little less than halfway round.
        view.current?.drag((dx / Math.max(150, box.current.clientWidth)) * 2.7, event.pointerType === "mouse" ? (dy / Math.max(300, box.current.clientHeight)) * 1.5 : 0);
      }}
      onPointerUp={end} onPointerCancel={end} />
    <svg className="radiator-dims" data-on={(ready && dims) || undefined} aria-hidden="true" focusable="false"><path ref={lines} /><text ref={across} textAnchor="middle" dy="-7" /><text ref={upward} textAnchor="middle" dy="-7" /></svg>
    {ready && <button type="button" className={`radiator-turn${turned ? " is-known" : ""}`} aria-label={t.turnIt} onClick={() => { view.current?.flip(); discovered(); }}
      onKeyDown={event => { if (event.key === "ArrowLeft" || event.key === "ArrowRight") { event.preventDefault(); view.current?.turn(event.key === "ArrowLeft" ? 0.4 : -0.4); discovered(); } }}><Rotate3d size={19} aria-hidden="true" /><span>{t.turnIt}</span></button>}
  </div>;
}
