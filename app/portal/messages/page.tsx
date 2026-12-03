import Link from "next/link";
import { GraduationCap, Mail } from "lucide-react";
import { requireClientPage } from "@/lib/authz";
import { db } from "@/lib/db";
import { MarkAllMessagesRead, MarkMessageRead } from "@/components/portal/mark-message-read";
import { cn } from "@/lib/utils";

export const metadata = { title: "Messages · Mind & Soul Works" };

/**
 * Messages: everything Rangika has sent to the student's group classes (a moved or cancelled class day, what to
 * prepare…), newest first. Unread ones are highlighted with "Mark as read"; read ones stay here for reference.
 */
export default async function MessagesPage() {
  const user = await requireClientPage();
  const messages = await db.classMessage.findMany({
    where: { intake: { enrollments: { some: { userId: user.id } } } },
    orderBy: { createdAt: "desc" },
    take: 100,
    select: {
      id: true,
      subject: true,
      body: true,
      createdAt: true,
      reads: { where: { userId: user.id }, select: { readAt: true } },
      intake: { select: { note: true, course: { select: { id: true, title: true } } } },
    },
  });
  const unread = messages.filter((m) => m.reads.length === 0).length;
  const when = (d: Date) =>
    d.toLocaleString("en-AU", { timeZone: user.timezone, weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-serif text-3xl text-stone-800">Messages</h1>
          <p className="text-stone-500">
            From Rangika to your group class.{" "}
            {unread > 0 ? `${unread} unread.` : messages.length ? "You're all caught up." : ""}
          </p>
        </div>
        {unread > 1 && <MarkAllMessagesRead />}
      </div>

      {messages.length === 0 ? (
        <div className="space-y-2 rounded-2xl bg-white p-8 text-center ring-1 ring-stone-200">
          <Mail className="mx-auto h-8 w-8 text-sage-500" />
          <p className="font-medium text-stone-800">No messages yet</p>
          <p className="text-sm text-stone-500">If a class day changes or there&apos;s something to prepare, Rangika will message your group here and by email.</p>
        </div>
      ) : (
        <ul className="space-y-3">
          {messages.map((m) => {
            const read = m.reads.length > 0;
            return (
              <li
                key={m.id}
                className={cn("space-y-2 rounded-2xl p-5 ring-1", read ? "bg-white ring-stone-200" : "bg-amber-50/60 ring-amber-200")}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-2">
                      <span className={cn("font-medium", read ? "text-stone-700" : "text-stone-900")}>{m.subject}</span>
                      {!read && <span className="rounded-full bg-amber-500 px-2 py-0.5 text-[11px] font-semibold text-white">New</span>}
                    </p>
                    <p className="text-xs text-stone-500">{when(m.createdAt)}</p>
                  </div>
                  <Link
                    href={`/portal/classes/${m.intake.course.id}`}
                    className="inline-flex items-center gap-1.5 rounded-full bg-sage-50 px-2.5 py-1 text-xs text-sage-800 ring-1 ring-sage-200 hover:bg-sage-100"
                  >
                    <GraduationCap className="h-3.5 w-3.5" />
                    {m.intake.course.title}
                    {m.intake.note ? ` · ${m.intake.note}` : ""}
                  </Link>
                </div>
                <p className={cn("whitespace-pre-line text-sm", read ? "text-stone-600" : "text-stone-800")}>{m.body}</p>
                <div className="flex items-center justify-between gap-2 pt-1">
                  <span className="text-xs text-stone-400">Rangika</span>
                  {read ? (
                    <span className="text-xs text-stone-400">Read</span>
                  ) : (
                    <MarkMessageRead messageId={m.id} />
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
