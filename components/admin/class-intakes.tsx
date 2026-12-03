"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { AlertTriangle, Bell, CalendarDays, ChevronRight, Clock, Mail, Pencil, Plus, Send, UserMinus, UserPlus, Users, Video } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { formatClassTime } from "@/lib/class-dates";
import { addIntakeStudent, deleteIntake, removeIntakeStudent, saveIntake, sendIntakeMessage } from "@/app/admin/_actions/courses";
import { ClassDaysEditor, type ClassDay } from "./course-editor";
import { ConfirmButton } from "./confirm-button";
import { EditorTabs } from "./editor-tabs";
import { useAction } from "./use-action";

export type EditorIntake = {
  id: string;
  seats: number | null;
  note: string;
  zoomUrl: string;
  dates: ClassDay[];
  past: boolean;
  students: { id: string; name: string; email: string }[];
  messages: { id: string; subject: string; body: string; sentTo: number; createdAt: string }[];
};

/** A client who can be added to a group; `privateStudent` = they're having private classes of this training. */
export type GroupCandidate = { id: string; label: string; privateStudent: boolean };

type View = "days" | "students" | "messages";

const selectCls = "h-10 min-w-0 flex-1 rounded-md border border-input bg-white px-3 text-sm";
const perthAt = (date: string, time: string) => new Date(`${date}T${time}:00+08:00`);
/** "Sat, 6 Feb 2027" and "6:30 – 9:30 am" for one class day, Perth time. */
function dayParts(d: ClassDay) {
  const full = formatClassTime({ startsAt: perthAt(d.date, d.start), endsAt: perthAt(d.date, d.end) }, "Australia/Perth", { year: true });
  const cut = full.lastIndexOf(", ");
  return { date: full.slice(0, cut), time: full.slice(cut + 2) };
}
const shortDay = (d: ClassDay) => perthAt(d.date, d.start).toLocaleDateString("en-AU", { timeZone: "Australia/Perth", day: "numeric", month: "short" });
const groupName = (i: EditorIntake) => i.note || `${i.dates.length} class day${i.dates.length === 1 ? "" : "s"}`;
const groupRange = (i: EditorIntake) =>
  i.dates.length === 0 ? "No days" : i.dates.length === 1 ? shortDay(i.dates[0]) : `${shortDay(i.dates[0])} – ${shortDay(i.dates[i.dates.length - 1])}`;
const isFull = (i: EditorIntake) => i.seats !== null && i.students.length >= i.seats;

/**
 * A new group starts with the training's usual days filled in ("2 days, 3 hours each"): consecutive days from
 * the Saturday after next, 9 am Perth. Rangika changes the dates and times to suit.
 */
function starterDays(plan: { days: number; minutes: number }): ClassDay[] {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + ((6 - d.getUTCDay() + 7) % 7) + 7);
  const endMin = 9 * 60 + plan.minutes;
  const end = `${String(Math.min(23, Math.floor(endMin / 60))).padStart(2, "0")}:${String(endMin >= 24 * 60 ? 59 : endMin % 60).padStart(2, "0")}`;
  return Array.from({ length: Math.min(plan.days, 10) }, (_, k) => {
    const x = new Date(d);
    x.setUTCDate(d.getUTCDate() + k);
    return { date: x.toISOString().slice(0, 10), start: "09:00", end };
  });
}

const sentOn = (iso: string) =>
  new Date(iso).toLocaleString("en-AU", { timeZone: "Australia/Perth", day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });

/**
 * Group classes ("intakes"): the list of groups on the left, the chosen group on the right with its own tabs:
 * its days and class link, its students, and messages to the group. The days block the session calendar.
 */
