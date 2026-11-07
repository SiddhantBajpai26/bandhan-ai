import { Link } from "@tanstack/react-router";
import { Logo } from "./status";

export function MinimalHeader({ right }: { right?: React.ReactNode }) {
  return (
    <header className="border-b bg-card/70 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-5">
        <Link to="/"><Logo /></Link>
        {right}
      </div>
    </header>
  );
}
