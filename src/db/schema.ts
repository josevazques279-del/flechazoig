import {
  pgTable,
  uuid,
  text,
  integer,
  boolean,
  jsonb,
  timestamp,
  varchar,
  index,
  primaryKey,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

export interface CustomDare {
  key: string;
  emoji: string;
  label: string;
  shortLabel: string;
}

export const users = pgTable(
  "users",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    googleId: text("google_id").notNull().unique(),
    email: text("email").notNull().unique(),
    handle: text("handle").unique(),
    displayName: text("display_name").notNull(),
    avatarUrl: text("avatar_url"),
    streak: integer("streak").notNull().default(0),
    bestStreak: integer("best_streak").notNull().default(0),
    isPro: boolean("is_pro").notNull().default(false),
    customDares: jsonb("custom_dares").$type<CustomDare[] | null>(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("users_handle_idx").on(table.handle)]
);

export type MessageStatus = "pending" | "done" | "skipped";

export const messages = pgTable(
  "messages",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    dareKey: text("dare_key").notNull(),
    body: varchar("body", { length: 200 }).notNull(),
    status: text("status").$type<MessageStatus>().notNull().default("pending"),
    senderIpHash: text("sender_ip_hash").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    resolvedAt: timestamp("resolved_at", { withTimezone: true }),
  },
  (table) => [
    index("messages_user_status_created_idx").on(
      table.userId,
      table.status,
      sql`${table.createdAt} DESC`
    ),
  ]
);

export const rateLimits = pgTable(
  "rate_limits",
  {
    ipHash: text("ip_hash").notNull(),
    windowKey: text("window_key").notNull(),
    count: integer("count").notNull().default(0),
  },
  (table) => [primaryKey({ columns: [table.ipHash, table.windowKey] })]
);

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type Message = typeof messages.$inferSelect;
export type NewMessage = typeof messages.$inferInsert;
