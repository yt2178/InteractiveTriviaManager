# Trivia Quiz Application

## Overview

This is a full-stack trivia quiz application built with React, Express, and PostgreSQL. The application allows administrators to create and manage quiz questions, while regular users can take quizzes and track their performance. The system includes role-based access control with admin and super-admin capabilities, comprehensive statistics tracking, and a retry request system for users who want to re-answer questions.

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

**Database**
- **PostgreSQL** via Neon serverless database
- **Drizzle ORM** for type-safe database queries and schema management
- WebSocket connection support for serverless environments

**Schema Design**
- **users** table: stores user credentials, admin flags, and super-admin status
- **questions** table: stores quiz questions with JSONB for options array, linked to admin creator
- **answers** table: tracks user responses with correctness flag and timestamp
- **retry_requests** table: manages user requests to re-answer questions with approval workflow

**Data Access Pattern**
- Storage abstraction layer (IStorage interface) encapsulates all database operations
- Drizzle ORM provides type-safe queries with full TypeScript inference
- Session persistence using connect-pg-simple for PostgreSQL-backed sessions

### External Dependencies

**Database Services**
- **Neon Serverless PostgreSQL**: Cloud-hosted PostgreSQL with WebSocket support for serverless environments
- Connection pooling via @neondatabase/serverless package
- Environment-based configuration through DATABASE_URL

**Development & Build Tools**
- **tsx**: TypeScript execution for development server
- **esbuild**: Fast bundler for production server code
- **drizzle-kit**: Database migration and schema management tools
- **dotenv**: Environment variable management

**Authentication**
- Session secret derived from REPL_ID environment variable (Replit-specific)
- Session store persisted in PostgreSQL via connect-pg-simple

**UI & Styling**
- **@replit/vite-plugin-shadcn-theme-json**: Dynamic theming plugin for Replit integration
- **@replit/vite-plugin-runtime-error-modal**: Development error overlay
- Multiple Radix UI packages for accessible component primitives
- Tailwind CSS with PostCSS for style processing