# Blind Chess

Voice-first multiplayer chess platform with eye-cover verification.

## Project Structure

This is a monorepo containing:

- **client**: React frontend with TypeScript, Vite, and Tailwind CSS
- **server**: Express.js backend with TypeScript and Prisma ORM
- **shared**: Shared types between client and server

## Prerequisites

- Node.js >= 18.0.0
- npm >= 9.0.0
- PostgreSQL database

## Quick Start

### 1. Clone and Install

```bash
git clone <repository-url>
cd Chess
npm run install:all
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env` and update the values:

```bash
cp .env.example .env
```

Update the `DATABASE_URL` in `.env` with your PostgreSQL connection string:

```
DATABASE_URL=postgresql://username:password@localhost:5432/blind_chess
```

### 3. Set Up Database

```bash
cd server
npm run prisma:generate
npm run prisma:migrate
```

### 4. Start Development Servers

From the root directory:

```bash
# Start both client and server concurrently
npm run dev

# Or start them separately:
npm run dev:client  # Client runs on http://localhost:5173
npm run dev:server  # Server runs on http://localhost:5000
```

## Available Scripts

### Root Level

- `npm run dev` - Start both client and server in development mode
- `npm run dev:client` - Start only the client
- `npm run dev:server` - Start only the server
- `npm run build` - Build both client and server for production
- `npm run lint` - Run ESLint on both projects
- `npm run type-check` - Run TypeScript type checking

### Client Scripts

```bash
cd client
npm run dev        # Start development server
npm run build      # Build for production
npm run preview    # Preview production build
npm run lint       # Run ESLint
npm run type-check # Run TypeScript checks
npm run test       # Run tests
```

### Server Scripts

```bash
cd server
npm run dev               # Start development server with auto-reload
npm run build             # Build for production
npm run start             # Start production server
npm run lint              # Run ESLint
npm run type-check        # Run TypeScript checks
npm run test              # Run tests
npm run prisma:generate   # Generate Prisma client
npm run prisma:migrate    # Run database migrations
npm run prisma:studio     # Open Prisma Studio
```

## API Endpoints

### Health Check

```
GET /api/health
```

Returns server health status.

## Technology Stack

### Frontend

- React 18
- TypeScript
- Vite
- Tailwind CSS
- React Router
- Axios

### Backend

- Node.js
- Express.js
- TypeScript
- PostgreSQL
- Prisma ORM
- Zod (validation)

## Project Status

**Current Phase**: Phase 1 - Project Foundation ✓

This phase establishes:
- Complete project structure
- Development environment setup
- Basic routing and layouts
- API service configuration
- Database connectivity
- Health check endpoint

**Next Phase**: Authentication & User Management (not yet implemented)

## Documentation

See `docs/PHASE_1_IMPLEMENTATION.md` for detailed implementation notes.

## Development Notes

- The frontend uses path alias `@/` for imports
- The server uses ES modules (type: "module")
- Environment variables are validated on server startup
- CORS is configured to accept requests from the client URL

## License

Proprietary - All Rights Reserved
