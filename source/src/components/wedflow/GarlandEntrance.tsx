import { useEffect, useState } from "react";
import garland from "@/assets/orange-wedding-garland.png";
import { Button } from "@/components/ui/button";

const VISIT_KEY = "bandhan-garland-entrance-orange";

export function GarlandEntrance() {
  const [visible, setVisible] = useState(true);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let visited = false;
    try {
      visited = sessionStorage.getItem(VISIT_KEY) === "seen";
      sessionStorage.setItem(VISIT_KEY, "seen");
    } catch {
      // The entrance still works when browser storage is unavailable.
    }
    if (visited || motion.matches) {
      setVisible(false);
      return;
    }

    const image = new Image();
    let cancelled = false;
    let finishTimer: ReturnType<typeof setTimeout> | undefined;
    const start = () => {
      if (cancelled) return;
      setReady(true);
      finishTimer = setTimeout(() => setVisible(false), 4800);
    };
    image.onload = start;
    image.onerror = () => setVisible(false);
    image.src = garland;
    const safetyTimer = setTimeout(() => setVisible(false), 9000);
    const handleMotion = () => {
      if (motion.matches) setVisible(false);
    };
    motion.addEventListener("change", handleMotion);
    return () => {
      cancelled = true;
      image.onload = null;
      image.onerror = null;
      clearTimeout(finishTimer);
      clearTimeout(safetyTimer);
      motion.removeEventListener("change", handleMotion);
    };
  }, []);

  if (!visible) return null;

  return (
    <div className={`garland-entrance${ready ? " garland-entrance-ready" : ""}`} data-testid="garland-entrance">
      <div className="garland-entrance-stage" aria-hidden="true">
        <div className="garland-entrance-strand garland-entrance-left">
          <img src={garland} alt="" width={768} height={1344} fetchPriority="high" />
        </div>
        <div className="garland-entrance-strand garland-entrance-right">
          <img src={garland} alt="" width={768} height={1344} fetchPriority="high" />
        </div>
      </div>
      <Button variant="ghost" className="absolute right-5 top-5 text-primary" onClick={() => setVisible(false)}>
        Skip
      </Button>
    </div>
  );
}