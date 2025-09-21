# Court Rental Booking App

## Overview

A comprehensive court rental management system built for sports facilities (tennis, badminton, etc.) that enables efficient booking management, payment tracking, and calendar visualization. The application provides a dashboard-style interface for managing multiple courts with different rental types including court rentals, beginner clinics, private coaching, and open play sessions.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React with TypeScript using Vite as the build tool
- **UI Library**: Shadcn/ui components built on Radix UI primitives for accessibility
- **Styling**: Tailwind CSS with custom design system following Material Design principles
- **State Management**: TanStack Query (React Query) for server state management
- **Routing**: Wouter for lightweight client-side routing
- **Form Handling**: React Hook Form with Zod validation via @hookform/resolvers

### Backend Architecture
- **Runtime**: Node.js with Express.js framework
- **API Design**: RESTful API with CRUD operations for bookings
- **Database ORM**: Drizzle ORM for type-safe database operations
- **Session Management**: Express sessions with PostgreSQL store (connect-pg-simple)
- **Development**: Hot reload with Vite integration for full-stack development

### Data Storage
- **Primary Database**: PostgreSQL for production (configured via DATABASE_URL)
- **Development Fallback**: In-memory storage for development/testing
- **Schema Management**: Drizzle migrations for database versioning
- **Data Validation**: Zod schemas for runtime type checking and API validation

### Design System
- **Color Coding**: Rental type-specific color system (Court Rental: green, Beginners Clinic: orange, Private Coaching: purple, Open Play: cyan)
- **Typography**: Inter font family with consistent weight hierarchy
- **Layout**: Utility-focused design with Tailwind spacing units (2, 4, 6, 8)
- **Responsive**: Mobile-first design with desktop enhancements
- **Themes**: Light/dark mode support with CSS custom properties

### Core Features
- **Calendar Management**: Grid-based court booking calendar with time slots
- **Booking System**: Multi-court selection with rental type categorization
- **Payment Tracking**: Status tracking (Paid, Pending, Partial) with fee calculation
- **Dashboard Analytics**: Revenue tracking, booking statistics, and payment summaries
- **Form Validation**: Real-time validation with user-friendly error messages

## External Dependencies

### Database & Storage
- **@neondatabase/serverless**: PostgreSQL serverless database connectivity
- **connect-pg-simple**: PostgreSQL session store for Express

### UI & Styling
- **@radix-ui/***: Comprehensive accessible UI component primitives
- **tailwindcss**: Utility-first CSS framework
- **class-variance-authority**: Type-safe variant styling
- **clsx**: Conditional className utility
- **cmdk**: Command palette component

### Data & Forms
- **@tanstack/react-query**: Server state management and caching
- **react-hook-form**: Performant form handling
- **@hookform/resolvers**: Form validation integration
- **zod**: Runtime type validation
- **date-fns**: Date manipulation and formatting

### Development Tools
- **vite**: Fast build tool and dev server
- **tsx**: TypeScript execution for Node.js
- **esbuild**: Fast JavaScript bundler for production builds
- **drizzle-kit**: Database migration and schema management tools

### Third-party Integrations
- **Google Fonts**: Inter font family for typography
- **Replit**: Development environment integration with cartographer and error overlay plugins