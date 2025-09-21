import { type User, type InsertUser, type Booking, type InsertBooking } from "@shared/schema";
import { randomUUID } from "crypto";

// modify the interface with any CRUD methods
// you might need

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  // Booking methods
  getBookings(): Promise<Booking[]>;
  getBookingsByDate(date: string): Promise<Booking[]>;
  getBooking(id: string): Promise<Booking | undefined>;
  createBooking(booking: InsertBooking): Promise<Booking>;
  updateBooking(id: string, booking: Partial<InsertBooking>): Promise<Booking | undefined>;
  deleteBooking(id: string): Promise<boolean>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private bookings: Map<string, Booking>;

  constructor() {
    this.users = new Map();
    this.bookings = new Map();
    
    // Add mock booking data for demonstration
    this.initializeMockData();
  }

  private initializeMockData() {
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(today.getDate() - 1);
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);

    const mockBookings = [
      {
        date: this.formatDate(today),
        rentalType: "Court Rental",
        courtNumbers: ["C1", "C2"],
        fromTime: "08:00",
        endTime: "10:00",
        totalHours: 2,
        renterName: "John Smith",
        numberOfPlayers: 4,
        totalRentalFee: "1200.00",
        totalEntranceFee: "200.00",
        paymentStatus: "Paid",
        paymentMethod: "Gcash",
        referenceNo: "GC-123456789",
        paymentReceivedBy: "Landy",
        notes: "Birthday celebration booking"
      },
      {
        date: this.formatDate(today),
        rentalType: "Beginners Clinic",
        courtNumbers: ["C3"],
        fromTime: "14:00",
        endTime: "16:00",
        totalHours: 2,
        renterName: "Maria Garcia",
        numberOfPlayers: 8,
        totalRentalFee: "800.00",
        totalEntranceFee: "400.00",
        paymentStatus: "Pending",
        paymentMethod: "Cash",
        referenceNo: null,
        paymentReceivedBy: "Aaron",
        notes: null
      },
      {
        date: this.formatDate(today),
        rentalType: "Private Coaching",
        courtNumbers: ["C4"],
        fromTime: "18:00",
        endTime: "19:00",
        totalHours: 1,
        renterName: "David Lee",
        numberOfPlayers: 2,
        totalRentalFee: "600.00",
        totalEntranceFee: "100.00",
        paymentStatus: "Paid",
        paymentMethod: "Bank transfer",
        referenceNo: "BT-987654321",
        paymentReceivedBy: "Camille",
        notes: "Intensive training session"
      },
      {
        date: this.formatDate(tomorrow),
        rentalType: "Open Play",
        courtNumbers: ["C1", "C2", "C3"],
        fromTime: "09:00",
        endTime: "12:00",
        totalHours: 3,
        renterName: "Community Club",
        numberOfPlayers: 12,
        totalRentalFee: "1800.00",
        totalEntranceFee: "600.00",
        paymentStatus: "Partial",
        paymentMethod: "Cash",
        referenceNo: null,
        paymentReceivedBy: "Others",
        notes: "Weekend community event"
      },
      {
        date: this.formatDate(yesterday),
        rentalType: "Court Rental",
        courtNumbers: ["C5"],
        fromTime: "16:00",
        endTime: "18:00",
        totalHours: 2,
        renterName: "Sarah Wilson",
        numberOfPlayers: 4,
        totalRentalFee: "1200.00",
        totalEntranceFee: "200.00",
        paymentStatus: "Paid",
        paymentMethod: "Gcash",
        referenceNo: "GC-555444333",
        paymentReceivedBy: "Landy",
        notes: null
      }
    ];

    mockBookings.forEach((booking, index) => {
      const id = `mock-${index + 1}`;
      const fullBooking: Booking = {
        ...booking,
        id,
        createdAt: new Date(),
      };
      this.bookings.set(id, fullBooking);
    });
  }

  private formatDate(date: Date): string {
    return date.toISOString().split('T')[0];
  }

  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }

  // Booking methods
  async getBookings(): Promise<Booking[]> {
    return Array.from(this.bookings.values());
  }

  async getBookingsByDate(date: string): Promise<Booking[]> {
    return Array.from(this.bookings.values()).filter(
      (booking) => booking.date === date
    );
  }

  async getBooking(id: string): Promise<Booking | undefined> {
    return this.bookings.get(id);
  }

  async createBooking(insertBooking: InsertBooking): Promise<Booking> {
    const id = randomUUID();
    const booking: Booking = {
      ...insertBooking,
      id,
      createdAt: new Date(),
      referenceNo: insertBooking.referenceNo ?? null,
      notes: insertBooking.notes ?? null,
    };
    this.bookings.set(id, booking);
    return booking;
  }

  async updateBooking(id: string, updateData: Partial<InsertBooking>): Promise<Booking | undefined> {
    const existingBooking = this.bookings.get(id);
    if (!existingBooking) return undefined;
    
    const updatedBooking: Booking = {
      ...existingBooking,
      ...updateData,
    };
    this.bookings.set(id, updatedBooking);
    return updatedBooking;
  }

  async deleteBooking(id: string): Promise<boolean> {
    return this.bookings.delete(id);
  }
}

export const storage = new MemStorage();
