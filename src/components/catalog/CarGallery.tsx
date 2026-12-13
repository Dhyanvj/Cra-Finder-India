/* eslint-disable @next/next/no-img-element -- Local licensed renditions and explicit sizes support static hosting. */
"use client";

import { ChevronLeft, ChevronRight, Expand, ImageOff, X } from "lucide-react";
import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import type { Photo } from "@/domain/catalogue";
import styles from "./catalog.module.css";

type ImageProps = {
  photo: Photo;
  priority?: boolean;
  kind?: "main" | "compact" | "thumbnail" | "fullscreen";
};
const imageSizes = {
  main: "(max-width: 720px) 100vw, (max-width: 1100px) 65vw, 820px",
  compact: "(max-width: 620px) 95vw, (max-width: 900px) 50vw, 420px",
  thumbnail: "68px",
  fullscreen: "(max-width: 640px) 95vw, 890px",
};

export function PhotoPlaceholder({ name }: { name?: string }) {
  return (
    <div className={styles.noPhoto}>
      <ImageOff size={24} aria-hidden="true" />
      <span>
        {name ? `Photo unavailable for ${name}` : "Photo unavailable"}
      </span>
    </div>
  );
}

export function PhotoImage({
  photo,
  priority = false,
  kind = "main",
}: ImageProps) {
  const [state, setState] = useState<"waiting" | "loaded" | "failed">(
    "waiting",
  );
  if (state === "failed")
    return kind === "thumbnail" ? null : <PhotoPlaceholder />;
  const renditions = [
    ...(photo.responsive ?? []),
    { path: photo.path, width: photo.width },
  ].sort((a, b) => a.width - b.width);
  const sources = renditions
    .map(({ path, width }) => `${path} ${width}w`)
    .join(", ");
  const preview = kind === "thumbnail" ? renditions[0].path : photo.path;
  return (
    <span
      className={styles.photoFrame}
      data-state={state}
      data-kind={kind}
      data-priority={priority}
    >
      <img
        src={preview}
        srcSet={sources}
        sizes={imageSizes[kind]}
        alt={kind === "thumbnail" ? "" : photo.alt}
        width={photo.width}
        height={photo.height}
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : "auto"}
        decoding="async"
        ref={(image) => {
          if (image?.complete)
            setState(image.naturalWidth ? "loaded" : "failed");
        }}
        onLoad={() => setState("loaded")}
        onError={() => setState("failed")}
      />
    </span>
  );
}

export function VehicleThumbnail({ photo }: { photo: Photo }) {
  return (
    <span className={styles.selectionThumbnail}>
      <PhotoImage key={photo.id} photo={photo} kind="thumbnail" />
    </span>
  );
}

