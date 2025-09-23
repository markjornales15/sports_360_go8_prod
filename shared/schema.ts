import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, decimal, timestamp, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  role: text("role").notNull(),
  status: text("status").notNull().default("active"),
  createdAt: timestamp("created_at").defaultNow(),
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
  contactNumber: text("contact_number"),
  numberOfPlayers: integer("number_of_players").notNull(),
  // New fields for player registration
  maxPlayers: integer("max_players"), // Admin-configurable capacity for Open Play sessions
  isFree: boolean("is_free").default(true), // true = free, false = paid
  sessionPrice: decimal("session_price", { precision: 10, scale: 2 }).default("0.00"), // Price if paid session
  allowWaitlist: boolean("allow_waitlist").default(true), // Enable waitlist when full
  // Existing fields
  totalRentalFee: decimal("total_rental_fee", { precision: 10, scale: 2 }).notNull(),
  totalEntranceFee: decimal("total_entrance_fee", { precision: 10, scale: 2 }).notNull(),
  regularPaddleQty: integer("regular_paddle_qty").notNull().default(0),
  brandedPaddleQty: integer("branded_paddle_qty").notNull().default(0),
  lockerQty: integer("locker_qty").notNull().default(0),
  tshirtQty: integer("tshirt_qty").notNull().default(0),
  tshirtAmount: decimal("tshirt_amount", { precision: 10, scale: 2 }).notNull().default("0.00"),
  ballQty: integer("ball_qty").notNull().default(0),
  ballAmount: decimal("ball_amount", { precision: 10, scale: 2 }).notNull().default("0.00"),
  totalAmountToPay: decimal("total_amount_to_pay", { precision: 10, scale: 2 }).notNull().default("0.00"),
  paymentStatus: text("payment_status").notNull(),
  paymentMethod: text("payment_method").notNull(),
  referenceNo: text("reference_no"),
  paymentReceivedBy: text("payment_received_by").notNull(),
  notes: text("notes"),
  status: text("status").notNull().default("active"),
  createdAt: timestamp("created_at").defaultNow(),
  createdBy: text("created_by"),
  lastUpdatedBy: text("last_updated_by"),
  updatedDate: timestamp("updated_date"),
});

// New table for registered players (permanent player profiles)
export const registeredPlayers = pgTable("registered_players", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(), // Full legal name
  playerName: text("player_name").notNull(), // Display name for games
  email: text("email").notNull().unique(),
  mobile: text("mobile"),
  profilePictureUrl: text("profile_picture_url"), // App Storage URL
  skillLevel: text("skill_level").notNull().default("Intermediate"), // Self-selected: Beginner, Intermediate, Advanced
  emailVerified: boolean("email_verified").notNull().default(false), // For later verification
  password: text("password").notNull(), // For player authentication
  createdAt: timestamp("created_at").defaultNow(),
});

// New table linking registered players to open play sessions
export const playerRegistrations = pgTable("player_registrations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  registeredPlayerId: varchar("registered_player_id").notNull().references(() => registeredPlayers.id, { onDelete: "cascade" }),
  bookingId: varchar("booking_id").notNull().references(() => bookings.id, { onDelete: "cascade" }),
  registrationDate: timestamp("registration_date").defaultNow(),
  status: text("status").notNull().default("registered"), // registered, waitlisted, checked-in, cancelled
  paymentStatus: text("payment_status").notNull().default("free"), // free, pending, paid, refunded
  waitlistPosition: integer("waitlist_position"), // Position if waitlisted
  createdAt: timestamp("created_at").defaultNow(),
});

export const openPlayPlayers = pgTable("open_play_players", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  bookingId: varchar("booking_id").notNull().references(() => bookings.id, { onDelete: "cascade" }),
  registeredPlayerId: varchar("registered_player_id").references(() => registeredPlayers.id), // Optional link to registered player
  playerName: text("player_name").notNull(),
  level: text("level").notNull().default("Intermediate"), // Player skill level for queue balancing
  gamesPlayed: integer("games_played").notNull().default(0), // Track games played in this session
  courtAssignment: text("court_assignment"), // Track which court player is assigned to (Court 1, Court 2, etc.)
  queuePosition: integer("queue_position"), // Track original position in queue for restoration
  opFee: decimal("op_fee", { precision: 10, scale: 2 }).notNull(),
  equipmentFee: decimal("equipment_fee", { precision: 10, scale: 2 }).notNull().default("0"), // Legacy field
  regularPaddleFee: decimal("regular_paddle_fee", { precision: 10, scale: 2 }).notNull().default("0"),
  brandedPaddleFee: decimal("branded_paddle_fee", { precision: 10, scale: 2 }).notNull().default("0"),
  lockerFee: decimal("locker_fee", { precision: 10, scale: 2 }).notNull().default("0"),
  tshirtQty: integer("tshirt_qty").notNull().default(0),
  tshirtAmount: decimal("tshirt_amount", { precision: 10, scale: 2 }).notNull().default("0.00"),
  ballQty: integer("ball_qty").notNull().default(0),
  ballAmount: decimal("ball_amount", { precision: 10, scale: 2 }).notNull().default("0.00"),
  totalAmountPaid: decimal("total_amount_paid", { precision: 10, scale: 2 }).notNull(),
  paymentMethod: text("payment_method").notNull(),
  referenceNo: text("reference_no"),
  datePaid: text("date_paid").notNull(),
  bookedIn: text("booked_in").notNull(),
  status: text("status").notNull().default("Ready"),
  createdAt: timestamp("created_at").defaultNow(),
  createdBy: text("created_by"),
  lastUpdatedBy: text("last_updated_by"),
  updatedDate: timestamp("updated_date"),
});