export function GroupClasses({
  courseId,
  intakes,
  defaultSeats,
  candidates,
  dayPlan,
}: {
  courseId: string;
  intakes: EditorIntake[];
  defaultSeats: number | null;
  candidates: GroupCandidate[];
  /** The training's usual length ("2 days, 3 hours each"), to fill in a new group's days. */
  dayPlan: { days: number; minutes: number };
}) {
  const upcoming = intakes.filter((i) => !i.past);
  const past = intakes.filter((i) => i.past);
  const [picked, setPicked] = useState<string | null>(upcoming[0]?.id ?? past[0]?.id ?? null);
  const [view, setView] = useState<View>("days");
  const adding = picked === "new";
  const current = intakes.find((i) => i.id === picked) ?? (adding ? null : (upcoming[0] ?? past[0] ?? null));

  return (
    <div className="grid gap-5 lg:grid-cols-[17rem_1fr]">
      {/* The groups */}
      <aside className="space-y-3 lg:sticky lg:top-6 lg:self-start">
        <Button className="w-full bg-sage-600 hover:bg-sage-700" disabled={adding} onClick={() => setPicked("new")}>
          <Plus className="mr-2 h-4 w-4" /> Add a group
        </Button>
        {intakes.length > 0 && (
          <nav aria-label="Groups" className="space-y-3">
            <GroupList title="Upcoming" groups={upcoming} current={current?.id ?? null} onPick={setPicked} empty="No upcoming groups." />
            {past.length > 0 && <GroupList title="Finished" groups={past} current={current?.id ?? null} onPick={setPicked} />}
          </nav>
        )}
      </aside>

      {/* The chosen group */}
      <div className="min-w-0">
        {adding ? (
          <section className="rounded-2xl bg-white p-5 ring-1 ring-stone-200">
            <IntakeForm
              courseId={courseId}
              intake={{ id: "", seats: defaultSeats, note: "", zoomUrl: "", dates: starterDays(dayPlan), past: false, students: [], messages: [] }}
              onDone={(id) => {
                setPicked(id ?? null);
                setView("days");
              }}
            />
          </section>
        ) : current ? (
          <GroupDetail key={current.id} intake={current} courseId={courseId} candidates={candidates} view={view} onView={setView} onDeleted={() => setPicked(null)} />
        ) : (
          <section className="space-y-3 rounded-2xl border-2 border-dashed border-sage-200 bg-white p-8 text-center">
            <Users className="mx-auto h-8 w-8 text-sage-500" />
            <p className="font-medium text-stone-800">No groups yet</p>
            <p className="mx-auto max-w-md text-sm text-stone-500">
              Until you add one, the website says the next group dates are coming soon, and people can send you an enquiry.
            </p>
            <Button variant="outline" onClick={() => setPicked("new")}>
              <Plus className="mr-2 h-4 w-4" /> Add the first group
            </Button>
          </section>
        )}
      </div>
    </div>
  );
}

