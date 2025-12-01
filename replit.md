# Trivia Quiz Application

## Overview

This is a full-stack trivia quiz application built with React, Express, and PostgreSQL. The application allows administrators to create and manage quiz questions, while regular users can take quizzes and track their performance. The system includes role-based access control with admin and super-admin capabilities, comprehensive statistics tracking, and a retry request system for users who want to re-answer questions.

## User Roles & Capabilities

### Regular User (משתמש רגיל)
- Answer trivia questions
- View score after completing quiz
- Request retry access for questions
- Update account settings (username, password)
- View personal performance statistics

### Admin (מנהל)
- Create, edit, delete quiz questions
- Add images to questions
- View comprehensive statistics (user performance, question analytics)
- Approve/deny retry requests from users
- Access performance analytics dashboard

### Super Admin (מנהל ראשי)
- All admin capabilities
- Manage users (create, delete, modify permissions)
- Grant admin privileges to other users
- System-wide administration

## Latest Improvements (Turn 12 - Database Migration to MemStorage)

1. **Fixed Database Authentication Issues**
   - Migrated from PostgreSQL (Neon) database to in-memory storage (MemStorage)
   - Resolved "password authentication failed" errors that were preventing registration
   - No external database dependencies - app runs entirely in-memory for development
   - Full data persistence during app runtime with automatic ID generation

2. **Switched to MemStorage Implementation**
   - Replaced DatabaseStorage class with MemStorage class
   - All data (users, questions, answers, retry requests, shared quizzes) stored in JavaScript Maps
   - Sessions managed with MemoryStore for express-session
   - Simplified backend with no database connection requirements

3. **Result**
   - Registration and login now working perfectly ✅
   - Admin dashboard functional for creating quizzes ✅
   - QR code sharing feature fully operational ✅
   - All statistics tracking working in-memory ✅

## Previous Improvements (Turn 11 - QR Code Sharing)

1. **QR Code Quiz Sharing** - Admins can generate QR codes to share quizzes
   - Create shareable quiz links with custom titles/descriptions
   - Generate unique 6-character QR codes
   - Download QR code as PNG image
   - Copy shareable link to clipboard
   - Delete shared quizzes anytime

2. **Public Shared Quiz Page** (/shared/:code)
   - No authentication required to view shared quizzes
   - Beautiful landing page with quiz details
   - Login/Register buttons for new users
   - Redirects authenticated users directly to quiz

3. **Backend Sharing Infrastructure**
   - New `sharedQuizzes` database table
   - API endpoints for quiz sharing CRUD operations
   - Unique code generation system
   - Admin-only access controls

4. **QR Share Modal Component**
   - Modern dialog interface for admin dashboard
   - Real-time QR code generation and display
   - Download and copy functionality
   - List of all active shared quizzes

## Previous Improvements (Turns 1-10)

1. **Dark Mode Toggle (🌙)** - Theme switcher on every page header, persists to localStorage
2. **Loading States** - Spinner animations in buttons during async operations
3. **Enhanced Empty States** - Better UI for no questions/no data scenarios with proper messaging
4. **Success Feedback** - Toast notifications with checkmarks/crosses + confetti animation on perfect score
5. **Keyboard Navigation** - Full keyboard support for all interactive elements (Tab, Enter, Space)
6. **Focus Management** - Visible focus rings for accessibility and proper focus states
7. **Color Contrast** - Improved contrast ratios for accessibility compliance
8. **ARIA Labels** - Added aria-label, aria-pressed, aria-busy attributes throughout
9. **Progress Indication** - Visual progress bar during quiz with percentage display
10. **Skeleton Loading** - Professional placeholder animations while data fetches

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Framework & Build Tools**
- **React 18** with TypeScript for type-safe component development
- **Vite** as the build tool and development server, providing fast HMR (Hot Module Replacement)
- **Wouter** for lightweight client-side routing instead of React Router
- **TanStack Query (React Query)** for server state management, caching, and automatic refetching

**UI Components & Styling**
- **shadcn/ui** component library built on Radix UI primitives for accessible, customizable components
- **Tailwind CSS** for utility-first styling with a custom theme system
- **Framer Motion** for animations and transitions
- **Right-to-left (RTL)** layout support with Hebrew language interface

**State Management Strategy**
- Server state managed through React Query with centralized query client
- Authentication state handled via custom AuthContext provider
- Form state managed with React Hook Form and Zod validation
- Local component state using React hooks

### Backend Architecture

**Server Framework**
- **Express.js** running on Node.js with ES modules
- Custom middleware for request logging and error handling
- Session-based authentication using Passport.js with local strategy

**Authentication & Authorization**
- **Passport.js** with LocalStrategy for username/password authentication
- **Scrypt** for secure password hashing with salt
- **Express-session** for session management with PostgreSQL session store
- Role-based access control with three permission levels: user, admin, super-admin
- Protected routes enforce authentication and role requirements

**API Design**
- RESTful API endpoints organized by resource
- Consistent error handling with appropriate HTTP status codes
- Request validation using Zod schemas shared between client and server
- JSON request/response format throughout

### Data Storage

**In-Memory Storage (MemStorage)**
- All data stored in JavaScript Maps during runtime
- No external database dependencies
- User data: Map with auto-incrementing IDs
- Quiz questions: Map for each admin's questions
- Quiz answers: Map tracking all user responses
- Retry requests: Map managing approval workflow
- Shared quizzes: Map for public quiz sharing

**Data Access Pattern**
- Storage abstraction layer (IStorage interface) encapsulates all data operations
- MemStorage class implements IStorage with Map-based in-memory operations
- Session persistence using MemoryStore for express-session
- Automatic ID generation for all entities

**Data Types**
- **users**: User objects with id, username, hashed password, admin/super-admin flags
- **questions**: Question objects with id, adminId, text, options array, correct answer, optional image
- **answers**: Answer objects with id, userId, questionId, selected answer, correctness flag, timestamp
- **retry_requests**: Retry request objects with id, userId, questionId, status
- **shared_quizzes**: Shared quiz objects with id, adminId, unique code, title, description, creation timestamp

### External Dependencies

**Development & Build Tools**
- **tsx**: TypeScript execution for development server
- **esbuild**: Fast bundler for production server code
- **dotenv**: Environment variable management
- **memorystore**: In-memory session store for express-session

**Authentication**
- Session secret derived from REPL_ID environment variable (Replit-specific)
- Session store managed in-memory via MemoryStore

**UI & Styling**
- **@replit/vite-plugin-shadcn-theme-json**: Dynamic theming plugin for Replit integration
- **@replit/vite-plugin-runtime-error-modal**: Development error overlay
- Multiple Radix UI packages for accessible component primitives
- Tailwind CSS with PostCSS for style processing