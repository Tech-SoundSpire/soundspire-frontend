import { Sequelize } from "sequelize";

// Emails are case-insensitive: save them lowercase, and match with LOWER(email) so older rows
// saved with capitals are still found.
// The users_email_lower_key index (scripts/lowercase-emails.sql) serves these lookups.
export const normalizeEmail = (email: unknown) => String(email ?? "").trim().toLowerCase();

export const emailWhere = (email: unknown) =>
  Sequelize.where(Sequelize.fn("lower", Sequelize.col("email")), normalizeEmail(email));