function GroupList({
  title,
  groups,
  current,
  onPick,
  empty,
}: {
  title: string;
  groups: EditorIntake[];
  current: string | null;
  onPick: (id: string) => void;
  empty?: string;
}) {
  return (
    <div className="space-y-1.5">
      <p className="px-1 text-xs font-medium uppercase tracking-wide text-stone-500">{title}</p>
      {groups.length === 0 && empty && <p className="px-1 text-sm text-stone-500">{empty}</p>}
      <ul className="space-y-1.5">
        {groups.map((i) => {
          const on = i.id === current;
          const noLink = !i.past && !i.zoomUrl;
          return (
            <li key={i.id}>
              <button
                type="button"
                aria-current={on ? "true" : undefined}
                onClick={() => onPick(i.id)}
                className={cn(
                  "flex w-full items-center gap-2 rounded-xl p-3 text-left ring-1 transition",
                  on ? "bg-sage-50 ring-2 ring-sage-500" : "bg-white ring-stone-200 hover:ring-sage-300",
                  i.past && !on && "bg-stone-50",
                )}
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-stone-800">{groupName(i)}</span>
                  <span className="block text-xs text-stone-500">{groupRange(i)}</span>
                  <span className="mt-1 flex flex-wrap items-center gap-1.5 text-xs">
                    <span className={cn("rounded-full px-2 py-0.5", isFull(i) ? "bg-amber-100 text-amber-800" : "bg-stone-100 text-stone-600")}>
                      {i.students.length}
                      {i.seats !== null ? ` / ${i.seats}` : ""} student{i.students.length === 1 && i.seats === null ? "" : "s"}
                    </span>
                    {noLink && (
                      <span className="flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-amber-800 ring-1 ring-amber-200">
                        <AlertTriangle className="h-3 w-3" /> No link
                      </span>
                    )}
                  </span>
                </span>
                <ChevronRight className={cn("h-4 w-4 shrink-0", on ? "text-sage-600" : "text-stone-300")} />
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function GroupDetail({
  intake: i,
  courseId,
  candidates,
  view,
  onView,
  onDeleted,
}: {
  intake: EditorIntake;
  courseId: string;
  candidates: GroupCandidate[];
  view: View;
  onView: (v: View) => void;
  onDeleted: () => void;
}) {
  const { run } = useAction();
  const booked = i.students.length;
  return (
    <section className="space-y-4 rounded-2xl bg-white p-5 ring-1 ring-stone-200">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="flex flex-wrap items-center gap-2 font-serif text-xl text-stone-800">
            {groupName(i)}
            {i.past ? (
              <span className="rounded-full bg-stone-200 px-2 py-0.5 font-sans text-xs font-medium text-stone-600">Finished</span>
            ) : isFull(i) ? (
              <span className="rounded-full bg-amber-100 px-2 py-0.5 font-sans text-xs font-medium text-amber-800">Fully booked</span>
            ) : (
              <span className="rounded-full bg-sage-100 px-2 py-0.5 font-sans text-xs font-medium text-sage-800">Open on the website</span>
            )}
          </h3>
          <p className="text-sm text-stone-500">
            {groupRange(i)} · {booked} student{booked === 1 ? "" : "s"}
            {i.seats !== null ? ` of ${i.seats} places` : " · no limit on places"}
          </p>
        </div>
        <ConfirmButton
          icon
          label="Delete this group"
          title="Delete this group?"
          description={
            booked
              ? `${booked} student${booked === 1 ? " is" : "s are"} in this group, so it can't be deleted. Change the days instead and send the group a message.`
              : "It comes off the website and frees up your calendar. This can't be undone."
          }
          confirmLabel={booked ? "OK" : "Delete"}
          onConfirm={() => !booked && run(() => deleteIntake(i.id), "Group deleted", (r) => r.ok && onDeleted())}
        />
      </div>

      <EditorTabs
        variant="sub"
        label="This group"
        value={view}
        onChange={(v) => onView(v as View)}
        tabs={[
          {
            id: "days",
            label: "Days & class link",
            icon: <CalendarDays className="h-4 w-4" />,
            alert: !i.past && !i.zoomUrl,
            content: <DaysView intake={i} courseId={courseId} />,
          },
          { id: "students", label: "Students", icon: <Users className="h-4 w-4" />, count: booked, content: <StudentsView intake={i} candidates={candidates} /> },
          { id: "messages", label: "Messages", icon: <Mail className="h-4 w-4" />, count: i.messages.length, content: <MessagesView intake={i} /> },
        ]}
      />
    </section>
  );
}

/** The group's class days (Perth time), places and class link, with Edit. */
function DaysView({ intake: i, courseId }: { intake: EditorIntake; courseId: string }) {
  const [editing, setEditing] = useState(false);
  if (editing) return <IntakeForm courseId={courseId} intake={i} onDone={() => setEditing(false)} />;
  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-[1fr_16rem]">
        <div className="space-y-1.5">
          <p className="text-sm font-medium text-stone-700">Class days (Perth time)</p>
          <ul className="divide-y divide-stone-100 rounded-xl ring-1 ring-stone-200">
            {i.dates.map((d, k) => {
              const x = dayParts(d);
              return (
                <li key={d.date + d.start} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-sm">
                  <span className="flex items-center gap-2 font-medium text-stone-800">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-sage-100 text-xs text-sage-800">{k + 1}</span>
                    {x.date}
                  </span>
                  <span className="flex items-center gap-1.5 text-stone-600">
                    <Clock className="h-4 w-4 text-sage-600" /> {x.time}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
        <dl className="space-y-3 text-sm">
          <div className="rounded-xl bg-stone-50 p-3 ring-1 ring-stone-200">
            <dt className="text-xs uppercase tracking-wide text-stone-500">Places</dt>
            <dd className="font-medium text-stone-800">{i.seats === null ? "No limit" : `${i.seats} (${Math.max(0, i.seats - i.students.length)} left)`}</dd>
          </div>
          <div className={cn("rounded-xl p-3 ring-1", i.zoomUrl || i.past ? "bg-stone-50 ring-stone-200" : "bg-amber-50 ring-amber-200")}>
            <dt className="flex items-center gap-1.5 text-xs uppercase tracking-wide text-stone-500">
              <Video className="h-3.5 w-3.5" /> Class link (Zoom)
            </dt>
            <dd className="break-words">
              {i.zoomUrl ? (
                <a href={i.zoomUrl} target="_blank" rel="noreferrer" className="break-all text-sage-800 underline-offset-2 hover:underline">
                  {i.zoomUrl}
                </a>
              ) : (
                <span className="text-amber-900">Not added yet. Students see it in their portal once you add it.</span>
              )}
            </dd>
          </div>
        </dl>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="outline" onClick={() => setEditing(true)}>
          <Pencil className="mr-2 h-4 w-4" /> Change days, places or link
        </Button>
        {!i.past && (
          <p className="flex items-center gap-1.5 text-xs text-stone-500">
            <Bell className="h-3.5 w-3.5 text-sage-600" /> Students are reminded automatically the day before and 30 minutes before each class day, with the class link.
          </p>
        )}
      </div>
    </div>
  );
}

/** Who's in the group, taking someone out, and adding a client (private students of this training first). */
function StudentsView({ intake: i, candidates }: { intake: EditorIntake; candidates: GroupCandidate[] }) {
  const { run, pending } = useAction();
  const [pick, setPick] = useState("");
  const inGroup = new Set(i.students.map((s) => s.id));
  const options = candidates.filter((c) => !inGroup.has(c.id));
  const privateOnes = options.filter((c) => c.privateStudent);
  const others = options.filter((c) => !c.privateStudent);
  return (
    <div className="space-y-4">
      {!i.past && (
        <div className="space-y-1.5 rounded-xl bg-stone-50 p-3 ring-1 ring-stone-200">
          <Label htmlFor={`add-${i.id}`}>Add a student to this group</Label>
          <div className="flex flex-wrap gap-2">
            <select suppressHydrationWarning id={`add-${i.id}`} className={selectCls} value={pick} onChange={(e) => setPick(e.target.value)}>
              <option value="">Choose a client…</option>
              {privateOnes.length > 0 && (
                <optgroup label="Having private classes of this training">
                  {privateOnes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </optgroup>
              )}
              <optgroup label="All clients">
                {others.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </optgroup>
            </select>
            <Button
              className="bg-sage-600 hover:bg-sage-700"
              disabled={!pick || pending}
              onClick={() => run(() => addIntakeStudent(i.id, pick), "Added to the group. They've been emailed their class days.", (r) => r.ok && setPick(""))}
            >
              <UserPlus className="mr-1.5 h-4 w-4" /> Add
            </Button>
          </div>
          <p className="text-xs text-stone-500">They get this training&apos;s material, and see the days and class link in their portal. No payment is taken.</p>
        </div>
      )}
      {i.students.length === 0 ? (
        <p className="text-sm text-stone-500">No students in this group yet. People join when they enroll on the website, or you add them here.</p>
      ) : (
        <ul className="divide-y divide-stone-100 rounded-xl ring-1 ring-stone-200">
          {i.students.map((s) => (
            <li key={s.id} className="flex items-center justify-between gap-2 px-3 py-2 text-sm">
              <Link href={`/admin/clients/${s.id}?tab=courses`} className="min-w-0 truncate hover:underline">
                <span className="font-medium text-stone-800">{s.name}</span> <span className="text-stone-500">· {s.email}</span>
              </Link>
              <ConfirmButton
                icon
                label={`Take ${s.name} out of this group`}
                title={`Take ${s.name} out of this group?`}
                description="Their place is freed. They keep their access to the class material, and you can add them to another group."
                confirmLabel="Take out"
                onConfirm={() => run(() => removeIntakeStudent(i.id, s.id), `${s.name} was taken out of the group`)}
                trigger={<UserMinus className="h-4 w-4" />}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Messages to the group (a cancelled or moved class…): emailed and kept in their portal. */
function MessagesView({ intake: i }: { intake: EditorIntake }) {
  const [writing, setWriting] = useState(false);
  const booked = i.students.length;
  return (
    <div className="space-y-4">
      {writing ? (
        <MessageForm intakeId={i.id} count={booked} onDone={() => setWriting(false)} />
      ) : booked > 0 ? (
        <Button className="bg-sage-600 hover:bg-sage-700" onClick={() => setWriting(true)}>
          <Send className="mr-2 h-4 w-4" /> Write to the group
        </Button>
      ) : (
        <p className="text-sm text-stone-500">You can message the group once students join.</p>
      )}
      {i.messages.length === 0
        ? booked > 0 && !writing && <p className="text-sm text-stone-500">No messages sent yet. Use this for a cancelled or moved class, or anything they need to know.</p>
        : (
          <ul className="space-y-2">
            {i.messages.map((m) => (
              <li key={m.id} className="rounded-xl bg-stone-50 p-3 text-sm ring-1 ring-stone-200">
                <p className="font-medium text-stone-800">{m.subject}</p>
                <p className="text-xs text-stone-500">
                  {sentOn(m.createdAt)} · emailed to {m.sentTo} student{m.sentTo === 1 ? "" : "s"}
                </p>
                <p className="mt-1 whitespace-pre-line text-stone-700">{m.body}</p>
              </li>
            ))}
          </ul>
        )}
    </div>
  );
}

function MessageForm({ intakeId, count, onDone }: { intakeId: string; count: number; onDone: () => void }) {
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const { pending, run } = useAction();
  return (
    <div className="space-y-3 rounded-xl bg-sage-50/60 p-4 ring-1 ring-sage-200">
      <div className="space-y-1.5">
        <Label htmlFor={`msg-subject-${intakeId}`}>Subject</Label>
        <Input id={`msg-subject-${intakeId}`} maxLength={150} placeholder="e.g. Saturday's class has moved to Sunday" value={subject} onChange={(e) => setSubject(e.target.value)} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor={`msg-body-${intakeId}`}>Message</Label>
        <Textarea id={`msg-body-${intakeId}`} rows={5} maxLength={5000} value={body} onChange={(e) => setBody(e.target.value)} />
      </div>
      <p className="text-xs text-stone-500">
        Emailed to the {count} student{count === 1 ? "" : "s"} in this group, and kept in their portal. If the days change, change them under &ldquo;Days &amp;
        class link&rdquo; as well so their calendar is right.
      </p>
      <div className="flex gap-2">
        <Button
          disabled={pending || !subject.trim() || !body.trim()}
          className="bg-sage-600 hover:bg-sage-700"
          onClick={() =>
            run(
              () => sendIntakeMessage(intakeId, { subject, body }),
              undefined,
              (r) => {
                if (!r.ok) return;
                const sent = (r.data as { sent: number } | undefined)?.sent ?? 0;
                if (sent === count) toast.success(`Message sent to ${sent} student${sent === 1 ? "" : "s"}`);
                else toast.warning(`Saved in their portal, but only ${sent} of ${count} emails went out. Please check your email settings.`);
                onDone();
              },
            )
          }
        >
          {pending ? "Sending…" : "Send"}
        </Button>
        <Button variant="ghost" onClick={onDone}>
          Cancel
        </Button>
      </div>
    </div>
  );
}

function IntakeForm({ courseId, intake, onDone }: { courseId: string; intake: EditorIntake; onDone: (savedId?: string | null) => void }) {
  const [dates, setDates] = useState<ClassDay[]>(intake.dates);
  const [seats, setSeats] = useState(intake.seats === null ? "" : String(intake.seats));
  const [note, setNote] = useState(intake.note);
  const [zoomUrl, setZoomUrl] = useState(intake.zoomUrl);
  const { pending, run } = useAction();
  const isNew = !intake.id;
  const save = () =>
    run(
      () =>
        saveIntake(courseId, isNew ? null : intake.id, {
          seats: seats.trim() === "" ? null : Math.floor(Number(seats)),
          note,
          zoomUrl,
          dates,
        }),
      isNew ? "Group added. Students can choose it on the website now." : "Group saved",
      (r) => r.ok && onDone((r.data as { id?: string } | undefined)?.id ?? null),
    );
  return (
    <div className="space-y-4">
      <p className="font-serif text-xl text-stone-800">{isNew ? "New group" : "Change this group"}</p>
      {!isNew && intake.students.length > 0 && (
        <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900 ring-1 ring-amber-200">
          {intake.students.length} student{intake.students.length === 1 ? " is" : "s are"} in this group. They see a note in their portal if the days or the link
          change. To tell them why, send a message from the Messages tab as well.
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-[1fr_10rem]">
        <div className="space-y-1.5">
          <Label htmlFor={`in-note-${intake.id}`}>Name (optional)</Label>
          <Input id={`in-note-${intake.id}`} maxLength={120} placeholder="e.g. February intake" value={note} onChange={(e) => setNote(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`in-seats-${intake.id}`}>Places</Label>
          <Input id={`in-seats-${intake.id}`} type="number" min={1} step={1} placeholder="No limit" value={seats} onChange={(e) => setSeats(e.target.value)} />
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor={`in-zoom-${intake.id}`}>Class link (Zoom)</Label>
        <Input id={`in-zoom-${intake.id}`} type="url" maxLength={500} placeholder="https://zoom.us/j/… (you can add it later)" value={zoomUrl} onChange={(e) => setZoomUrl(e.target.value)} />
      </div>
      <ClassDaysEditor dates={dates} onChange={setDates} />
      <div className="flex gap-2">
        <Button disabled={pending || dates.length === 0} onClick={save} className="bg-sage-600 hover:bg-sage-700">
          {pending ? "Saving…" : isNew ? "Add group" : "Save"}
        </Button>
        <Button variant="ghost" onClick={() => onDone()}>
          Cancel
        </Button>
      </div>
    </div>
  );
}
