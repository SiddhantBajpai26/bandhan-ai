import { useQuery } from "@tanstack/react-query";
import { format, parseISO } from "date-fns";
import { getAiUsage } from "@/lib/ai.functions";

/** Gemini free-tier usage today. Google offers no balance API, so this is Bandhan AI's own count of calls. */
export function AiUsage() {
  const { data } = useQuery({ queryKey: ["ai-usage"], queryFn: () => getAiUsage(), staleTime: 10_000 });
  if (!data) return null;
  const resets = format(parseISO(data.resetsAt), "h:mm a");
  return (
    <p className="mt-4 border-t pt-3 text-xs text-muted-foreground">
      {!data.enabled ? "AI is switched off right now."
        : data.remaining !== null ? <>Gemini free tier: <b className="text-foreground">{data.remaining}</b> of {data.dailyLimit} AI calls left today · resets {resets}</>
        : <>Gemini free tier: <b className="text-foreground">{data.usedToday}</b> AI call{data.usedToday === 1 ? "" : "s"} used today · resets {resets}</>}
    </p>
  );
}
