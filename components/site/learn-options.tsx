"use client";

import { useState, type ReactNode } from "react";
import { BookOpen, User, Users } from "lucide-react";
import { cn } from "@/lib/utils";

export type LearnWay = "private" | "group" | "selfpaced";

const ICON: Record<LearnWay, typeof Users> = { private: User, group: Users, selfpaced: BookOpen };

/**
 * "How would you like to learn?" on a Reiki Training page: private 1-to-1 classes, a group class, or a
 * self-paced study pack, as a compact row of tabs. Each way's details are prepared on the server.
 */
export function LearnOptions({
  ways,
  initial,
}: {
  ways: { key: LearnWay; label: string; hint: string; content: ReactNode }[];
  initial: LearnWay;
}) {
  const [on, setOn] = useState<LearnWay>(initial);
  const current = ways.find((w) => w.key === on) ?? ways[0];
  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <p className="font-serif text-lg text-stone-800">How would you like to learn?</p>
        <div className="grid grid-cols-3 gap-1 rounded-xl bg-stone-100 p-1" role="tablist" aria-label="How would you like to learn?">
          {ways.map((w) => {
            const Icon = ICON[w.key];
            const active = w.key === current.key;
            return (
              <button
                key={w.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setOn(w.key)}
                className={cn(
                  "flex flex-col items-center gap-1 rounded-lg px-1 py-2 text-center text-xs font-medium leading-tight transition",
                  active ? "bg-white text-sage-800 shadow-sm ring-1 ring-sage-300" : "text-stone-600 hover:text-stone-800",
                )}
              >
                <Icon className="h-4 w-4" />
                {w.label}
              </button>
            );
          })}
        </div>
        <p className="text-xs text-stone-500">{current.hint}</p>
      </div>
      <div role="tabpanel">{current.content}</div>
    </div>
  );
}
