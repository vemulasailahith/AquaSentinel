# AquaSentinel Architecture

This is a logical design, not an implementation inventory. Several diagrammed services and integrations are not implemented. See [SPECIFICATION_AUDIT.md](SPECIFICATION_AUDIT.md) for the current comparison with the original five-page specification.

This document describes the logical architecture represented by the supplied AquaSentinel diagram. The system uses a React and Vite frontend, a Spring Boot REST backend, Spring Data JPA repositories, and separate database, file, and email storage services.

## Architecture diagram

```mermaid
flowchart TB
    subgraph USERS["1. Users"]
        R["Reporter"]
        C["Coordinator"]
        T["Technician"]
    end

    subgraph FRONTEND["2. Frontend Layer - React + Vite"]
        UI["React Application"]
        AUTHUI["Login / Register / OTP"]
        RD["Reporter Dashboard"]
        CD["Coordinator Dashboard"]
        TD["Technician Dashboard"]
        API["API Service - Axios"]
    end

    subgraph BACKEND["3. Backend Layer - Spring Boot REST API"]
        SEC["Spring Security + JWT Filter"]
        AC["Auth Controller"]
        IC["Water Issue Controller"]
        WC["Work Order Controller"]
        CC["Coordinator Controller"]
        TC["Technician Controller"]
        FC["Feedback Controller"]
        DC["Dashboard Controller"]

        subgraph SERVICES["4. Service Layer"]
            AS["Auth Service"]
            OS["OTP Service"]
            JS["JWT Service"]
            IS["Water Issue Service"]
            WS["Work Order Service"]
            ES["Issue Event Service"]
            MS["Media Service"]
            FS["Feedback Service"]
            DS["Dashboard Service"]
            NS["Notification Service"]
        end

        subgraph REPOSITORIES["5. Repository Layer - Spring Data JPA"]
            UR["User Repository"]
            IR["Water Issue Repository"]
            WR["Work Order Repository"]
            ER["Issue Event Repository"]
            MR["Issue Media Repository"]
            RR["Resolution Repository"]
            FR["Feedback Repository"]
        end
    end

    subgraph STORAGE["6. Storage Layer"]
        DB[("MySQL Database")]
        FILES[("Image / Evidence Storage")]
        MAIL["Email Service - OTP"]
    end

    R --> UI
    C --> UI
    T --> UI

    UI --> AUTHUI
    UI --> RD
    UI --> CD
    UI --> TD
    RD --> API
    CD --> API
    TD --> API
    AUTHUI --> API

    API --> SEC
    SEC --> AC
    SEC --> IC
    SEC --> WC
    SEC --> CC
    SEC --> TC
    SEC --> FC
    SEC --> DC

    AC --> AS
    AS --> OS
    AS --> JS
    OS --> MAIL

    IC --> IS
    IS --> ES
    IS --> MS
    WC --> WS
    WS --> ES
    CC --> IS
    CC --> WS
    TC --> WS
    FC --> FS
    DC --> DS

    AS --> UR
    IS --> IR
    WS --> WR
    ES --> ER
    MS --> MR
    FS --> FR
    WS --> RR
    DS --> IR
    DS --> WR

    UR --> DB
    IR --> DB
    WR --> DB
    ER --> DB
    MR --> DB
    RR --> DB
    FR --> DB

    MS --> FILES
```

## Layer responsibilities

### 1. Users

The platform supports three roles:

- **Reporter** submits water issue reports, follows their progress, and provides feedback after resolution.
- **Coordinator** reviews reports, manages issue priority and assignments, and monitors operational progress.
- **Technician** views assigned work orders, updates repair progress, and submits completion information and evidence.

All roles use the same frontend entry point. The authenticated role determines which dashboard and operations are available.

### 2. Frontend layer: React + Vite

The React application provides the user interface and role-specific dashboards. The authentication screens handle login, registration, and OTP verification. The reporter, coordinator, and technician dashboards provide role-specific workflows.

`API Service - Axios` is the frontend boundary for backend communication. It sends dashboard and authentication requests to the REST API and carries the authentication token for protected requests.

### 3. Backend layer: Spring Boot REST API

The backend exposes REST endpoints through controllers. `Spring Security + JWT Filter` processes incoming requests, validates JWT-based authentication, and protects controller operations before they reach application services.

The controllers group endpoints by business capability:

