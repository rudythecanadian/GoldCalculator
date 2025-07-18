# Gold Price Calculator Application

## Overview

This is a full-stack web application for calculating gold prices and currency conversions. The application provides real-time gold price data with support for multiple currencies and unit conversions between troy ounces and grams. It features a modern React frontend with a Node.js/Express backend, utilizing PostgreSQL for data persistence.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Build Tool**: Vite for fast development and optimized builds
- **UI Framework**: Shadcn/ui components built on Radix UI primitives
- **Styling**: Tailwind CSS with custom design system variables
- **State Management**: TanStack Query (React Query) for server state management
- **Routing**: Wouter for lightweight client-side routing
- **Form Handling**: React Hook Form with Zod validation

### Backend Architecture
- **Runtime**: Node.js with TypeScript
- **Framework**: Express.js for REST API endpoints
- **Database**: PostgreSQL with Drizzle ORM
- **Session Management**: Express sessions with PostgreSQL store
- **External APIs**: Integration with multiple gold price APIs (metals.live, goldapi.io)

### Key Design Decisions

1. **Monorepo Structure**: All code organized in a single repository with clear separation between client, server, and shared code
2. **TypeScript Throughout**: Full type safety across the entire stack
3. **Shared Schema**: Database schema and types shared between frontend and backend via the `shared` directory
4. **Component-Based UI**: Modular UI components with consistent design system
5. **Real-time Data**: Live gold price fetching with fallback API support

## Key Components

### Database Schema (`shared/schema.ts`)
- **Users Table**: User authentication and management
- **Gold Prices Table**: Historical gold price data with timestamps
- **Exchange Rates Table**: Currency conversion rates

### API Endpoints (`server/routes.ts`)
- **GET /api/gold-price**: Fetches current gold prices from external APIs
- **Error Handling**: Comprehensive error handling with fallback API support
- **Data Persistence**: Automatic storage of fetched prices and rates

### Frontend Pages
- **Home Page**: Main calculator interface with conversion modes
- **404 Page**: Error handling for undefined routes

### Storage Layer (`server/storage.ts`)
- **Interface-Based Design**: IStorage interface for flexible storage implementations
- **Memory Storage**: In-memory storage for development and testing
- **Database Integration**: Ready for PostgreSQL integration via Drizzle

## Data Flow

1. **Gold Price Fetching**: Backend fetches real-time prices from external APIs
2. **Data Persistence**: Prices and exchange rates stored in PostgreSQL
3. **Frontend Queries**: React Query manages API calls and caching
4. **User Interactions**: Calculator updates in real-time based on user inputs
5. **Currency Conversion**: Multi-step conversion through USD as base currency

## External Dependencies

### Backend Dependencies
- **Database**: Neon PostgreSQL serverless database
- **APIs**: Gold price APIs (goldapi.io, metals.live) with fallback simulation
- **Session Store**: PostgreSQL-backed session management

### API Integration Status
- **Current Implementation**: Simulated live pricing due to API access limitations in development environment
- **Production Ready**: Code includes proper API key handling for goldapi.io and metals.live
- **Exchange Rates**: Working with exchangerate-api.com for multi-currency support

### Frontend Dependencies
- **UI Components**: Radix UI primitives for accessibility
- **Icons**: Lucide React for consistent iconography
- **Date Handling**: date-fns for date manipulation
- **Styling**: Class variance authority for component variants

## Deployment Strategy

### Build Process
- **Frontend**: Vite builds React app to `dist/public`
- **Backend**: ESBuild compiles TypeScript server to `dist/index.js`
- **Database**: Drizzle migrations handle schema changes

### Environment Configuration
- **Development**: Hot reloading with Vite dev server
- **Production**: Static file serving with Express
- **Database**: Environment-based connection strings

### Key Scripts
- `npm run dev`: Development server with hot reloading
- `npm run build`: Production build for both frontend and backend
- `npm run start`: Production server startup
- `npm run db:push`: Database schema deployment

The application is designed for easy deployment on platforms like Replit, with built-in support for development banners and runtime error overlays in development mode.