export function CarGallery({
  photos,
  name,
  priority = false,
  compact = false,
}: {
  photos: Photo[];
  name: string;
  priority?: boolean;
  compact?: boolean;
}) {
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const pointer = useRef<{ x: number; y: number } | null>(null);
  const index = active % Math.max(1, photos.length);
  const photo = photos[index];

  function move(delta: number) {
    if (photos.length > 1)
      setActive((current) => (current + delta + photos.length) % photos.length);
  }
  function keyboard(event: KeyboardEvent) {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    move(event.key === "ArrowLeft" ? -1 : 1);
  }
  function start(event: PointerEvent<HTMLDivElement>) {
    if (!event.isPrimary || event.button !== 0) return;
    pointer.current = { x: event.clientX, y: event.clientY };
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function end(event: PointerEvent<HTMLDivElement>) {
    const previous = pointer.current;
    pointer.current = null;
    if (!previous) return;
    const distance = event.clientX - previous.x;
    if (
      Math.abs(distance) > 38 &&
      Math.abs(distance) > Math.abs(event.clientY - previous.y) * 1.3
    )
      move(distance > 0 ? -1 : 1);
  }
  function show() {
    const element = dialog.current;
    if (element && !element.open) {
      setOpen(true);
      element.showModal();
    }
  }
  function close() {
    setOpen(false);
    trigger.current?.focus();
  }
  if (!photo)
    return (
      <figure className={styles.gallery} data-compact={compact}>
        <PhotoPlaceholder name={compact ? undefined : name} />
      </figure>
    );

  const frame = (kind: ImageProps["kind"], eager = false) => (
    <div
      className={styles.galleryImage}
      onPointerDown={start}
      onPointerUp={end}
      onPointerCancel={() => {
        pointer.current = null;
      }}
    >
      <PhotoImage key={photo.id} photo={photo} priority={eager} kind={kind} />
    </div>
  );
  const controls = (inline: boolean) => (
    <div className={styles.galleryControls}>
      <button
        type="button"
        className={styles.iconButton}
        onClick={() => move(-1)}
        aria-label="Previous photo"
        disabled={photos.length < 2}
      >
        <ChevronLeft size={19} aria-hidden="true" />
      </button>
      <span aria-live="polite">
        {index + 1} / {photos.length}
        <span className={styles.photoAngle}> · {photo.angle}</span>
      </span>
      <button
        type="button"
        className={styles.iconButton}
        onClick={() => move(1)}
        aria-label="Next photo"
        disabled={photos.length < 2}
      >
        <ChevronRight size={19} aria-hidden="true" />
      </button>
      {inline && (
        <button
          ref={trigger}
          className={styles.iconButton}
          type="button"
          aria-label="Open fullscreen photo"
          onClick={show}
        >
          <Expand size={17} aria-hidden="true" />
        </button>
      )}
    </div>
  );
  const thumbs = () =>
    photos.length > 1 && (
      <div className={styles.thumbs} aria-label="Photo thumbnails">
        {photos.map((item, position) => (
          <button
            className={styles.thumb}
            type="button"
            key={item.id}
            aria-label={`Photo ${position + 1}, ${item.angle}`}
            aria-pressed={index === position}
            onClick={() => setActive(position)}
          >
            <PhotoImage photo={item} kind="thumbnail" />
          </button>
        ))}
      </div>
    );
  const credit = (
    <>
      {photo.illustrative ? "Illustrative model photo. " : ""}
      {photo.year ? `${photo.year} model shown. ` : ""}
      {photo.attribution}
      {photo.origin === "user-supplied" ? (
        ` · ${photo.permission}`
      ) : (
        <>
          {" · "}
          <a href={photo.source} target="_blank" rel="noreferrer">
            Source
          </a>
          {" · "}
          <a href={photo.licenseUrl} target="_blank" rel="noreferrer">
            {photo.permission}
          </a>
        </>
      )}
    </>
  );
  return (
    <figure
      className={styles.gallery}
      data-compact={compact}
      aria-label={`${name} photo gallery`}
      onKeyDown={keyboard}
    >
      {frame(compact ? "compact" : "main", priority && index === 0)}
      {controls(true)}
      {!compact && thumbs()}
      <figcaption className={styles.credit}>
        {compact ? (
          <details>
            <summary>
              {photo.illustrative
                ? "Illustrative photo and credit"
                : "Photo credit"}
            </summary>
            <p>{credit}</p>
          </details>
        ) : (
          credit
        )}
      </figcaption>
      <dialog
        className={styles.dialog}
        ref={dialog}
        aria-label={`Fullscreen photo of ${name}`}
        onClose={close}
      >
        <div className={styles.dialogTop}>
          <b>{name}</b>
          <button
            type="button"
            autoFocus
            className={styles.iconButton}
            onClick={() => dialog.current?.close()}
            aria-label="Close fullscreen photo"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>
        {open && (
          <>
            {frame("fullscreen", true)}
            {controls(false)}
            {thumbs()}
            <p className={styles.credit}>{credit}</p>
          </>
        )}
      </dialog>
    </figure>
  );
}
