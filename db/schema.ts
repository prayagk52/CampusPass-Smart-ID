import { sql } from "drizzle-orm";
import { sqliteTable, text, integer, uniqueIndex, index } from "drizzle-orm/sqlite-core";

export const students = sqliteTable("students",{
  id:text().primaryKey(), name:text().notNull(), reg:text().notNull().unique(),
  admission:text().unique(), email:text().unique(), dept:text().notNull(), course:text().notNull(),
  batch:text().notNull(), section:text().notNull(), state:text().notNull(), graduated:text(),
  details:text().notNull(), fees:integer().notNull(), paid:integer().notNull(),
  card:text().unique(), version:integer().notNull(), updated:integer().notNull()
},t=>[index("by_cohort").on(t.dept,t.batch,t.section,t.state),index("by_name").on(t.name)]);
export const portraits = sqliteTable("portraits",{
  student:text().primaryKey().references(()=>students.id), jpeg:text().notNull(), vector:text(),
  consent:integer().notNull()
});
export const roles=sqliteTable("roles",{
  email:text().primaryKey(), role:text().notNull(), scope:text().notNull()
});
export const sessions=sqliteTable("sessions",{
  id:text().primaryKey(), subject:text().notNull(), dept:text().notNull(), batch:text().notNull(),
  section:text().notNull(), room:text().notNull(), start:integer().notNull(), end:integer().notNull()
},t=>[index("by_start").on(t.start),uniqueIndex("room_slot").on(t.room,t.start)]);
export const challenges=sqliteTable("challenges",{
  actor:text().primaryKey(), token:text().notNull(), student:text().notNull(), version:integer().notNull(),
  session:text().notNull(), action:text().notNull(), expires:integer().notNull()
});
export const attendance=sqliteTable("attendance",{
  id:text().primaryKey(), student:text().notNull().references(()=>students.id),
  session:text().notNull().references(()=>sessions.id), entry:integer().notNull(), exit:integer()
},t=>[uniqueIndex("one_per_session").on(t.student,t.session)]);
export const loans=sqliteTable("loans",{
  id:text().primaryKey(), student:text().notNull().references(()=>students.id), title:text().notNull(),
  book:text().notNull(), issued:text().notNull(), due:text().notNull(), returned:text()
},t=>[index("student_loans").on(t.student)]);

export const portalAccounts = sqliteTable('portal_accounts', {
  id: text().primaryKey(),
  email: text().notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  admin: integer().notNull().default(0),
  attempts: integer().notNull().default(0),
  retryAt: integer('retry_at').notNull().default(0),
}, t => [uniqueIndex('portal_accounts_single_admin').on(t.admin).where(sql`${t.admin} = 1`)])

export const portalSessions = sqliteTable('portal_sessions', {
  tokenHash: text('token_hash').primaryKey(),
  accountId: text('account_id').notNull().references(() => portalAccounts.id, { onDelete: 'cascade' }),
  expiresAt: integer('expires_at').notNull(),
}, t => [index('portal_sessions_account').on(t.accountId)])
