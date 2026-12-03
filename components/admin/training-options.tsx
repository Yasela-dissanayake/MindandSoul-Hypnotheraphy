"use client";

import { useState } from "react";
import Link from "next/link";
import { BookOpen, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { savePrivateClasses, setStudyPack } from "@/app/admin/_actions/courses";
import { useAction } from "./use-action";

export type PrivateSettings = {
  offered: boolean;
  days: number;
  minutes: number;
  price: number | null; // cents
  priceAed: number | null; // fils
  /** People who bought private classes of this training, with their class days booked. */
  students: { userId: string; name: string; booked: number; total: number; finished: boolean }[];
};

const selectCls = "h-10 w-full rounded-md border border-input bg-white px-3 text-sm";
const money = (cents: number | null) => (cents ? String(cents / 100) : "");

/**
 * Private 1-to-1 classes: booked like a session package. The student pays, books their first class day on the
 * session calendar, and the other days from their portal. They also get this training's material.
 */
export function PrivateClasses({ courseId, settings, onWebsite }: { courseId: string; settings: PrivateSettings; onWebsite: boolean }) {
  const [offered, setOffered] = useState(settings.offered);
  const [days, setDays] = useState(String(settings.days));
  const [hours, setHours] = useState(String(settings.minutes / 60));
  const [price, setPrice] = useState(money(settings.price));
  const [priceAed, setPriceAed] = useState(money(settings.priceAed));
  const { pending, run } = useAction();
  const save = () =>
    run(
      () =>
        savePrivateClasses(courseId, {
          offered,
          days: Math.floor(Number(days)),
          minutes: Math.round(Number(hours) * 60),
          price: Number(price || 0),
          priceAed: priceAed.trim() ? Number(priceAed) : null,
        }),
      offered ? "Private classes saved. People can book them on the website." : "Saved. Private classes aren't offered on the website.",
    );

  return (
    <div className="space-y-4">
      <div>
        <h2 className="flex items-center gap-2 font-serif text-xl text-stone-800">
          <User className="h-5 w-5 text-sage-600" /> Private 1-to-1 classes
        </h2>
        <p className="max-w-2xl text-sm text-stone-500">
          Booked like a session package: the student pays, picks their first class day from your available times, and books the other days from their portal.
          They get this training&apos;s material and certificate. Their class days show in your Bookings and Calendar like sessions.
        </p>
      </div>

      <label className="flex items-center gap-3 text-sm font-medium text-stone-800">
        <Switch checked={offered} onCheckedChange={setOffered} /> Offer private classes on the website
      </label>
      {offered && !onWebsite && <p className="text-sm text-amber-700">This training isn&apos;t on the website yet, so nobody can book until it is.</p>}

      <div className="grid gap-4 sm:grid-cols-4">
        <div className="space-y-1.5">
          <Label htmlFor="pv-days">Class days</Label>
          <Input id="pv-days" type="number" min={1} max={20} value={days} onChange={(e) => setDays(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="pv-hours">Hours per day</Label>
          <Input id="pv-hours" type="number" min={0.5} max={8} step={0.5} value={hours} onChange={(e) => setHours(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="pv-price">Price (AUD)</Label>
          <Input id="pv-price" type="number" min={0} step="0.01" placeholder="e.g. 450" value={price} onChange={(e) => setPrice(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="pv-aed">Price (AED, optional)</Label>
          <Input id="pv-aed" type="number" min={0} step="0.01" placeholder="Visitors in the UAE" value={priceAed} onChange={(e) => setPriceAed(e.target.value)} />
        </div>
      </div>
      <p className="text-xs text-stone-500">
        Times come from your online session hours (Calendar). A class day only fits where you&apos;re free for the whole {hours || "…"} hours.
      </p>
      <Button onClick={save} disabled={pending} className="bg-sage-600 hover:bg-sage-700">
        {pending ? "Saving…" : "Save private classes"}
      </Button>
    </div>
  );
}

/** People who bought private classes of this training, with how many of their class days are booked. */
export function PrivateStudents({ students }: { students: PrivateSettings["students"] }) {
  if (students.length === 0)
    return <p className="text-sm text-stone-500">Nobody has bought private classes of this training yet. When they do, they appear here and under Bookings.</p>;
  return (
    <ul className="divide-y divide-stone-100 rounded-xl text-sm ring-1 ring-stone-200">
      {students.map((s) => (
        <li key={s.userId} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
          <Link href={`/admin/clients/${s.userId}?tab=sessions`} className="font-medium text-stone-800 underline-offset-2 hover:underline">
            {s.name}
          </Link>
          <span
            className={
              s.finished ? "rounded-full bg-stone-100 px-2 py-0.5 text-xs text-stone-600" : "rounded-full bg-sage-100 px-2 py-0.5 text-xs text-sage-800"
            }
          >
            {s.finished ? "Finished" : `${s.booked} of ${s.total} class day${s.total === 1 ? "" : "s"} booked`}
          </span>
        </li>
      ))}
    </ul>
  );
}

/** The self-paced study pack offered with this training: one of the Self-Paced Healing Journeys. */
export function StudyPackPicker({
  courseId,
  current,
  packs,
}: {
  courseId: string;
  current: string | null;
  packs: { id: string; title: string; published: boolean }[];
}) {
  const [pick, setPick] = useState(current ?? "");
  const { pending, run } = useAction();
  const chosen = packs.find((p) => p.id === pick);
  return (
    <div className="space-y-3">
      <div>
        <h2 className="flex items-center gap-2 font-serif text-xl text-stone-800">
          <BookOpen className="h-5 w-5 text-sage-600" /> Self-paced study pack
        </h2>
        <p className="max-w-2xl text-sm text-stone-500">
          For students who want to learn on their own. Create the pack (videos, manuals, lessons) under{" "}
          <Link href="/admin/self-paced-healing-journeys" className="text-sage-800 underline">
            Self-Paced Healing Journeys
          </Link>
          , then choose it here. Until then, the website says a self-paced option is coming soon.
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <select suppressHydrationWarning className={`${selectCls} max-w-sm`} value={pick} onChange={(e) => setPick(e.target.value)} aria-label="Study pack">
          <option value="">No study pack yet (coming soon)</option>
          {packs.map((p) => (
            <option key={p.id} value={p.id}>
              {p.title}
              {p.published ? "" : " (draft)"}
            </option>
          ))}
        </select>
        <Button variant="outline" disabled={pending || pick === (current ?? "")} onClick={() => run(() => setStudyPack(courseId, pick || null), "Study pack saved")}>
          Save
        </Button>
      </div>
      {chosen && !chosen.published && <p className="text-sm text-amber-700">This pack is still a draft, so the website keeps saying it&apos;s coming soon until you publish it.</p>}
      {current && (
        <Link href={`/admin/self-paced-healing-journeys/${current}`} className="inline-flex items-center gap-1 text-sm font-medium text-sage-800 underline-offset-2 hover:underline">
          Open the study pack to change its lessons
        </Link>
      )}
    </div>
  );
}
