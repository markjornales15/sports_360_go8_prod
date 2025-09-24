import { type User, type InsertUser, type UpdateUser, type ResetPassword, type Booking, type InsertBooking, type OpenPlayPlayer, type InsertOpenPlayPlayer, type RegisteredPlayer, type InsertRegisteredPlayer, type UpdateRegisteredPlayer, type PlayerRegistration, type InsertPlayerRegistration, users, bookings, openPlayPlayers, registeredPlayers, playerRegistrations } from "@shared/schema";
import { randomUUID } from "crypto";
import { db } from "./db";
import { eq, max, sql, and } from "drizzle-orm";

// modify the interface with any CRUD methods
// you might need

export interface IStorage {
  // User methods
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getAllUsers(): Promise<User[]>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: string, user: UpdateUser): Promise<User | undefined>;
  resetUserPassword(id: string, password: ResetPassword): Promise<User | undefined>;
  suspendUser(id: string): Promise<User | undefined>;
  deleteUser(id: string): Promise<boolean>;
  
  // Booking methods
  getBookings(): Promise<Booking[]>;
  getBookingsByDate(date: string): Promise<Booking[]>;
  getBooking(id: string): Promise<Booking | undefined>;
  createBooking(booking: InsertBooking): Promise<Booking>;
  updateBooking(id: string, booking: Partial<InsertBooking>): Promise<Booking | undefined>;
  deleteBooking(id: string): Promise<boolean>;
  checkBookingConflicts(date: string, fromTime: string, endTime: string, courtNumbers: string[], opts?: { excludeId?: string; excludeStatuses?: string[]; ignoreRenterName?: string }): Promise<Booking[]>;
  
  // Open Play Player methods
  getOpenPlayPlayers(): Promise<OpenPlayPlayer[]>;
  getOpenPlayPlayersByBooking(bookingId: string): Promise<OpenPlayPlayer[]>;
  getOpenPlayPlayersByBookingWithProfiles(bookingId: string): Promise<any[]>;
  getOpenPlayPlayer(id: string): Promise<OpenPlayPlayer | undefined>;
  createOpenPlayPlayer(player: InsertOpenPlayPlayer): Promise<OpenPlayPlayer>;
  updateOpenPlayPlayer(id: string, player: Partial<InsertOpenPlayPlayer>): Promise<OpenPlayPlayer | undefined>;
  deleteOpenPlayPlayer(id: string): Promise<boolean>;
  
  // Registered Player methods
  getRegisteredPlayers(): Promise<RegisteredPlayer[]>;
  getRegisteredPlayer(id: string): Promise<RegisteredPlayer | undefined>;
  getRegisteredPlayerByEmail(email: string): Promise<RegisteredPlayer | undefined>;
  createRegisteredPlayer(player: InsertRegisteredPlayer): Promise<RegisteredPlayer>;
  updateRegisteredPlayer(id: string, player: UpdateRegisteredPlayer): Promise<RegisteredPlayer | undefined>;
  deleteRegisteredPlayer(id: string): Promise<boolean>;
  
  // Player Registration methods
  getPlayerRegistrations(): Promise<PlayerRegistration[]>;
  getPlayerRegistrationsByBooking(bookingId: string): Promise<PlayerRegistration[]>;
  getPlayerRegistrationsByPlayer(playerId: string): Promise<PlayerRegistration[]>;
  getPlayerRegistration(id: string): Promise<PlayerRegistration | undefined>;
  createPlayerRegistration(registration: InsertPlayerRegistration): Promise<PlayerRegistration>;
  updatePlayerRegistration(id: string, registration: Partial<InsertPlayerRegistration>): Promise<PlayerRegistration | undefined>;
  deletePlayerRegistration(id: string): Promise<boolean>;
  getRegistrationCountByBooking(bookingId: string): Promise<number>;
  
  // Enhanced registration methods
  getTotalPlayerCountByBooking(bookingId: string): Promise<number>;
  isPlayerRegisteredForBooking(playerId: string, bookingId: string): Promise<boolean>;
  
  // Court Assignment Screenplay methods
  getOpenPlayBookingsWithPlayers(): Promise<any[]>;
  
  // Queue Management methods
  getCourtQueueData(courtId: string): Promise<any>;
}

// MemStorage class removed - using DatabaseStorage with PostgreSQL

