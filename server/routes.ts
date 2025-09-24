import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertBookingSchema, updateBookingSchema, insertUserSchema, updateUserSchema, resetPasswordSchema, insertOpenPlayPlayerSchema, updateOpenPlayPlayerSchema, insertRegisteredPlayerSchema, updateRegisteredPlayerSchema, playerLoginSchema, insertPlayerRegistrationSchema, updatePlayerRegistrationSchema } from "@shared/schema";
import bcrypt from "bcryptjs";
import { ObjectStorageService } from "./objectStorage";

export async function registerRoutes(app: Express): Promise<Server> {
  // Helper function to remove password from user objects
  const sanitizeUser = (user: any) => {
    const { password, ...userWithoutPassword } = user;
    return userWithoutPassword;
  };

  // Authentication routes
  app.post("/api/auth/login", async (req, res) => {
    try {
      const { username, password } = req.body;
      
      if (!username || !password) {
        return res.status(400).json({ error: "Username and password are required" });
      }

      // Find user by username
      const user = await storage.getUserByUsername(username);
      if (!user) {
        return res.status(401).json({ error: "Invalid username or password" });
      }

      // Check password using bcrypt
      const isValidPassword = await bcrypt.compare(password, user.password);
      if (!isValidPassword) {
        return res.status(401).json({ error: "Invalid username or password" });
      }

      // Check if user is active
      if (user.status !== "active") {
        return res.status(401).json({ error: "Account is suspended" });
      }

      // Regenerate session for security (prevents session fixation)
      (req as any).session.regenerate((err: any) => {
        if (err) {
          console.error("Session regeneration error:", err);
          return res.status(500).json({ error: "Login failed" });
        }
        
        // Store user in new session
        (req as any).session.user = sanitizeUser(user);
        
        res.json({ 
          user: sanitizeUser(user), 
          message: "Login successful" 
        });
      });
    } catch (error) {
      console.error("Login error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/auth/logout", async (req, res) => {
    try {
      (req as any).session.destroy((err: any) => {
        if (err) {
          return res.status(500).json({ error: "Could not log out" });
        }
        res.json({ message: "Logout successful" });
      });
    } catch (error) {
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.get("/api/auth/me", async (req, res) => {
    try {
      const user = (req as any).session?.user;
      if (!user) {
        return res.status(401).json({ error: "Not authenticated" });
      }
      res.json({ user });
    } catch (error) {
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Middleware to check authentication for protected routes
  const requireAuth = (req: any, res: any, next: any) => {
    const user = req.session?.user;
    if (!user) {
      return res.status(401).json({ error: "Authentication required" });
    }
    req.user = user;
    next();
  };

  // Middleware to check System Admin role with flexible role mapping
  const requireSystemAdmin = (req: any, res: any, next: any) => {
    const user = req.user || req.session?.user;
    if (!user) {
      return res.status(403).json({ error: "System Admin access required" });
    }
    
    // Accept both "admin" and "System Admin" roles for system admin access
    const isSystemAdmin = user.role === "admin" || user.role === "System Admin";
    if (!isSystemAdmin) {
      return res.status(403).json({ error: "System Admin access required" });
    }
    
    next();
  };

  // User management routes (protected, System Admin only)
  app.get("/api/users", requireAuth, requireSystemAdmin, async (req, res) => {
    try {
      const users = await storage.getAllUsers();
      const sanitizedUsers = users.map(sanitizeUser);
      res.json(sanitizedUsers);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch users" });
    }
  });

  app.get("/api/users/:id", requireAuth, requireSystemAdmin, async (req, res) => {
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

  app.post("/api/users", requireAuth, requireSystemAdmin, async (req, res) => {
    try {
      const validatedData = insertUserSchema.parse(req.body);
      
      // Check if username already exists
      const existingUser = await storage.getUserByUsername(validatedData.username);
      if (existingUser) {
        return res.status(409).json({ error: "Username already exists" });
      }
      
      // Hash password before storing
      const hashedPassword = await bcrypt.hash(validatedData.password, 10);
      
      const user = await storage.createUser({
        ...validatedData,
        password: hashedPassword,
      });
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

  app.put("/api/users/:id", requireAuth, requireSystemAdmin, async (req, res) => {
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

  app.put("/api/users/:id/reset-password", requireAuth, requireSystemAdmin, async (req, res) => {
    try {
      const { id } = req.params;
      const validatedData = resetPasswordSchema.parse(req.body);
      
      // Hash the new password before storing
      const hashedPassword = await bcrypt.hash(validatedData.password, 10);
      
      const user = await storage.resetUserPassword(id, {
        ...validatedData,
        password: hashedPassword,
      });
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }
      res.json({ message: "Password reset successfully" });
    } catch (error) {
      res.status(400).json({ error: "Invalid password data" });
    }
  });

  app.put("/api/users/:id/suspend", requireAuth, requireSystemAdmin, async (req, res) => {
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

  app.delete("/api/users/:id", requireAuth, requireSystemAdmin, async (req, res) => {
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
  app.get("/api/bookings", requireAuth, async (req, res) => {
    try {
      const bookings = await storage.getBookings();
      res.json(bookings);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch bookings" });
    }
  });

  app.get("/api/bookings/by-date/:date", requireAuth, async (req, res) => {
    try {
      const { date } = req.params;
      const bookings = await storage.getBookingsByDate(date);
      res.json(bookings);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch bookings for date" });
    }
  });

  // Get Open Play bookings with players for screenplay view (must be before /:id route)
  app.get("/api/bookings/open-play-with-players", requireAuth, async (req, res) => {
    try {
      console.log("📋 GET /api/bookings/open-play-with-players - Starting request");
      const bookingsWithPlayers = await storage.getOpenPlayBookingsWithPlayers();
      console.log("📋 Found bookings:", bookingsWithPlayers.length);
      res.json(bookingsWithPlayers);
    } catch (error) {
      console.error("📋 Get open play bookings with players error:", error);
      res.status(500).json({ error: "Failed to get bookings with players" });
    }
  });

  app.get("/api/bookings/:id", requireAuth, async (req, res) => {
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

  app.post("/api/bookings", requireAuth, async (req, res) => {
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
      
      // Add audit trail information
      const bookingDataWithAudit = {
        ...validatedData,
        createdBy: (req as any).user.username,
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

  app.put("/api/bookings/:id", requireAuth, async (req, res) => {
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
      
      // Add audit trail information for updates
      const updateDataWithAudit = {
        ...validatedData,
        lastUpdatedBy: (req as any).user.username,
        updatedDate: new Date(),
      };
      
      const booking = await storage.updateBooking(id, updateDataWithAudit);
      if (!booking) {
        return res.status(404).json({ error: "Booking not found" });
      }
      res.json(booking);
    } catch (error) {
      res.status(400).json({ error: "Invalid booking data" });
    }
  });

  app.delete("/api/bookings/:id", requireAuth, async (req, res) => {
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

  // Open Play Player routes
  app.get("/api/open-play-players", requireAuth, async (req, res) => {
    try {
      const players = await storage.getOpenPlayPlayers();
      res.json(players);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch open play players" });
    }
  });

  app.get("/api/open-play-players/booking/:bookingId", requireAuth, async (req, res) => {
    try {
      const { bookingId } = req.params;
      const players = await storage.getOpenPlayPlayersByBookingWithProfiles(bookingId);
      
      // Debug: Check profile picture data
      console.log("🖼️ API Response Debug - Players with profile data:");
      players.forEach(player => {
        console.log(`  - ${player.playerName}: ${player.profilePictureUrl || 'NO URL'}`);
      });
      
      res.json(players);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch open play players" });
    }
  });

  // Serve profile pictures and uploaded objects using existing ObjectStorageService
  app.get("/api/objects/:bucket/:id", async (req, res) => {
    try {
      const { bucket, id } = req.params;
      console.log(`🖼️ IMAGE REQUEST: /api/objects/${bucket}/${id}`);
      
      // Security: Only allow uploads bucket for now
      if (bucket !== 'uploads') {
        return res.status(404).json({ error: "Bucket not found" });
      }
      
      // Use existing ObjectStorageService to get the file
      const objectStorageService = new ObjectStorageService();
      
      // Construct object path that matches the existing system
      const objectPath = `/objects/${bucket}/${id}`;
      
      try {
        const file = await objectStorageService.getObjectEntityFile(objectPath);
        await objectStorageService.downloadObject(file, res, 3600); // Cache for 1 hour
      } catch (error: any) {
        if (error?.name === 'ObjectNotFoundError') {
          return res.status(404).json({ error: "File not found" });
        }
        throw error;
      }
        
    } catch (error) {
      console.error('Error serving object:', error);
      if (!res.headersSent) {
        res.status(500).json({ error: "Failed to serve file" });
      }
    }
  });

  app.get("/api/open-play-players/:id", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const player = await storage.getOpenPlayPlayer(id);
      if (!player) {
        return res.status(404).json({ error: "Open play player not found" });
      }
      res.json(player);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch open play player" });
    }
  });

  app.post("/api/open-play-players", requireAuth, async (req, res) => {
    try {
      console.log("POST /api/open-play-players - received data:", JSON.stringify(req.body, null, 2));
      const validatedData = insertOpenPlayPlayerSchema.parse(req.body);
      console.log("POST /api/open-play-players - validated data:", JSON.stringify(validatedData, null, 2));
      
      // Add audit trail information for creation
      const dataWithAudit = {
        ...validatedData,
        createdBy: (req as any).session.user.username,
      };
      
      const player = await storage.createOpenPlayPlayer(dataWithAudit);
      console.log("POST /api/open-play-players - created player:", JSON.stringify(player, null, 2));
      res.status(201).json(player);
    } catch (error) {
      console.error("POST /api/open-play-players - error:", error);
      if (error instanceof Error) {
        res.status(400).json({ error: `Invalid open play player data: ${error.message}` });
      } else {
        res.status(400).json({ error: "Invalid open play player data" });
      }
    }
  });

  app.put("/api/open-play-players/:id", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const validatedData = updateOpenPlayPlayerSchema.parse(req.body);
      
      // Get current player to check booking context
      const currentPlayer = await storage.getOpenPlayPlayer(id);
      if (!currentPlayer) {
        return res.status(404).json({ error: "Open play player not found" });
      }
      
      // ✅ ENFORCE SERVER-SIDE INVARIANTS
      let finalData = { ...validatedData };
      
      // Rule 1: Clear courtAssignment for non-active statuses
      if (finalData.status && ["Ready", "Resting", "Waitlist", "End-Game"].includes(finalData.status)) {
        finalData.courtAssignment = undefined;
        console.log(`🛡️ SERVER INVARIANT: Clearing courtAssignment for ${finalData.status} player`);
      }
      
      // Rule 2: Check court capacity for court assignments
      if (finalData.courtAssignment && finalData.status && ["Picked", "In-Game"].includes(finalData.status)) {
        // Count current active players on the target court (excluding current player)
        const allPlayersOnBooking = await storage.getOpenPlayPlayersByBooking(currentPlayer.bookingId);
        const activePlayersOnCourt = allPlayersOnBooking.filter(p => 
          p.id !== id && // Exclude current player being updated
          (p.status === "Picked" || p.status === "In-Game") && 
          p.courtAssignment === finalData.courtAssignment
        );
        
        console.log(`🛡️ SERVER VALIDATION: Court ${finalData.courtAssignment} has ${activePlayersOnCourt.length} active players`);
        
        if (activePlayersOnCourt.length >= 4) {
          return res.status(400).json({ 
            error: `Court ${finalData.courtAssignment} is full (4 players maximum)` 
          });
        }
      }
      
      // Add audit trail information for updates
      const updateDataWithAudit = {
        ...finalData,
        lastUpdatedBy: (req as any).session.user.username,
        updatedDate: new Date(),
      };
      
      const player = await storage.updateOpenPlayPlayer(id, updateDataWithAudit);
      if (!player) {
        return res.status(404).json({ error: "Open play player not found" });
      }
      res.json(player);
    } catch (error) {
      console.error("PUT /api/open-play-players/:id - error:", error);
      res.status(400).json({ error: "Invalid open play player data" });
    }
  });

  app.delete("/api/open-play-players/:id", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const deleted = await storage.deleteOpenPlayPlayer(id);
      if (!deleted) {
        return res.status(404).json({ error: "Open play player not found" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: "Failed to delete open play player" });
    }
  });

  // ===============================
  // PLAYER REGISTRATION ROUTES
  // ===============================

  // Player registration
  app.post("/api/player-auth/register", async (req, res) => {
    try {
      const validatedData = insertRegisteredPlayerSchema.parse(req.body);
      
      // Check if email already exists
      const existingPlayer = await storage.getRegisteredPlayerByEmail(validatedData.email);
      if (existingPlayer) {
        return res.status(400).json({ error: "Email already registered" });
      }

      // Hash password
      const hashedPassword = await bcrypt.hash(validatedData.password, 10);

      const player = await storage.createRegisteredPlayer({
        ...validatedData,
        password: hashedPassword,
      });

      // Remove password from response
      const { password, ...playerWithoutPassword } = player;
      res.status(201).json(playerWithoutPassword);
    } catch (error) {
      console.error("Player registration error:", error);
      res.status(400).json({ error: "Invalid registration data" });
    }
  });

  // Player login
  app.post("/api/player-auth/login", async (req, res) => {
    try {
      const { email, password } = playerLoginSchema.parse(req.body);
      
      // Find player by email
      const player = await storage.getRegisteredPlayerByEmail(email);
      if (!player) {
        return res.status(401).json({ error: "Invalid email or password" });
      }

      // Check password
      const isValidPassword = await bcrypt.compare(password, player.password);
      if (!isValidPassword) {
        return res.status(401).json({ error: "Invalid email or password" });
      }

      // Create player session
      (req as any).session = (req as any).session || {};
      (req as any).session.playerId = player.id;
      (req as any).session.playerName = player.playerName;

      // Remove password from response
      const { password: _, ...playerWithoutPassword } = player;
      res.json({ player: playerWithoutPassword });
    } catch (error) {
      console.error("Player login error:", error);
      res.status(400).json({ error: "Invalid login data" });
    }
  });

  // Get current player info
  app.get("/api/player-auth/me", async (req, res) => {
    try {
      const playerId = (req as any).session?.playerId;
      if (!playerId) {
        return res.status(401).json({ error: "Not authenticated" });
      }

      const player = await storage.getRegisteredPlayer(playerId);
      if (!player) {
        return res.status(401).json({ error: "Player not found" });
      }

      // Remove password from response
      const { password: _, ...playerWithoutPassword } = player;
      res.json({ player: playerWithoutPassword });
    } catch (error) {
      console.error("Get player info error:", error);
      res.status(500).json({ error: "Failed to get player info" });
    }
  });

  // Player logout
  app.post("/api/player-auth/logout", async (req, res) => {
    try {
      if ((req as any).session) {
        delete (req as any).session.playerId;
        delete (req as any).session.playerName;
      }
      res.json({ message: "Logged out successfully" });
    } catch (error) {
      console.error("Player logout error:", error);
      res.status(500).json({ error: "Failed to logout" });
    }
  });

  // Get public schedule (all active Open Play bookings)
  app.get("/api/public/schedule", async (req, res) => {
    try {
      // Get player ID from session for registration status checking
      const playerId = (req as any).session?.playerId;
      
      const bookings = await storage.getBookings();
      // Filter to only Open Play sessions that are active and in the future
      const today = new Date().toISOString().split('T')[0];
      const openPlayBookings = bookings.filter(b => 
        b.rentalType === "Open Play" && 
        b.status === "active" &&
        b.date >= today
      );
      
      // Add registration counts and player registration status to each booking
      const bookingsWithCounts = await Promise.all(
        openPlayBookings.map(async (booking) => {
          // Use new comprehensive count that includes admin-added players
          const totalPlayerCount = await storage.getTotalPlayerCountByBooking(booking.id);
          const isPlayerRegistered = playerId ? await storage.isPlayerRegisteredForBooking(playerId, booking.id) : false;
          
          return {
            ...booking,
            registrationCount: totalPlayerCount, // Now includes both registered and admin-added players
            spotsAvailable: booking.maxPlayers ? booking.maxPlayers - totalPlayerCount : null,
            isFull: booking.maxPlayers ? totalPlayerCount >= booking.maxPlayers : false,
            isPlayerRegistered // Add registration status for current player
          };
        })
      );
      
      res.json(bookingsWithCounts);
    } catch (error) {
      console.error("Get public schedule error:", error);
      res.status(500).json({ error: "Failed to get schedule" });
    }
  });

  // Get current players in-game for a specific court (Queue Management)
  app.get("/api/courts/:courtId/queue", requireAuth, async (req, res) => {
    try {
      const { courtId } = req.params;
      const queueData = await storage.getCourtQueueData(courtId);
      res.json(queueData);
    } catch (error) {
      console.error("Get court queue data error:", error);
      res.status(500).json({ error: "Failed to get court queue data" });
    }
  });

  // Player registration for sessions
  app.post("/api/registrations", async (req, res) => {
    try {
      // Get authenticated player ID
      const playerId = (req as any).session?.playerId;
      if (!playerId) {
        return res.status(401).json({ error: "Not authenticated" });
      }

      const { bookingId } = req.body;
      if (!bookingId) {
        return res.status(400).json({ error: "Booking ID is required" });
      }

      // Check if booking exists and is Open Play
      const booking = await storage.getBooking(bookingId);
      if (!booking || booking.rentalType !== "Open Play") {
        return res.status(400).json({ error: "Invalid session" });
      }

      // Check if player already registered for this session (includes both registration table and admin-added)
      const alreadyRegistered = await storage.isPlayerRegisteredForBooking(playerId, bookingId);
      if (alreadyRegistered) {
        return res.status(400).json({ error: "Already registered for this session" });
      }

      // Get the player's information upfront for validation and openPlayPlayer creation
      const player = await storage.getRegisteredPlayer(playerId);
      if (!player) {
        console.error("Player not found during registration:", playerId);
        return res.status(500).json({ error: "Player information not found" });
      }

      // Check capacity and waitlist logic
      const currentCount = await storage.getRegistrationCountByBooking(bookingId);
      let registrationData: any = {
        registeredPlayerId: playerId,
        bookingId,
        status: "registered" as const,
        paymentStatus: booking.isFree ? "free" as const : "pending" as const,
      };

      if (booking.maxPlayers && currentCount >= booking.maxPlayers) {
        if (booking.allowWaitlist) {
          registrationData.status = "waitlisted";
          registrationData.waitlistPosition = currentCount - booking.maxPlayers + 1;
        } else {
          return res.status(400).json({ error: "Session is full" });
        }
      }

      // Create the player registration record
      const registration = await storage.createPlayerRegistration(registrationData);
      
      // If registration is successful and not waitlisted, also create openPlayPlayer record
      if (registration.status === "registered") {
        // Prepare openPlayPlayer data (server-side validation ensures security)
        const currentDate = new Date().toISOString().split('T')[0]; // YYYY-MM-DD format
        const currentTimestamp = new Date().toISOString();
        
        const openPlayPlayerData = {
          bookingId: bookingId,
          registeredPlayerId: playerId, // From authenticated session, not request body
          playerName: player.playerName,
          level: player.skillLevel as "Beginner" | "Intermediate" | "Advanced",
          gamesPlayed: 0,
          opFee: booking.isFree ? "0.00" : booking.sessionPrice || "0.00",
          equipmentFee: "0.00",
          regularPaddleFee: "0.00",
          brandedPaddleFee: "0.00",
          lockerFee: "0.00",
          tshirtQty: 0,
          tshirtAmount: "0.00",
          ballQty: 0,
          ballAmount: "0.00",
          totalAmountPaid: booking.isFree ? "0.00" : booking.sessionPrice || "0.00",
          paymentMethod: booking.isFree ? "free" : "pending",
          datePaid: currentDate,
          bookedIn: currentTimestamp,
          status: "Ready" as const,
        };

        try {
          await storage.createOpenPlayPlayer(openPlayPlayerData);
          console.log("Successfully created openPlayPlayer record for:", player.playerName);
        } catch (error) {
          console.error("Failed to create openPlayPlayer record:", error);
          // Note: We don't fail the entire registration if openPlayPlayer creation fails
          // The registration record was already created successfully
          // TODO: Consider implementing retry logic or transaction for better atomicity
        }
      }
      
      res.status(201).json({
        ...registration,
        openPlayPlayerCreated: registration.status === "registered" // Observability flag
      });
    } catch (error) {
      console.error("Player registration error:", error);
      res.status(400).json({ error: "Failed to register for session" });
    }
  });

  // Object storage routes for profile pictures
  app.post("/api/objects/upload", async (req, res) => {
    try {
      const objectStorageService = new ObjectStorageService();
      const uploadURL = await objectStorageService.getObjectEntityUploadURL();
      
      // Convert the upload URL to the viewing URL
      const viewingURL = objectStorageService.normalizeObjectEntityPath(uploadURL);
      
      res.json({ uploadURL, viewingURL });
    } catch (error) {
      console.error("Upload URL error:", error);
      res.status(500).json({ error: "Failed to get upload URL" });
    }
  });

  app.put("/api/profile-pictures", async (req, res) => {
    try {
      if (!req.body.profilePictureURL) {
        return res.status(400).json({ error: "profilePictureURL is required" });
      }

      const playerId = (req as any).session?.playerId;
      if (!playerId) {
        return res.status(401).json({ error: "Not authenticated" });
      }

      const objectStorageService = new ObjectStorageService();
      const objectPath = await objectStorageService.trySetObjectEntityAclPolicy(
        req.body.profilePictureURL,
        {
          owner: playerId,
          visibility: "public", // Profile pictures are public
        }
      );

      // Update player's profile picture URL
      await storage.updateRegisteredPlayer(playerId, {
        profilePictureUrl: objectPath,
      });

      res.json({ objectPath });
    } catch (error) {
      console.error("Profile picture update error:", error);
      res.status(500).json({ error: "Failed to update profile picture" });
    }
  });

  // Get player's registrations
  app.get("/api/my-registrations", async (req, res) => {
    try {
      const playerId = (req as any).session?.playerId;
      if (!playerId) {
        return res.status(401).json({ error: "Not authenticated" });
      }

      const registrations = await storage.getPlayerRegistrationsByPlayer(playerId);
      res.json(registrations);
    } catch (error) {
      console.error("Get registrations error:", error);
      res.status(500).json({ error: "Failed to get registrations" });
    }
  });

  // Serve private objects
  app.get("/objects/:objectPath(*)", async (req, res) => {
    try {
      const objectStorageService = new ObjectStorageService();
      const objectFile = await objectStorageService.getObjectEntityFile(req.path);
      objectStorageService.downloadObject(objectFile, res);
    } catch (error) {
      console.error("Object download error:", error);
      res.status(404).json({ error: "Object not found" });
    }
  });

  const httpServer = createServer(app);

  return httpServer;
}
