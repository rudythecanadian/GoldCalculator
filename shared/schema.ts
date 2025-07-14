import { pgTable, text, serial, integer, boolean, decimal, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const goldPrices = pgTable("gold_prices", {
  id: serial("id").primaryKey(),
  pricePerOz: decimal("price_per_oz", { precision: 10, scale: 2 }).notNull(),
  currency: text("currency").notNull().default("USD"),
  timestamp: timestamp("timestamp").defaultNow().notNull(),
});

export const exchangeRates = pgTable("exchange_rates", {
  id: serial("id").primaryKey(),
  fromCurrency: text("from_currency").notNull(),
  toCurrency: text("to_currency").notNull(),
  rate: decimal("rate", { precision: 10, scale: 6 }).notNull(),
  timestamp: timestamp("timestamp").defaultNow().notNull(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export const insertGoldPriceSchema = createInsertSchema(goldPrices).omit({
  id: true,
  timestamp: true,
});

export const insertExchangeRateSchema = createInsertSchema(exchangeRates).omit({
  id: true,
  timestamp: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type GoldPrice = typeof goldPrices.$inferSelect;
export type ExchangeRate = typeof exchangeRates.$inferSelect;
export type InsertGoldPrice = z.infer<typeof insertGoldPriceSchema>;
export type InsertExchangeRate = z.infer<typeof insertExchangeRateSchema>;
