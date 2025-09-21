import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertBookingSchema, updateBookingSchema, adminCreateUserSchema, adminUpdateUserSchema } from "@shared/schema";
import { setupAuth, isAuthenticated } from "./replitAuth";

// Middleware to check super admin role
const requireAdmin = async (req: any, res: any, next: any) => {
  try {
    const userId = req.user?.claims?.sub;
    if (!userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    
    const user = await storage.getUser(userId);
    if (!user || (user.role !== "admin" && user.role !== "super_admin")) {
      return res.status(403).json({ message: "Admin access required" });
    }
    
    req.currentUser = user;
    next();
  } catch (error) {
    console.error("Error checking admin access:", error);
    res.status(500).json({ message: "Failed to verify permissions" });
  }
};

const requireSuperAdmin = async (req: any, res: any, next: any) => {
  try {
    const userId = req.user?.claims?.sub;
    if (!userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    
    const user = await storage.getUser(userId);
    if (!user || user.role !== "super_admin") {
      return res.status(403).json({ message: "Super admin access required" });
    }
    
    req.currentUser = user;
    next();
  } catch (error) {
    console.error("Error checking super admin access:", error);
    res.status(500).json({ message: "Failed to verify permissions" });
  }
};

export async function registerRoutes(app: Express): Promise<Server> {
  // Setup authentication middleware
  await setupAuth(app);

  // Auth routes
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // User management routes (super admin only)
  app.get('/api/users', isAuthenticated, requireSuperAdmin, async (req: any, res) => {
    try {
      const users = await storage.getAllUsers();
      res.json(users);
    } catch (error) {
      console.error("Error fetching users:", error);
      res.status(500).json({ message: "Failed to fetch users" });
    }
  });

  app.post('/api/users', isAuthenticated, requireSuperAdmin, async (req: any, res) => {
    try {
      const validatedData = adminCreateUserSchema.parse(req.body);
      const user = await storage.createUser(validatedData);
      res.status(201).json(user);
    } catch (error: any) {
      console.error("Error creating user:", error);
      if (error.name === 'ZodError') {
        res.status(400).json({ message: "Invalid user data", errors: error.errors });
      } else {
        res.status(500).json({ message: "Failed to create user" });
      }
    }
  });

  app.put('/api/users/:id', isAuthenticated, requireSuperAdmin, async (req: any, res) => {
    try {
      const { id } = req.params;
      const validatedData = adminUpdateUserSchema.parse(req.body);
      
      // Prevent super admin from changing their own role
      if (id === req.currentUser.id && validatedData.role && validatedData.role !== "super_admin") {
        return res.status(400).json({ message: "Super admins cannot change their own role" });
      }
      
      const user = await storage.updateUser(id, validatedData);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      res.json(user);
    } catch (error: any) {
      console.error("Error updating user:", error);
      if (error.name === 'ZodError') {
        res.status(400).json({ message: "Invalid user data", errors: error.errors });
      } else {
        res.status(500).json({ message: "Failed to update user" });
      }
    }
  });

  app.delete('/api/users/:id', isAuthenticated, requireSuperAdmin, async (req: any, res) => {
    try {
      const { id } = req.params;
      
      // Prevent super admin from deleting themselves
      if (id === req.currentUser.id) {
        return res.status(400).json({ message: "Super admins cannot delete themselves" });
      }
      
      const success = await storage.deleteUser(id);
      if (!success) {
        return res.status(404).json({ message: "User not found" });
      }
      res.json({ message: "User deleted successfully" });
    } catch (error) {
      console.error("Error deleting user:", error);
      res.status(500).json({ message: "Failed to delete user" });
    }
  });
  // Booking routes
  app.get("/api/bookings", isAuthenticated, async (req, res) => {
    try {
      const bookings = await storage.getBookings();
      res.json(bookings);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch bookings" });
    }
  });

  app.get("/api/bookings/by-date/:date", isAuthenticated, async (req, res) => {
    try {
      const { date } = req.params;
      const bookings = await storage.getBookingsByDate(date);
      res.json(bookings);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch bookings for date" });
    }
  });

  app.get("/api/bookings/:id", isAuthenticated, async (req, res) => {
    try {
      const { id } = req.params;
      const booking = await storage.getBooking(id);
      if (!booking) {
        return res.status(404).json({ error: "Booking not found" });
      }
      res.json(booking);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch booking" });
    }
  });

  app.post("/api/bookings", isAuthenticated, async (req, res) => {
    try {
      console.log("POST /api/bookings - received data:", JSON.stringify(req.body, null, 2));
      const validatedData = insertBookingSchema.parse(req.body);
      console.log("POST /api/bookings - validated data:", JSON.stringify(validatedData, null, 2));
      
      // Check for booking conflicts
      const conflicts = await storage.checkBookingConflicts(
        validatedData.date,
        validatedData.fromTime,
        validatedData.endTime,
        validatedData.courtNumbers,
        { excludeStatuses: ["cancelled"] }
      );
      
      if (conflicts.length > 0) {
        const conflictDetails = conflicts.map(c => 
          `${c.renterName} (${c.fromTime}-${c.endTime}, Courts: ${c.courtNumbers.join(', ')})`
        ).join(', ');
        return res.status(409).json({ 
          error: "The schedule selected has conflict in the current schedule, please change and save it again" 
        });
      }
      
      // Add audit trail - set createdBy to current user
      const user = req.user as any;
      const bookingDataWithAudit = {
        ...validatedData,
        createdBy: user.claims?.sub || user.id,
        updatedBy: user.claims?.sub || user.id,
      };
      
      const booking = await storage.createBooking(bookingDataWithAudit);
      console.log("POST /api/bookings - created booking:", JSON.stringify(booking, null, 2));
      res.status(201).json(booking);
    } catch (error) {
      console.error("POST /api/bookings - error:", error);
      if (error instanceof Error) {
        res.status(400).json({ error: `Invalid booking data: ${error.message}` });
      } else {
        res.status(400).json({ error: "Invalid booking data" });
      }
    }
  });

  app.put("/api/bookings/:id", isAuthenticated, async (req, res) => {
    try {
      const { id } = req.params;
      const validatedData = updateBookingSchema.parse(req.body);
      
      // Get current booking to check ownership and conflicts
      const currentBooking = await storage.getBooking(id);
      if (!currentBooking) {
        return res.status(404).json({ error: "Booking not found" });
      }
      
      // Check ownership: only booking creator or admin+ can modify
      const userId = req.user?.claims?.sub || req.user?.id;
      const user = await storage.getUser(userId);
      
      const isBookingOwner = currentBooking.createdBy === userId;
      const isAdminOrAbove = user && (user.role === "admin" || user.role === "super_admin");
      
      if (!isBookingOwner && !isAdminOrAbove) {
        return res.status(403).json({ error: "You can only modify your own bookings" });
      }
      
      // If updating date/time/courts, check for conflicts
      if (validatedData.date || validatedData.fromTime || validatedData.endTime || validatedData.courtNumbers) {
        
        const conflicts = await storage.checkBookingConflicts(
          validatedData.date || currentBooking.date,
          validatedData.fromTime || currentBooking.fromTime,
          validatedData.endTime || currentBooking.endTime,
          validatedData.courtNumbers || currentBooking.courtNumbers,
          {
            excludeId: id,
            excludeStatuses: ["cancelled"]
          }
        );
        
        if (conflicts.length > 0) {
          const conflictDetails = conflicts.map(c => 
            `${c.renterName} (${c.fromTime}-${c.endTime}, Courts: ${c.courtNumbers.join(', ')})`
          ).join(', ');
          return res.status(409).json({ 
            error: "The schedule selected has conflict in the current schedule, please change and save it again" 
          });
        }
      }
      
      // Add audit trail - set updatedBy to current user
      const bookingDataWithAudit = {
        ...validatedData,
        updatedBy: userId,
      };
      
      const booking = await storage.updateBooking(id, bookingDataWithAudit);
      if (!booking) {
        return res.status(404).json({ error: "Booking not found" });
      }
      res.json(booking);
    } catch (error) {
      res.status(400).json({ error: "Invalid booking data" });
    }
  });

  app.delete("/api/bookings/:id", isAuthenticated, async (req, res) => {
    try {
      const { id } = req.params;
      
      // Get current booking to check ownership
      const currentBooking = await storage.getBooking(id);
      if (!currentBooking) {
        return res.status(404).json({ error: "Booking not found" });
      }
      
      // Check ownership: only booking creator or admin+ can cancel
      const userId = req.user?.claims?.sub || req.user?.id;
      const user = await storage.getUser(userId);
      
      const isBookingOwner = currentBooking.createdBy === userId;
      const isAdminOrAbove = user && (user.role === "admin" || user.role === "super_admin");
      
      if (!isBookingOwner && !isAdminOrAbove) {
        return res.status(403).json({ error: "You can only cancel your own bookings" });
      }
      
      // Soft delete: set status to cancelled and track who cancelled it
      const bookingDataWithAudit = {
        status: "cancelled",
        updatedBy: userId,
      };
      
      const booking = await storage.updateBooking(id, bookingDataWithAudit);
      if (!booking) {
        return res.status(404).json({ error: "Booking not found" });
      }
      
      res.json(booking);
    } catch (error) {
      res.status(500).json({ error: "Failed to delete booking" });
    }
  });

  const httpServer = createServer(app);

  return httpServer;
}
