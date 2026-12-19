import { and, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { messages, users, type MessageStatus } from "@/db/schema";

export type StreakAction = "complete" | "skip";

export interface StreakCalculation {
  newStatus: MessageStatus;
  newStreak: number;
  newBestStreak: number;
}

/**
 * Pure deterministic streak transition used both in transactions and unit tests.
 */
export function computeNextStreak(
  currentStreak: number,
  currentBestStreak: number,
  action: StreakAction
): StreakCalculation {
  if (action === "complete") {
    const newStreak = currentStreak + 1;
    const newBestStreak = Math.max(currentBestStreak, newStreak);
    return {
      newStatus: "done",
      newStreak,
      newBestStreak,
    };
  }

  return {
    newStatus: "skipped",
    newStreak: 0,
    newBestStreak: currentBestStreak,
  };
}

export interface ResolveMessageResult {
  message: {
    id: string;
    status: MessageStatus;
    resolvedAt: Date | null;
  };
  streak: number;
  bestStreak: number;
}

/**
 * Atomically resolves a pending message and updates the owner's streak in a single DB transaction.
 */
export async function resolveMessageWithStreak(
  userId: string,
  messageId: string,
  action: StreakAction
): Promise<
  | { ok: true; data: ResolveMessageResult }
  | { ok: false; code: "NOT_FOUND" | "ALREADY_RESOLVED" }
> {
  const db = getDb();

  return db.transaction(async (tx) => {
    const [existingMsg] = await tx
      .select()
      .from(messages)
      .where(and(eq(messages.id, messageId), eq(messages.userId, userId)))
      .limit(1);

    if (!existingMsg) {
      return { ok: false as const, code: "NOT_FOUND" as const };
    }

    if (existingMsg.status !== "pending") {
      return { ok: false as const, code: "ALREADY_RESOLVED" as const };
    }

    const [owner] = await tx
      .select()
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);

    if (!owner) {
      return { ok: false as const, code: "NOT_FOUND" as const };
    }

    const next = computeNextStreak(owner.streak, owner.bestStreak, action);
    const now = new Date();

    const [updatedMsg] = await tx
      .update(messages)
      .set({
        status: next.newStatus,
        resolvedAt: now,
      })
      .where(eq(messages.id, messageId))
      .returning({
        id: messages.id,
        status: messages.status,
        resolvedAt: messages.resolvedAt,
      });

    await tx
      .update(users)
      .set({
        streak: next.newStreak,
        bestStreak: next.newBestStreak,
        updatedAt: now,
      })
      .where(eq(users.id, userId));

    return {
      ok: true as const,
      data: {
        message: updatedMsg,
        streak: next.newStreak,
        bestStreak: next.newBestStreak,
      },
    };
  });
}
