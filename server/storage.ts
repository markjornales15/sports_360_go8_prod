import { type User, type UpsertUser, type AdminCreateUser, type Booking, type InsertBooking, type InsertBookingWithAudit, type UpdateBookingWithAudit, users, bookings } from "@shared/schema";
import { randomUUID } from "crypto";
import { db } from "./db";
import { eq } from "drizzle-orm";

// modify the interface with any CRUD methods
// you might need

export interface IStorage {
  // User operations for Replit Auth
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: AdminCreateUser): Promise<User>;
  
  // User management operations (super admin only)
  getAllUsers(): Promise<User[]>;
  updateUser(id: string, user: Partial<User>): Promise<User | undefined>;
  deleteUser(id: string): Promise<boolean>;
  
  // Booking methods
  getBookings(): Promise<Booking[]>;
  getBookingsByDate(date: string): Promise<Booking[]>;
  getBooking(id: string): Promise<Booking | undefined>;
  createBooking(booking: InsertBookingWithAudit): Promise<Booking>;
  updateBooking(id: string, booking: UpdateBookingWithAudit): Promise<Booking | undefined>;
  deleteBooking(id: string): Promise<boolean>;
  checkBookingConflicts(date: string, fromTime: string, endTime: string, courtNumbers: string[], opts?: { excludeId?: string; excludeStatuses?: string[]; ignoreRenterName?: string }): Promise<Booking[]>;
}

// MemStorage class removed - using DatabaseStorage with PostgreSQL

export class DatabaseStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    // During transition phase, provide required legacy fields with placeholders
    // Generate unique username to avoid conflicts
    const uniqueUsername = userData.email || `replit_user_${userData.id}_${Date.now()}`;
    
    const userDataWithLegacy = {
      ...userData,
      username: uniqueUsername,
      password: 'REPLIT_AUTH_USER', // Placeholder for Replit Auth users
    };
    
    const [user] = await db
      .insert(users)
      .values(userDataWithLegacy)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          email: userDataWithLegacy.email,
          firstName: userDataWithLegacy.firstName,
          lastName: userDataWithLegacy.lastName,
          profileImageUrl: userDataWithLegacy.profileImageUrl,
          role: userDataWithLegacy.role, // Update role on conflict
          updatedAt: new Date(),
          // Don't update legacy fields (username, password) on conflict to avoid uniqueness issues
        },
      })
      .returning();
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async createUser(userData: AdminCreateUser): Promise<User> {
    // During transition phase, provide required legacy fields with placeholders
    // Generate unique username to avoid conflicts
    const uniqueUsername = userData.email || `admin_${randomUUID()}_${Date.now()}`;
    
    const userDataWithLegacy = {
      ...userData,
      username: uniqueUsername,
      password: 'ADMIN_CREATED_USER', // Placeholder for admin-created users
    };
    
    const [user] = await db
      .insert(users)
      .values(userDataWithLegacy)
      .returning();
    return user;
  }

  // User management methods (super admin only)
  async getAllUsers(): Promise<User[]> {
    return await db.select().from(users);
  }

  async updateUser(id: string, updateData: Partial<User>): Promise<User | undefined> {
    const [updatedUser] = await db
      .update(users)
      .set({
        ...updateData,
        updatedAt: new Date(),
      })
      .where(eq(users.id, id))
      .returning();
    return updatedUser || undefined;
  }

  async deleteUser(id: string): Promise<boolean> {
    const result = await db
      .delete(users)
      .where(eq(users.id, id))
      .returning();
    return result.length > 0;
  }

  // Booking methods
  async getBookings(): Promise<Booking[]> {
    return await db.select().from(bookings);
  }

  async getBookingsByDate(date: string): Promise<Booking[]> {
    return await db.select().from(bookings).where(eq(bookings.date, date));
  }

  async getBooking(id: string): Promise<Booking | undefined> {
    const [booking] = await db.select().from(bookings).where(eq(bookings.id, id));
    return booking || undefined;
  }

  async createBooking(insertBooking: InsertBookingWithAudit): Promise<Booking> {
    const [booking] = await db
      .insert(bookings)
      .values(insertBooking)
      .returning();
    return booking;
  }

  async updateBooking(id: string, updateData: UpdateBookingWithAudit): Promise<Booking | undefined> {
    const [updatedBooking] = await db
      .update(bookings)
      .set({
        ...updateData,
        updatedAt: new Date(),
      })
      .where(eq(bookings.id, id))
      .returning();
    return updatedBooking || undefined;
  }

  async deleteBooking(id: string): Promise<boolean> {
    const result = await db
      .delete(bookings)
      .where(eq(bookings.id, id))
      .returning();
    return result.length > 0;
  }

  async checkBookingConflicts(date: string, fromTime: string, endTime: string, courtNumbers: string[], opts?: { excludeId?: string; excludeStatuses?: string[]; ignoreRenterName?: string }): Promise<Booking[]> {
    const options = {
      excludeId: opts?.excludeId,
      excludeStatuses: opts?.excludeStatuses || ["cancelled"],
      ignoreRenterName: opts?.ignoreRenterName
    };
    
    // Get all bookings for the same date
    let existingBookings = await this.getBookingsByDate(date);
    
    // Filter out the booking being updated (if excludeId is provided)
    if (options.excludeId) {
      existingBookings = existingBookings.filter(booking => booking.id !== options.excludeId);
    }
    
    // Filter out bookings with excluded statuses (like cancelled)
    if (options.excludeStatuses && options.excludeStatuses.length > 0) {
      existingBookings = existingBookings.filter(booking => !options.excludeStatuses!.includes(booking.status));
    }
    
    // Filter out bookings with the same renter name (case-insensitive)
    if (options.ignoreRenterName) {
      const normalizedIgnoreRenter = options.ignoreRenterName.trim().toLowerCase();
      existingBookings = existingBookings.filter(booking => {
        const normalizedBookingRenter = booking.renterName.trim().toLowerCase();
        return normalizedBookingRenter !== normalizedIgnoreRenter;
      });
    }
    
    // Check for conflicts
    const conflicts = existingBookings.filter(booking => {
      // Check if courts overlap
      const courtsOverlap = booking.courtNumbers.some(court => courtNumbers.includes(court));
      if (!courtsOverlap) return false;
      
      // Check if times overlap
      // Convert times to minutes for easier comparison
      const newStart = this.timeToMinutes(fromTime);
      let newEnd = this.timeToMinutes(endTime);
      const existingStart = this.timeToMinutes(booking.fromTime);
      let existingEnd = this.timeToMinutes(booking.endTime);
      
      // Handle midnight (00:00) as next day
      if (endTime === "00:00") {
        newEnd = 24 * 60; // Next day midnight
      }
      if (booking.endTime === "00:00") {
        existingEnd = 24 * 60; // Next day midnight
      }
      
      // Times overlap if: new starts before existing ends AND new ends after existing starts
      const timesOverlap = newStart < existingEnd && newEnd > existingStart;
      
      return timesOverlap;
    });
    
    return conflicts;
  }
  
  private timeToMinutes(time: string): number {
    const [hours, minutes] = time.split(':').map(Number);
    return hours * 60 + minutes;
  }
}

export const storage = new DatabaseStorage();
