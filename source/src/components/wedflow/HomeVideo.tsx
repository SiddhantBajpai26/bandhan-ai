import { useEffect, useRef, useState, type ReactNode } from "react";
import { Pause, Play } from "lucide-react";
// Served from public/videos (originals from media/videos).
const haldiClip = "/videos/haldi_celebration.mp4";
import haldiImg from "@/assets/haldi.jpg";

const CLIPS = [
  { src: "/videos/indian_couple_celebration.mp4", label: "Indian couple celebrating" },
  { src: "/videos/indian_western_wedding.mp4", label: "Indian couple in western wedding attire" },
  { src: haldiClip, label: "Haldi celebration" },
];

/** Full-bleed video carousel hero: clips cross-fade in turn, content sits on top. */
export function HomeVideo({ children }: { children: ReactNode }) {
  const refs = useRef<(HTMLVideoElement | null)[]>([]);
  const [active, setActive] = useState(0);
  const [playing, setPlaying] = useState(true);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) setPlaying(false);
  }, []);

  useEffect(() => {
    refs.current.forEach((v, i) => {
      if (!v) return;
      if (i === active && playing) { v.currentTime = i === active ? v.currentTime : 0; void v.play().catch(() => {}); }
      else v.pause();
    });
  }, [active, playing]);

  const next = () => setActive((a) => (a + 1) % CLIPS.length);
  const go = (i: number) => {
    const v = refs.current[i];
    if (v) v.currentTime = 0;
    setActive(i);
  };

  return (
    <section className="relative flex min-h-[calc(100svh-4rem)] items-center justify-center overflow-hidden">
      {CLIPS.map((c, i) => (
        <video
          key={c.src}
          ref={(el) => { refs.current[i] = el; }}
          src={c.src}
          poster={c.src === haldiClip ? haldiImg : undefined}
          muted
          playsInline
          preload={i === 0 ? "auto" : "metadata"}
          onEnded={() => { if (i === active) { const nx = (i + 1) % CLIPS.length; const v = refs.current[nx]; if (v) v.currentTime = 0; next(); } }}
          aria-label={c.label}
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ${i === active ? "opacity-100" : "opacity-0"}`}
        />
      ))}
      <div className="absolute inset-0 bg-foreground/45" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-b from-transparent via-background/45 to-background" />
      <div className="relative z-10 mx-auto max-w-4xl px-5 pb-20 pt-40 text-center md:pt-56">{children}</div>
      <div className="absolute bottom-10 left-1/2 z-10 flex -translate-x-1/2 gap-2">
        {CLIPS.map((c, i) => (
          <button key={c.src} type="button" onClick={() => go(i)} aria-label={`Show ${c.label}`}
            className={`h-1.5 rounded-full transition-all ${i === active ? "w-8 bg-primary" : "w-4 bg-primary/30 hover:bg-primary/50"}`} />
        ))}
      </div>
      <button
        type="button"
        onClick={() => setPlaying((p) => !p)}
        aria-label={playing ? "Pause video" : "Play video"}
        className="absolute right-5 top-5 z-10 grid h-11 w-11 place-items-center rounded-full bg-background/20 text-background backdrop-blur transition hover:bg-background/35"
      >
        {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
      </button>
    </section>
  );
}
