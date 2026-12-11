"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, CheckCheck } from "lucide-react";
import { toast } from "sonner";
import { markAllClassMessagesRead, markClassMessageRead } from "@/app/portal/class-actions";
import { cn } from "@/lib/utils";

/** "Mark as read" on one of Rangika's group messages. Once read, it leaves Today and loses its "New" badge. */
export function MarkMessageRead({ messageId, className }: { messageId: string; className?: string }) {
  const [pending, start] = useTransition();
  const [done, setDone] = useState(false);
  const router = useRouter();
  return (
    <button
      type="button"
      disabled={pending || done}
      onClick={(e) => {
        // Inside a message that opens and closes (<details>): don't toggle it.
        e.preventDefault();
        e.stopPropagation();
        start(async () => {
          try {
            const r = await markClassMessageRead(messageId);
            if (!r.ok) {
              toast.error(r.error);
              return;
            }
            setDone(true);
            router.refresh();
          } catch {
            toast.error("Couldn't mark it as read. Please try again.");
          }
        });
      }}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-medium text-sage-800 ring-1 ring-sage-300 transition hover:bg-sage-50 disabled:opacity-60",
        className,
      )}
    >
      <Check className="h-3.5 w-3.5" /> {done ? "Read" : pending ? "Saving…" : "Mark as read"}
    </button>
  );
}

/** "Mark all as read" at the top of the Messages page. */
export function MarkAllMessagesRead() {
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() =>
        start(async () => {
          try {
            const r = await markAllClassMessagesRead();
            if (!r.ok) toast.error(r.error);
            else router.refresh();
          } catch {
            toast.error("Couldn't mark them as read. Please try again.");
          }
        })
      }
      className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-2 text-sm font-medium text-sage-800 ring-1 ring-sage-300 transition hover:bg-sage-50 disabled:opacity-60"
    >
      <CheckCheck className="h-4 w-4" /> {pending ? "Saving…" : "Mark all as read"}
    </button>
  );
}
