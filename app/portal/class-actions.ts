"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireClient } from "@/lib/authz";

type Result = { ok: true } | { ok: false; error: string };

/** A student marks one of Rangika's group messages as read. Only messages to a group they're in. */
export async function markClassMessageRead(messageId: string): Promise<Result> {
  const user = await requireClient();
  const message = await db.classMessage.findFirst({
    where: { id: messageId, intake: { enrollments: { some: { userId: user.id } } } },
    select: { id: true },
  });
  if (!message) return { ok: false, error: "That message isn't for you any more." };
  await db.classMessageRead.upsert({
    where: { messageId_userId: { messageId, userId: user.id } },
    update: {},
    create: { messageId, userId: user.id },
  });
  refreshMessages();
  return { ok: true };
}

/** Marks every message to the student's groups as read. */
export async function markAllClassMessagesRead(): Promise<Result> {
  const user = await requireClient();
  const unread = await db.classMessage.findMany({
    where: { intake: { enrollments: { some: { userId: user.id } } }, reads: { none: { userId: user.id } } },
    select: { id: true },
  });
  if (unread.length) {
    await db.classMessageRead.createMany({ data: unread.map((m) => ({ messageId: m.id, userId: user.id })), skipDuplicates: true });
  }
  refreshMessages();
  return { ok: true };
}

/** The pages that show messages or the unread count (the menu is in the portal layout). */
function refreshMessages() {
  revalidatePath("/portal", "layout");
}
