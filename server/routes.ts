import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertBookingSchema, updateBookingSchema, insertUserSchema, updateUserSchema, resetPasswordSchema } from "@shared/schema";

export async function registerRoutes(app: Express): Promise<Server> {
  // Helper function to remove password from user objects
  const sanitizeUser = (user: any) => {
    const { password, ...userWithoutPassword } = user;
    return userWithoutPassword;
  };

  // User management routes
  app.get("/api/users", async (req, res) => {
    try {
      const users = await storage.getAllUsers();
      const sanitizedUsers = users.map(sanitizeUser);
      res.json(sanitizedUsers);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch users" });
    }
  });

  app.get("/api/users/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const user = await storage.getUser(id);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }
      res.json(sanitizeUser(user));
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch user" });
    }
  });

  app.post("/api/users", async (req, res) => {
    try {
      const validatedData = insertUserSchema.parse(req.body);
      
      // Check if username already exists
      const existingUser = await storage.getUserByUsername(validatedData.username);
      if (existingUser) {
        return res.status(409).json({ error: "Username already exists" });
      }
      
      const user = await storage.createUser(validatedData);
      res.status(201).json(sanitizeUser(user));
    } catch (error) {
      console.error("POST /api/users - error:", error);
      if (error instanceof Error) {
        res.status(400).json({ error: `Invalid user data: ${error.message}` });
      } else {
        res.status(400).json({ error: "Invalid user data" });
      }
    }
  });

  app.put("/api/users/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const validatedData = updateUserSchema.parse(req.body);
      
      // Check if username already exists for other users
      if (validatedData.username) {
        const existingUser = await storage.getUserByUsername(validatedData.username);
        if (existingUser && existingUser.id !== id) {
          return res.status(409).json({ error: "Username already exists" });
        }
      }
      
      const user = await storage.updateUser(id, validatedData);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }
      res.json(sanitizeUser(user));
    } catch (error) {
      res.status(400).json({ error: "Invalid user data" });
    }
  });

  app.put("/api/users/:id/reset-password", async (req, res) => {
    try {
      const { id } = req.params;
      const validatedData = resetPasswordSchema.parse(req.body);
      
      const user = await storage.resetUserPassword(id, validatedData);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }
      res.json({ message: "Password reset successfully" });
    } catch (error) {
      res.status(400).json({ error: "Invalid password data" });
    }
  });

  app.put("/api/users/:id/suspend", async (req, res) => {
    try {
      const { id } = req.params;
      
      const user = await storage.suspendUser(id);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }
      res.json(sanitizeUser(user));
    } catch (error) {
      res.status(500).json({ error: "Failed to suspend user" });
    }
  });

  app.delete("/api/users/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const deleted = await storage.deleteUser(id);
      if (!deleted) {
        return res.status(404).json({ error: "User not found" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: "Failed to delete user" });
    }
  });

  // Booking routes
  app.get("/api/bookings", async (req, res) => {
    try {
      const bookings = await storage.getBookings();
      res.json(bookings);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch bookings" });
    }
  });

  app.get("/api/bookings/by-date/:date", async (req, res) => {
    try {
      const { date } = req.params;
      const bookings = await storage.getBookingsByDate(date);
      res.json(bookings);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch bookings for date" });
    }
  });

  app.get("/api/bookings/:id", async (req, res) => {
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

  app.post("/api/bookings", async (req, res) => {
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
      
      const booking = await storage.createBooking(validatedData);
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

  app.put("/api/bookings/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const validatedData = updateBookingSchema.parse(req.body);
      
      // If updating date/time/courts, check for conflicts
      if (validatedData.date || validatedData.fromTime || validatedData.endTime || validatedData.courtNumbers) {
        // Get current booking to fill in missing fields
        const currentBooking = await storage.getBooking(id);
        if (!currentBooking) {
          return res.status(404).json({ error: "Booking not found" });
        }
        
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
      
      const booking = await storage.updateBooking(id, validatedData);
      if (!booking) {
        return res.status(404).json({ error: "Booking not found" });
      }
      res.json(booking);
    } catch (error) {
      res.status(400).json({ error: "Invalid booking data" });
    }
  });

  app.delete("/api/bookings/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const deleted = await storage.deleteBooking(id);
      if (!deleted) {
        return res.status(404).json({ error: "Booking not found" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: "Failed to delete booking" });
    }
  });

  const httpServer = createServer(app);

  return httpServer;
}
