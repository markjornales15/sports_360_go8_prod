import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, decimal, timestamp, jsonb, index } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Session storage table for Replit Auth
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// User storage table - hybrid schema for two-phase migration
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  // Legacy fields (keep during transition)
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  // New Replit Auth fields
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  role: text("role").notNull().default("user"), // 'user' or 'admin'
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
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
  regularPaddleQty: integer("regular_paddle_qty").notNull().default(0),
  brandedPaddleQty: integer("branded_paddle_qty").notNull().default(0),
  lockerQty: integer("locker_qty").notNull().default(0),
  totalAmountToPay: decimal("total_amount_to_pay", { precision: 10, scale: 2 }).notNull().default("0.00"),
  paymentStatus: text("payment_status").notNull(),
  paymentMethod: text("payment_method").notNull(),
  referenceNo: text("reference_no"),
  paymentReceivedBy: text("payment_received_by").notNull(),
  notes: text("notes"),
  status: text("status").notNull().default("active"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
  createdBy: varchar("created_by").references(() => users.id, { onDelete: "set null" }),
  updatedBy: varchar("updated_by").references(() => users.id, { onDelete: "set null" }),
});

// Replit Auth user schema for upsert operations
export const upsertUserSchema = createInsertSchema(users).pick({
  id: true,
  email: true,
  firstName: true,
  lastName: true,
  profileImageUrl: true,
  role: true,
});

// Admin user creation/update schema with strict role validation
export const adminCreateUserSchema = createInsertSchema(users).pick({
  email: true,
  firstName: true,
  lastName: true,
  role: true,
}).extend({
  role: z.enum(["user", "admin", "super_admin"]), // Enforce valid roles only
});

export const adminUpdateUserSchema = createInsertSchema(users).pick({
  firstName: true,
  lastName: true,
  role: true,
}).extend({
  role: z.enum(["user", "admin", "super_admin"]), // Enforce valid roles only
}).partial();

// Base insert schema for bookings
const baseInsertBookingSchema = createInsertSchema(bookings).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  createdBy: true,
  updatedBy: true,
}).extend({
  // Custom validation for time fields
  fromTime: z.string().min(1, "From time is required"),
  endTime: z.string().min(1, "To time is required"),
  // Make all fields required
  rentalType: z.string().min(1, "Rental type is required"),
  courtNumbers: z.array(z.string()).min(1, "At least one court must be selected"),
  date: z.string().min(1, "Date is required"),
  renterName: z.string().min(1, "Renter name is required"),
  numberOfPlayers: z.number().min(1, "Number of players must be at least 1"),
  totalRentalFee: z.string().min(1, "Total rental fee is required"),
  totalEntranceFee: z.string().min(1, "Total entrance fee is required"),
  regularPaddleQty: z.number().min(0, "Regular paddle quantity must be 0 or more"),
  brandedPaddleQty: z.number().min(0, "Branded paddle quantity must be 0 or more"),
  lockerQty: z.number().min(0, "Locker quantity must be 0 or more"),
  totalAmountToPay: z.string().min(1, "Total amount to pay is required"),
  paymentStatus: z.string().min(1, "Payment status is required"),
  paymentMethod: z.string().min(1, "Payment method is required"),
  paymentReceivedBy: z.string().min(1, "Payment received by is required"),
  status: z.string().min(1, "Status is required"),
});

export const insertBookingSchema = baseInsertBookingSchema.refine((data) => {
  // Time validation: fromTime should not be greater than endTime
  if (data.endTime === "00:00") {
    // Special case: 00:00 is treated as next day midnight
    return true;
  }
  
  const fromMinutes = timeToMinutes(data.fromTime);
  const endMinutes = timeToMinutes(data.endTime);
  
  return fromMinutes < endMinutes;
}, {
  message: "From time must be before to time",
  path: ["endTime"],
});

// Partial schema for updates
export const updateBookingSchema = baseInsertBookingSchema.partial();

// Internal schemas for server-side booking operations with audit fields
export const insertBookingWithAuditSchema = baseInsertBookingSchema.extend({
  createdBy: z.string().min(1, "Created by user ID is required"),
  updatedBy: z.string().min(1, "Updated by user ID is required"),
});

export const updateBookingWithAuditSchema = baseInsertBookingSchema.partial().extend({
  updatedBy: z.string().min(1, "Updated by user ID is required"),
});

// Helper function for time conversion
function timeToMinutes(time: string): number {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
}

// User types for Replit Auth
export type UpsertUser = z.infer<typeof upsertUserSchema>;
export type AdminCreateUser = z.infer<typeof adminCreateUserSchema>;
export type User = typeof users.$inferSelect;

// Booking types
export type InsertBooking = z.infer<typeof insertBookingSchema>;
export type InsertBookingWithAudit = z.infer<typeof insertBookingWithAuditSchema>;
export type UpdateBookingWithAudit = z.infer<typeof updateBookingWithAuditSchema>;
export type Booking = typeof bookings.$inferSelect;

// User roles
export const USER_ROLES = ["user", "admin", "super_admin"] as const;
export type UserRole = typeof USER_ROLES[number];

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

// Booking status options
export const BOOKING_STATUS = ["active", "cancelled"] as const;

// Time slots for "From Time" (7AM to 11PM)
export const FROM_TIME_SLOTS = [
  "07:00", "08:00", "09:00", "10:00", "11:00", "12:00",
  "13:00", "14:00", "15:00", "16:00", "17:00", "18:00",
  "19:00", "20:00", "21:00", "22:00", "23:00"
] as const;

// Time slots for "To Time" (8AM to Midnight)
export const TO_TIME_SLOTS = [
  "08:00", "09:00", "10:00", "11:00", "12:00", "13:00",
  "14:00", "15:00", "16:00", "17:00", "18:00", "19:00",
  "20:00", "21:00", "22:00", "23:00", "00:00"
] as const;

// Combined time slots for backwards compatibility
export const TIME_SLOTS = FROM_TIME_SLOTS;
