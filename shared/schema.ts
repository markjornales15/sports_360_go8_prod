import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, decimal, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const bookings = pgTable("bookings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  rentalType: text("rental_type").notNull(),
  courtNumbers: text("court_numbers").array().notNull(),
  date: text("date").notNull(),
  fromTime: text("from_time").notNull(),
  endTime: text("end_time").notNull(),
  totalHours: integer("total_hours").notNull(),
  renterName: text("renter_name").notNull(),
  numberOfPlayers: integer("number_of_players").notNull(),
  totalRentalFee: decimal("total_rental_fee", { precision: 10, scale: 2 }).notNull(),
  totalEntranceFee: decimal("total_entrance_fee", { precision: 10, scale: 2 }).notNull(),
  paymentStatus: text("payment_status").notNull(),
  paymentMethod: text("payment_method").notNull(),
  referenceNo: text("reference_no"),
  paymentReceivedBy: text("payment_received_by").notNull(),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export const insertBookingSchema = createInsertSchema(bookings).omit({
  id: true,
  createdAt: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type InsertBooking = z.infer<typeof insertBookingSchema>;
export type Booking = typeof bookings.$inferSelect;

// Rental type options
export const RENTAL_TYPES = [
  "Court Rental",
  "Beginners Clinic",
  "Private Coaching",
  "Open Play"
] as const;

// Court numbers
export const COURT_NUMBERS = ["C1", "C2", "C3", "C4", "C5", "C6"] as const;

// Payment status options
export const PAYMENT_STATUS = ["Paid", "Pending", "Partial"] as const;

// Payment method options
export const PAYMENT_METHODS = ["Gcash", "Cash", "Bank transfer"] as const;

// Payment received by options
export const PAYMENT_RECEIVED_BY = ["Landy", "Aaron", "Camille", "Others"] as const;

// Time slots (7AM to 11PM)
export const TIME_SLOTS = [
  "07:00", "08:00", "09:00", "10:00", "11:00", "12:00",
  "13:00", "14:00", "15:00", "16:00", "17:00", "18:00",
  "19:00", "20:00", "21:00", "22:00", "23:00"
] as const;