export class DatabaseStorage implements IStorage {
  // User methods
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async getAllUsers(): Promise<User[]> {
    return await db.select().from(users);
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(insertUser)
      .returning();
    return user;
  }

  async updateUser(id: string, updateData: UpdateUser): Promise<User | undefined> {
    const [updatedUser] = await db
      .update(users)
      .set(updateData)
      .where(eq(users.id, id))
      .returning();
    return updatedUser || undefined;
  }

  async resetUserPassword(id: string, passwordData: ResetPassword): Promise<User | undefined> {
    const [updatedUser] = await db
      .update(users)
      .set({ password: passwordData.password })
      .where(eq(users.id, id))
      .returning();
    return updatedUser || undefined;
  }

  async suspendUser(id: string): Promise<User | undefined> {
    const [updatedUser] = await db
      .update(users)
      .set({ status: "suspended" })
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

  async createBooking(insertBooking: InsertBooking): Promise<Booking> {
    const [booking] = await db
      .insert(bookings)
      .values(insertBooking)
      .returning();
    return booking;
  }

  async updateBooking(id: string, updateData: Partial<InsertBooking>): Promise<Booking | undefined> {
    const [updatedBooking] = await db
      .update(bookings)
      .set(updateData)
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

  // Open Play Player methods
  async getOpenPlayPlayers(): Promise<OpenPlayPlayer[]> {
    return await db.select().from(openPlayPlayers);
  }

  async getOpenPlayPlayersByBooking(bookingId: string): Promise<OpenPlayPlayer[]> {
    return await db.select().from(openPlayPlayers).where(eq(openPlayPlayers.bookingId, bookingId));
  }

  // Enhanced method to get open play players with profile picture data
  async getOpenPlayPlayersByBookingWithProfiles(bookingId: string) {
    const result = await db
      .select({
        id: openPlayPlayers.id,
        bookingId: openPlayPlayers.bookingId,
        registeredPlayerId: openPlayPlayers.registeredPlayerId,
        playerName: openPlayPlayers.playerName,
        level: openPlayPlayers.level,
        gamesPlayed: openPlayPlayers.gamesPlayed,
        courtAssignment: openPlayPlayers.courtAssignment,
        queuePosition: openPlayPlayers.queuePosition,
        opFee: openPlayPlayers.opFee,
        equipmentFee: openPlayPlayers.equipmentFee,
        regularPaddleFee: openPlayPlayers.regularPaddleFee,
        brandedPaddleFee: openPlayPlayers.brandedPaddleFee,
        lockerFee: openPlayPlayers.lockerFee,
        tshirtQty: openPlayPlayers.tshirtQty,
        tshirtAmount: openPlayPlayers.tshirtAmount,
        ballQty: openPlayPlayers.ballQty,
        ballAmount: openPlayPlayers.ballAmount,
        totalAmountPaid: openPlayPlayers.totalAmountPaid,
        paymentMethod: openPlayPlayers.paymentMethod,
        referenceNo: openPlayPlayers.referenceNo,
        datePaid: openPlayPlayers.datePaid,
        bookedIn: openPlayPlayers.bookedIn,
        status: openPlayPlayers.status,
        createdAt: openPlayPlayers.createdAt,
        createdBy: openPlayPlayers.createdBy,
        lastUpdatedBy: openPlayPlayers.lastUpdatedBy,
        updatedDate: openPlayPlayers.updatedDate,
        // Profile picture data from registered players - use existing objects route
        profilePictureUrl: sql<string>`CASE 
          WHEN ${registeredPlayers.profilePictureUrl} IS NOT NULL 
          THEN CONCAT('/objects/uploads/', SUBSTRING(${registeredPlayers.profilePictureUrl} FROM '[^/]*$'))
          ELSE NULL 
        END`,
      })
      .from(openPlayPlayers)
      .leftJoin(registeredPlayers, eq(openPlayPlayers.registeredPlayerId, registeredPlayers.id))
      .where(eq(openPlayPlayers.bookingId, bookingId));
    
    return result;
  }

  async getOpenPlayPlayer(id: string): Promise<OpenPlayPlayer | undefined> {
    const [player] = await db.select().from(openPlayPlayers).where(eq(openPlayPlayers.id, id));
    return player || undefined;
  }

  async createOpenPlayPlayer(insertPlayer: InsertOpenPlayPlayer): Promise<OpenPlayPlayer> {
    // Get the maximum queue_position for this booking
    const [maxResult] = await db
      .select({ maxPosition: max(openPlayPlayers.queuePosition) })
      .from(openPlayPlayers)
      .where(eq(openPlayPlayers.bookingId, insertPlayer.bookingId));

    // Set queue_position to max + 1, or 1 if no players exist yet
    const nextQueuePosition = (maxResult?.maxPosition || 0) + 1;

    const [player] = await db
      .insert(openPlayPlayers)
      .values({
        ...insertPlayer,
        queuePosition: nextQueuePosition
      })
      .returning();
    return player;
  }

  async updateOpenPlayPlayer(id: string, updateData: Partial<InsertOpenPlayPlayer>): Promise<OpenPlayPlayer | undefined> {
    const [updatedPlayer] = await db
      .update(openPlayPlayers)
      .set(updateData)
      .where(eq(openPlayPlayers.id, id))
      .returning();
    return updatedPlayer || undefined;
  }

  async deleteOpenPlayPlayer(id: string): Promise<boolean> {
    const result = await db
      .delete(openPlayPlayers)
      .where(eq(openPlayPlayers.id, id))
      .returning();
    return result.length > 0;
  }

  // Registered Player methods
  async getRegisteredPlayers(): Promise<RegisteredPlayer[]> {
    return await db.select().from(registeredPlayers);
  }

  async getRegisteredPlayer(id: string): Promise<RegisteredPlayer | undefined> {
    const [player] = await db.select().from(registeredPlayers).where(eq(registeredPlayers.id, id));
    return player || undefined;
  }

  async getRegisteredPlayerByEmail(email: string): Promise<RegisteredPlayer | undefined> {
    const [player] = await db.select().from(registeredPlayers).where(eq(registeredPlayers.email, email));
    return player || undefined;
  }

  async createRegisteredPlayer(insertPlayer: InsertRegisteredPlayer): Promise<RegisteredPlayer> {
    const [player] = await db
      .insert(registeredPlayers)
      .values(insertPlayer)
      .returning();
    return player;
  }

  async updateRegisteredPlayer(id: string, updateData: UpdateRegisteredPlayer): Promise<RegisteredPlayer | undefined> {
    const [updatedPlayer] = await db
      .update(registeredPlayers)
      .set(updateData)
      .where(eq(registeredPlayers.id, id))
      .returning();
    return updatedPlayer || undefined;
  }

  async deleteRegisteredPlayer(id: string): Promise<boolean> {
    const result = await db
      .delete(registeredPlayers)
      .where(eq(registeredPlayers.id, id))
      .returning();
    return result.length > 0;
  }

  // Player Registration methods
  async getPlayerRegistrations(): Promise<PlayerRegistration[]> {
    return await db.select().from(playerRegistrations);
  }

  async getPlayerRegistrationsByBooking(bookingId: string): Promise<PlayerRegistration[]> {
    return await db.select().from(playerRegistrations).where(eq(playerRegistrations.bookingId, bookingId));
  }

  async getPlayerRegistrationsByPlayer(playerId: string): Promise<PlayerRegistration[]> {
    return await db.select().from(playerRegistrations).where(eq(playerRegistrations.registeredPlayerId, playerId));
  }

  async getPlayerRegistration(id: string): Promise<PlayerRegistration | undefined> {
    const [registration] = await db.select().from(playerRegistrations).where(eq(playerRegistrations.id, id));
    return registration || undefined;
  }

  async createPlayerRegistration(insertRegistration: InsertPlayerRegistration): Promise<PlayerRegistration> {
    const [registration] = await db
      .insert(playerRegistrations)
      .values(insertRegistration)
      .returning();
    return registration;
  }

  async updatePlayerRegistration(id: string, updateData: Partial<InsertPlayerRegistration>): Promise<PlayerRegistration | undefined> {
    const [updatedRegistration] = await db
      .update(playerRegistrations)
      .set(updateData)
      .where(eq(playerRegistrations.id, id))
      .returning();
    return updatedRegistration || undefined;
  }

  async deletePlayerRegistration(id: string): Promise<boolean> {
    const result = await db
      .delete(playerRegistrations)
      .where(eq(playerRegistrations.id, id))
      .returning();
    return result.length > 0;
  }

  async getRegistrationCountByBooking(bookingId: string): Promise<number> {
    const registrations = await db.select().from(playerRegistrations).where(eq(playerRegistrations.bookingId, bookingId));
    return registrations.length;
  }

  // Get total player count including both registered players and admin-added players
  async getTotalPlayerCountByBooking(bookingId: string): Promise<number> {
    const registeredCount = await this.getRegistrationCountByBooking(bookingId);
    const adminAddedPlayers = await db.select().from(openPlayPlayers).where(eq(openPlayPlayers.bookingId, bookingId));
    return registeredCount + adminAddedPlayers.length;
  }

  // Check if a player is already registered for a booking (either through registration or admin-added)
  async isPlayerRegisteredForBooking(playerId: string, bookingId: string): Promise<boolean> {
    // Check if player has a registration record
    const registrations = await db
      .select()
      .from(playerRegistrations)
      .where(and(
        eq(playerRegistrations.bookingId, bookingId),
        eq(playerRegistrations.registeredPlayerId, playerId)
      ));
    
    if (registrations.length > 0) {
      return true;
    }

    // Check if player was added by admin in openPlayPlayers
    const adminAddedPlayers = await db
      .select()
      .from(openPlayPlayers)
      .where(and(
        eq(openPlayPlayers.bookingId, bookingId),
        eq(openPlayPlayers.registeredPlayerId, playerId)
      ));
    
    return adminAddedPlayers.length > 0;
  }

  // Get Open Play bookings with their associated players for screenplay view
  async getOpenPlayBookingsWithPlayers(): Promise<any[]> {
    // Get all Open Play bookings that are active
    const activeBookings = await db
      .select()
      .from(bookings)
      .where(and(
        eq(bookings.rentalType, "Open Play"),
        eq(bookings.status, "active")
      ));

    // For each booking, get both registered players and admin-added players
    const bookingsWithPlayers = await Promise.all(
      activeBookings.map(async (booking: Booking) => {
        // Get registered players through playerRegistrations
        const registeredPlayersData = await db
          .select({
            id: registeredPlayers.id,
            playerName: registeredPlayers.playerName,
            email: registeredPlayers.email,
          })
          .from(playerRegistrations)
          .innerJoin(registeredPlayers, eq(playerRegistrations.registeredPlayerId, registeredPlayers.id))
          .where(eq(playerRegistrations.bookingId, booking.id));

        // Get admin-added players from openPlayPlayers
        const adminAddedPlayersData = await db
          .select({
            id: openPlayPlayers.id,
            playerName: openPlayPlayers.playerName,
            email: sql<string>`COALESCE(${registeredPlayers.email}, 'N/A')`.as('email'),
          })
          .from(openPlayPlayers)
          .leftJoin(registeredPlayers, eq(openPlayPlayers.registeredPlayerId, registeredPlayers.id))
          .where(eq(openPlayPlayers.bookingId, booking.id));

        return {
          ...booking,
          registeredPlayers: registeredPlayersData,
          adminAddedPlayers: adminAddedPlayersData,
        };
      })
    );

    return bookingsWithPlayers;
  }

  // Get current players in-game for a specific court (Queue Management)
  async getCourtQueueData(courtId: string): Promise<any> {
    // Get players with status "In-Game" for the specific court
    const inGamePlayers = await db
      .select({
        id: openPlayPlayers.id,
        playerName: openPlayPlayers.playerName,
        email: sql<string>`COALESCE(${registeredPlayers.email}, 'guest@court.com')`.as('email'),
        profilePictureUrl: sql<string>`CASE 
          WHEN ${registeredPlayers.profilePictureUrl} IS NOT NULL 
          THEN CONCAT('/api/objects/uploads/', SUBSTRING(${registeredPlayers.profilePictureUrl} FROM '[^/]*$'))
          ELSE NULL 
        END`.as('profilePictureUrl'),
      })
      .from(openPlayPlayers)
      .leftJoin(registeredPlayers, eq(openPlayPlayers.registeredPlayerId, registeredPlayers.id))
      .where(and(
        eq(openPlayPlayers.status, "In-Game"),
        eq(openPlayPlayers.courtAssignment, courtId)
      ));

    // Organize players into teams (first 2 = Team 1, next 2 = Team 2)
    const team1 = inGamePlayers.slice(0, 2);
    const team2 = inGamePlayers.slice(2, 4);

    return {
      courtName: courtId,
      team1,
      team2,
    };
  }
}

export const storage = new DatabaseStorage();
