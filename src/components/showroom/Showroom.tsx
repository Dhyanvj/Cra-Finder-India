"use client";

import dynamic from "next/dynamic";
import { Box, RotateCcw } from "lucide-react";
import { Component, useRef, useState, type ReactNode } from "react";
import styles from "./showroom.module.css";

const Scene = dynamic(
  () => import("./VehicleScene").then((mod) => mod.VehicleScene),
  {
    ssr: false,
    loading: () => (
      <p className={styles.sceneStatus} role="status">
        Loading 3D showroom…
      </p>
    ),
  },
);

class SceneBoundary extends Component<
  { children: ReactNode; fallback: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

export function Showroom() {
  const [mode, setMode] = useState<"still" | "scene" | "fallback">("still");
  const [reset, setReset] = useState(0);
  const toggle = useRef<HTMLButtonElement>(null);

  function open() {
    if (
      matchMedia("(prefers-reduced-motion: reduce)").matches ||
      (navigator as Navigator & { connection?: { saveData: boolean } })
        .connection?.saveData
    ) {
      setMode("fallback");
      return;
    }
    try {
      const probe = document
        .createElement("canvas")
        .getContext("webgl2", { powerPreference: "low-power" });
      if (!probe) {
        setMode("fallback");
        return;
      }
      probe.getExtension("WEBGL_lose_context")?.loseContext();
      setMode("scene");
    } catch {
      setMode("fallback");
    }
  }

  return (
    <section className={styles.showroom} aria-labelledby="showroom-heading">
      <div className={styles.copy}>
        <p className="kicker">Interactive showroom</p>
        <h2 id="showroom-heading">Take a closer look.</h2>
        <p>
          Explore an original concept vehicle. Drag or swipe sideways to orbit,
          or use the view controls.
        </p>
        <div className={styles.controls}>
          <button
            ref={toggle}
            type="button"
            className="button button-primary"
            onClick={mode === "scene" ? () => setMode("still") : open}
          >
            <Box size={17} aria-hidden="true" />
            {mode === "scene" ? "Close 3D showroom" : "Open 3D showroom"}
          </button>
          {mode === "scene" && (
            <button
              className="button button-outline"
              type="button"
              onClick={() => setReset((n) => n + 1)}
            >
              <RotateCcw size={16} aria-hidden="true" />
              Reset view
            </button>
          )}
        </div>
        {mode === "fallback" && (
          <p role="status">
            The static concept illustration is shown for your browser or motion
            preference.
          </p>
        )}
      </div>
      <div className={styles.stage}>
        {mode === "scene" ? (
          <SceneBoundary
            fallback={
              <p className={styles.sceneStatus} role="status">
                3D is unavailable. The static concept illustration is shown.
              </p>
            }
          >
            <Scene
              reset={reset}
              onContextLost={() => {
                setMode("fallback");
                toggle.current?.focus();
              }}
            />
          </SceneBoundary>
        ) : null}
        {mode !== "scene" && (
          <span className={styles.label}>Concept illustration</span>
        )}
      </div>
    </section>
  );
}