// Base insert schema for users
const baseInsertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
}).extend({
  name: z.string().min(1, "Name is required"),
  username: z.string().min(1, "Username is required"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  role: z.string().min(1, "Role is required"),
  status: z.string().min(1, "Status is required"),
});

export const insertUserSchema = baseInsertUserSchema;

// Partial schema for user updates (without password)
export const updateUserSchema = baseInsertUserSchema.omit({ password: true }).partial();

// Password reset schema
export const resetPasswordSchema = z.object({
  password: z.string().min(6, "Password must be at least 6 characters"),
});

// Base insert schema for bookings
const baseInsertBookingSchema = createInsertSchema(bookings).omit({
  id: true,
  createdAt: true,
  createdBy: true,
  lastUpdatedBy: true,
  updatedDate: true,
}).extend({
  // Custom validation for time fields
  fromTime: z.string().min(1, "From time is required"),
  endTime: z.string().min(1, "To time is required"),
  // Make all fields required
  rentalType: z.string().min(1, "Rental type is required"),
  courtNumbers: z.array(z.string()).min(1, "At least one court must be selected"),
  date: z.string().min(1, "Date is required"),
  renterName: z.string().min(1, "Renter name is required"),
  contactNumber: z.string().optional(),
  numberOfPlayers: z.number().min(1, "Number of players must be at least 1"),
  // New fields for player registration
  maxPlayers: z.number().min(1, "Max players must be at least 1").optional(),
  isFree: z.boolean().optional().default(true),
  sessionPrice: z.string().optional().default("0.00"),
  allowWaitlist: z.boolean().optional().default(true),
  // Existing fields
  totalRentalFee: z.string().min(1, "Total rental fee is required"),
  totalEntranceFee: z.string().min(1, "Total entrance fee is required"),
  regularPaddleQty: z.number().min(0, "Regular paddle quantity must be 0 or more"),
  brandedPaddleQty: z.number().min(0, "Branded paddle quantity must be 0 or more"),
  lockerQty: z.number().min(0, "Locker quantity must be 0 or more"),
  tshirtQty: z.number().min(0, "T-shirt quantity must be 0 or more"),
  tshirtAmount: z.string().min(1, "T-shirt amount is required"),
  ballQty: z.number().min(0, "Ball quantity must be 0 or more"),
  ballAmount: z.string().min(1, "Ball amount is required"),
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

// Base insert schema for Open Play players
const baseInsertOpenPlayPlayerSchema = createInsertSchema(openPlayPlayers).omit({
  id: true,
  createdAt: true,
  createdBy: true,
  lastUpdatedBy: true,
  updatedDate: true,
}).extend({
  bookingId: z.string().min(1, "Booking ID is required"),
  playerName: z.string().min(1, "Player name is required"),
  level: z.enum(["Beginner", "Intermediate", "Advanced"]).optional().default("Intermediate"),
  gamesPlayed: z.number().min(0, "Games played must be 0 or more").optional().default(0),
  courtAssignment: z.string().optional(), // Court assignment (Court 1, Court 2, etc.)
  queuePosition: z.number().min(0, "Queue position must be 0 or more").optional(), // Original queue position
  opFee: z.string().min(1, "OP fee is required"),
  equipmentFee: z.string().optional().default("0"), // Legacy field
  regularPaddleFee: z.string().optional().default("0"),
  brandedPaddleFee: z.string().optional().default("0"),
  lockerFee: z.string().optional().default("0"),
  tshirtQty: z.number().min(0, "T-shirt quantity must be 0 or more").optional().default(0),
  tshirtAmount: z.string().optional().default("0.00"),
  ballQty: z.number().min(0, "Ball quantity must be 0 or more").optional().default(0),
  ballAmount: z.string().optional().default("0.00"),
  totalAmountPaid: z.string().min(1, "Total amount paid is required"),
  paymentMethod: z.string().min(1, "Payment method is required"),
  referenceNo: z.string().optional(),
  datePaid: z.string().min(1, "Date paid is required"),
  bookedIn: z.string().min(1, "Booked in is required"),
  status: z.enum(["Ready", "Picked", "In-Game", "Resting", "Waitlist", "End-Game"]).optional().default("Ready"),
});

export const insertOpenPlayPlayerSchema = baseInsertOpenPlayPlayerSchema;

// Partial schema for updates
export const updateOpenPlayPlayerSchema = baseInsertOpenPlayPlayerSchema.partial();

// Base insert schema for registered players
const baseInsertRegisteredPlayerSchema = createInsertSchema(registeredPlayers).omit({
  id: true,
  createdAt: true,
}).extend({
  name: z.string().min(1, "Name is required"),
  playerName: z.string().min(1, "Player name is required"),
  email: z.string().email("Valid email is required"),
  mobile: z.string().optional(),
  profilePictureUrl: z.string().optional(),
  skillLevel: z.enum(["Beginner", "Intermediate", "Advanced"]).optional().default("Intermediate"),
  emailVerified: z.boolean().optional().default(false),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export const insertRegisteredPlayerSchema = baseInsertRegisteredPlayerSchema;

// Partial schema for updates (without password)
export const updateRegisteredPlayerSchema = baseInsertRegisteredPlayerSchema.omit({ 
  password: true 
}).partial();

// Schema for player login
export const playerLoginSchema = z.object({
  email: z.string().email("Valid email is required"),
  password: z.string().min(1, "Password is required"),
});

// Base insert schema for player registrations
const baseInsertPlayerRegistrationSchema = createInsertSchema(playerRegistrations).omit({
  id: true,
  createdAt: true,
  registrationDate: true,
}).extend({
  registeredPlayerId: z.string().min(1, "Player ID is required"),
  bookingId: z.string().min(1, "Booking ID is required"),
  status: z.enum(["registered", "waitlisted", "checked-in", "cancelled"]).optional().default("registered"),
  paymentStatus: z.enum(["free", "pending", "paid", "refunded"]).optional().default("free"),
  waitlistPosition: z.number().min(1, "Waitlist position must be at least 1").optional(),
});

export const insertPlayerRegistrationSchema = baseInsertPlayerRegistrationSchema;

// Partial schema for updates
export const updatePlayerRegistrationSchema = baseInsertPlayerRegistrationSchema.partial();

// Helper function for time conversion
function timeToMinutes(time: string): number {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
}

export type InsertUser = z.infer<typeof insertUserSchema>;
export type UpdateUser = z.infer<typeof updateUserSchema>;
export type ResetPassword = z.infer<typeof resetPasswordSchema>;
export type User = typeof users.$inferSelect;
export type InsertBooking = z.infer<typeof insertBookingSchema>;
export type Booking = typeof bookings.$inferSelect;
export type InsertOpenPlayPlayer = z.infer<typeof insertOpenPlayPlayerSchema>;
export type OpenPlayPlayer = typeof openPlayPlayers.$inferSelect;
export type InsertRegisteredPlayer = z.infer<typeof insertRegisteredPlayerSchema>;
export type UpdateRegisteredPlayer = z.infer<typeof updateRegisteredPlayerSchema>;
export type PlayerLogin = z.infer<typeof playerLoginSchema>;
export type RegisteredPlayer = typeof registeredPlayers.$inferSelect;
export type InsertPlayerRegistration = z.infer<typeof insertPlayerRegistrationSchema>;
export type PlayerRegistration = typeof playerRegistrations.$inferSelect;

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

// User role options
export const USER_ROLES = ["System Admin", "Owners"] as const;

// User status options
export const USER_STATUS = ["active", "suspended"] as const;

// Booked in options
export const BOOKED_IN_OPTIONS = ["Reclub", "WalkIn"] as const;

// Player status options for Open Play queue management
export const PLAYER_STATUS_OPTIONS = ["Ready", "Picked", "In-Game", "Resting", "Waitlist", "End-Game"] as const;

// Player registration status options
export const REGISTRATION_STATUS_OPTIONS = ["registered", "waitlisted", "checked-in", "cancelled"] as const;

// Payment status options for player registrations
export const REGISTRATION_PAYMENT_STATUS = ["free", "pending", "paid", "refunded"] as const;

// Player level options for skill balancing in Global Queue v2
export const PLAYER_LEVELS = ["Beginner", "Intermediate", "Advanced"] as const;

// Court assignment options for queue management  
export const COURT_ASSIGNMENTS = ["Court 1", "Court 2", "Court 3", "Court 4", "Court 5", "Court 6"] as const;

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