| Controller | Responsibility |
| --- | --- |
| Auth Controller | Registration, login, OTP-related authentication flows, and token issuance. |
| Water Issue Controller | Creating and managing water issue reports. |
| Work Order Controller | Managing work orders and repair assignments. |
| Coordinator Controller | Coordinator operations such as validation, prioritization, and assignment. |
| Technician Controller | Technician operations for assigned jobs and repair updates. |
| Feedback Controller | Capturing and retrieving issue feedback. |
| Dashboard Controller | Supplying dashboard metrics and operational summaries. |

Controllers delegate business rules to services instead of accessing storage directly.

### 4. Service layer

The service layer contains the application and business logic:

| Service | Responsibility |
| --- | --- |
| Auth Service | Coordinates account registration, authentication, and user identity operations. |
| OTP Service | Creates and validates one-time passwords used during authentication flows. |
| JWT Service | Creates and validates JSON Web Tokens. |
| Water Issue Service | Handles issue creation, validation, status management, and issue-related rules. |
| Work Order Service | Creates, assigns, and updates technician work orders. |
| Issue Event Service | Records issue status changes and the issue activity history. |
| Media Service | Handles issue images and repair evidence references. |
| Feedback Service | Stores and retrieves reporter feedback. |
| Dashboard Service | Builds dashboard summaries from issue and work order data. |
| Notification Service | Provides the application boundary for notifications. |

Services may coordinate other services when one operation spans multiple capabilities. For example, issue and work order updates can create issue events, while authentication can use both OTP and JWT services.

### 5. Repository layer: Spring Data JPA

Repositories provide persistence access for the domain records. They isolate the service layer from SQL and database implementation details.

| Repository | Persisted data |
| --- | --- |
| User Repository | User accounts and role information. |
| Water Issue Repository | Reported water issues. |
| Work Order Repository | Technician assignments and work order state. |
| Issue Event Repository | Issue status transitions and activity history. |
| Issue Media Repository | Metadata and references for uploaded issue media. |
| Resolution Repository | Repair resolution records. |
| Feedback Repository | Reporter feedback. |

The dashboard service reads issue and work order data through the corresponding repositories so its summaries use the same persisted source as operational workflows.

### 6. Storage layer

- **MySQL Database** stores users, issues, work orders, issue events, media metadata, resolutions, and feedback.
- **Image / Evidence Storage** stores uploaded issue images and repair evidence files. The media service manages references to these files.
- **Email Service - OTP** delivers one-time passwords used by the authentication flow.

## Main request flows

### Authentication

1. A user opens the login or registration interface.
2. The frontend sends the request through the Axios API service.
3. The security boundary routes authentication requests to the Auth Controller.
4. Auth Service coordinates account operations, OTP verification, and JWT creation through the OTP and JWT services.
5. OTP Service sends verification messages through the email service.
6. User data is persisted through the User Repository in MySQL.

### Issue reporting and tracking

1. A reporter submits an issue from the Reporter Dashboard.
2. The request passes through the JWT filter and reaches the Water Issue Controller.
3. Water Issue Service stores the issue through the Water Issue Repository.
4. Issue Event Service records the issue history, and Media Service stores any image references and uploads.
5. The reporter later reads issue progress through the same API boundary.

### Coordination and repair

1. A coordinator reviews issues through the Coordinator Dashboard.
2. Coordinator operations use the Water Issue and Work Order services to validate, prioritize, and assign work.
3. Work Order Service persists assignments and resolution information through the relevant repositories.
4. A technician receives assigned work through the Technician Dashboard and updates the work order.
5. Issue Event Service records the resulting status changes so the issue timeline remains available to the application.

### Feedback and dashboards

Feedback requests reach the Feedback Controller and Feedback Service, which persist feedback through the Feedback Repository. Dashboard requests reach the Dashboard Controller and Dashboard Service, which read issue and work order data to produce role-specific summaries.

## Architectural boundaries

The diagram defines these dependency directions:

```text
Users -> React UI -> Axios API service -> Security/filter -> Controllers
Controllers -> Services -> Spring Data JPA repositories -> MySQL
Media Service -> Image/evidence storage
OTP Service -> Email service
```

This separation keeps HTTP handling, business rules, persistence, and external storage concerns in distinct layers. Authentication and authorization are enforced at the backend boundary, while each service remains responsible for the business rules of its own capability.
