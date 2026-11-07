import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import { Button } from "@/components/ui/button";

export function WeddingAuthVideo() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      const video = videoRef.current;
      if (!video) return;
      if (preference.matches) video.pause();
      else void video.play().catch(() => setPlaying(false));
    };
    sync();
    preference.addEventListener("change", sync);
    return () => preference.removeEventListener("change", sync);
  }, []);
  return (
    <div className="sticky top-0 hidden h-screen overflow-hidden lg:block">
      <video ref={videoRef} src="/videos/indian_wedding_dance.mp4" muted loop playsInline preload="auto" aria-label="Indian couple dancing at their wedding" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} className="absolute inset-0 h-full w-full object-cover object-center" />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-wine-deep/90 via-wine-deep/30 to-transparent" />
      <div className="absolute bottom-10 left-10 right-10 text-primary-foreground">
        <p className="font-serif text-4xl font-semibold leading-tight">“We finally knew what our printing delay would break — before it broke it.”</p>
        <p className="mt-3 text-sm text-primary-foreground/80">Built on real feedback and interviews with couples, families and vendors.</p>
      </div>
      <Button variant="outline" size="icon" className="absolute right-5 top-5 rounded-full bg-background/90" aria-label={playing ? "Pause wedding video" : "Play wedding video"} onClick={() => {
        const video = videoRef.current;
        if (!video) return;
        if (video.paused) void video.play().catch(() => setPlaying(false));
        else video.pause();
      }}>{playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}</Button>
    </div>
  );
}