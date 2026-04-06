# System Architecture & Technical Documentation

This document provides a technical overview of the **Smart Learning Guidance System**.

## 1. System Architecture

The system follows a classic **MERN-like architecture** (MongoDB, Express, React, Node.js), utilizing a decoupled Frontend-Backend approach.

```mermaid
graph TD
    User((Student))
    
    subgraph Root_Directory ["Project Root (D:/CCP PROJECT)"]
        subgraph Frontend_Layer ["frontend/ (Vite + React)"]
            UI[User Interface]
            State[React State]
            AxiosS[Axios Service Layer]
        end
        
        subgraph Backend_Layer ["backend/ (Node.js + Express)"]
            API[RESTful API Endpoints]
            AuthM[JWT Auth Middleware]
            Controllers[Business Logic]
            AI_Logic[AI Engine]
        end
    end
    
    subgraph Database_Layer ["Database (MongoDB)"]
        DB[(MongoDB)]
    end

    User --> UI
    UI --> State
    State --> AxiosS
    AxiosS -- "HTTP + JWT" --> API
    API --> AuthM
    AuthM --> Controllers
    Controllers --> DB
    Controllers --> AI_Logic
```

## 2. Technical Stack Choices

- **Vite + React**: Chosen for fast development, modern ES modules support, and efficient frontend rendering.
- **Tailwind CSS**: Used for rapid UI prototyping and creating a modern, responsive "Glassmorphism" interface.
- **Node.js & Express**: Provides a lightweight and scalable backend environment.
- **MongoDB & Mongoose**: Enables flexible schema design (ideal for varying academic details) and simple data modeling.
- **JWT (JSON Web Tokens)**: Standard for secure, stateless authentication in modern web apps.

## 3. Data Flow

1.  **Authentication**: Student registers/logs in -> Backend validates & signs a JWT -> Frontend stores JWT in `localStorage`.
2.  **Study Sessions**: Student starts a timer -> Frontend makes `/sessions/start` call -> Backend creates an 'active' session -> Student stops timer -> Backend calculates duration and updates the study **streak**.
3.  **Analytics & AI**: Periodic `/analytics` call -> Backend aggregates session/goal data -> **Rule-Based Engine** evaluates metrics (consistency, overstudy, deadlines) -> Backend returns a list of **AI Guidance** messages to the UI.

## 4. Module breakdown

### Backend Modules
- **Models**: Defines the data structure for Users, Goals, and Sessions.
- **Controllers**: Contains the core logic for managing goal CRUD, session tracking, and analytics.
- **Utils (AI Layer)**: A modular service (`guidance.js`) that analyzes statistics and provides motivational feedback.
- **Middlewares**: Handles global error catching and JWT-based route protection.

### Frontend Modules
- **Services (api.js)**: Centralized Axios instance with interceptors for automatic JWT attachment.
- **Pages**: Functional components for Dashboard, Goals, Analytics, etc.
- **Layout**: Persistent components like the responsive Navbar.

## 5. Implementation of AI Logic

The current AI implementation is a **Rule-Based Engine**. 
- **Consistency Rule**: `Weekly Studies < Threshold` -> Suggests momentum building.
- **Burnout Rule**: `Daily Hours > 150% Target` -> Suggests breaks.
- **Urgency Rule**: `Deadline < 48h` -> Suggests prioritization.

*Future Capability: This logic is designed as a standalone utility, allowing for seamless integration with OpenAI or Gemini APIs by simply swapping the static logic with an asynchronous LLM request.*
