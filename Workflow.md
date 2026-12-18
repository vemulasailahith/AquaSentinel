# AquaSentinel: ER Diagram, Project Workflow, and Use Cases

Implementation status and original-specification requirements are tracked in [SPECIFICATION_AUDIT.md](SPECIFICATION_AUDIT.md). Design flows below do not establish that notifications, media, reopening, or analytics have been implemented.

## 1. Project overview

AquaSentinel is a water-loss reporting and response platform that connects community reports with service coordination and field repairs. Residents report leaking taps, damaged pipes, overflowing tanks, and other visible water wastage. Coordinators validate reports, identify duplicates, set priorities, and assign technicians. Technicians inspect assigned issues, record repair progress, and submit resolution evidence. Reporters can track progress and provide feedback.

This document explains the supplied ER and workflow diagrams and adds a use case diagram. It also uses the AquaSentinel project brief, especially its functional requirements and database design. Proposed corrections and additions are identified explicitly; the diagrams describe a design, not an already implemented application.

### 1.1 Actors and responsibilities

| Actor | Main responsibilities |
| --- | --- |
| Reporter | Register, verify email, sign in, submit water-loss reports, track personal reports, view notifications and history, and submit feedback. |
| Service coordinator | Review and validate reports, link duplicates, set priority, assign technicians and due dates, monitor progress, view analytics, and export reports. |
| Field technician | View assigned work, accept a work order, inspect the issue, update repair progress, and submit repair notes and evidence. |

Email verification using an OTP comes from the supplied workflow. Dashboard access must follow the authenticated user's authorized role. The role selection shown in the original flowchart should act as routing, not as permission to choose a more privileged role.

## 2. Entity relationship diagram

### 2.1 ER diagram

The diagram below preserves the seven supplied entities and their attributes. It adds the missing relationship for `ISSUE_EVENT.actor_id`, marks the foreign keys that need uniqueness for the specified one-to-one relationships, and removes the inconsistent direct relationship from `RESOLUTION` to `WATER_ISSUE`.

```mermaid
erDiagram
    USER ||--o{ WATER_ISSUE : reports
    USER ||--o{ WORK_ORDER : assigned_technician
    USER ||--o{ WORK_ORDER : assigned_by
    USER ||--o{ ISSUE_EVENT : performs
    USER ||--o{ FEEDBACK : submits
    WATER_ISSUE ||--o{ ISSUE_MEDIA : contains
    WATER_ISSUE ||--o{ ISSUE_EVENT : tracks
    WATER_ISSUE ||--o| WORK_ORDER : has
    WATER_ISSUE ||--o{ FEEDBACK : receives
    WORK_ORDER ||--o| RESOLUTION : produces

    USER {
        bigint id PK
        string name
        string email UK
        string password_hash
        string role
    }

    WATER_ISSUE {
        bigint id PK
        bigint reporter_id FK
        string category
        string description
        decimal latitude
        decimal longitude
        string address
        string priority
        string status
        datetime observed_at
    }

    ISSUE_MEDIA {
        bigint id PK
        bigint issue_id FK
        string file_url
        string media_type
        datetime uploaded_at
    }

    WORK_ORDER {
        bigint id PK
        bigint issue_id FK, UK
        bigint technician_id FK
        bigint assigned_by FK
        datetime due_at
        string status
    }

    ISSUE_EVENT {
        bigint id PK
        bigint issue_id FK
        bigint actor_id FK
        string old_status
        string new_status
        string note
        datetime created_at
    }

    RESOLUTION {
        bigint id PK
        bigint work_order_id FK, UK
        string repair_notes
        datetime resolved_at
        string evidence_url
    }

    FEEDBACK {
        bigint id PK
        bigint issue_id FK
        bigint reporter_id FK
        int rating
        string comment
    }
```

**Notation:** `PK` means primary key, `FK` means foreign key, and `UK` means unique key. `||` means exactly one, `o{` means zero or many, and `o|` means zero or one. Attribute types are conceptual; database column lengths, decimal precision, and enum values must be chosen during implementation.

### 2.2 Entity descriptions

| Entity | Purpose | Attribute meanings |
| --- | --- | --- |
| `USER` | Stores accounts for all three roles. | `id`: account identifier; `name`: display name; `email`: unique sign-in address; `password_hash`: securely hashed password; `role`: reporter, coordinator, or technician. |
| `WATER_ISSUE` | Represents a reported water-loss problem and its current public status. | `id`: issue identifier; `reporter_id`: submitting user; `category`: issue type; `description`: reported details; `latitude`, `longitude`: map coordinates; `address`: readable location; `priority`: coordinator-controlled urgency; `status`: current issue state; `observed_at`: when the reporter noticed the problem. |
| `ISSUE_MEDIA` | Stores references to media associated with an issue. | `id`: media identifier; `issue_id`: related issue; `file_url`: stored file reference; `media_type`: file classification; `uploaded_at`: upload time. An issue may have no photos or several attachments. |
| `WORK_ORDER` | Separates field work and assignment from the citizen's report. | `id`: job identifier; `issue_id`: related issue; `technician_id`: assigned technician; `assigned_by`: assigning coordinator; `due_at`: target completion date/time; `status`: field-work state. |
| `ISSUE_EVENT` | Preserves the issue's chronological audit trail. | `id`: event identifier; `issue_id`: related issue; `actor_id`: user responsible for the action; `old_status`, `new_status`: transition details; `note`: explanation or activity detail; `created_at`: event time. A non-status event may retain the same old and new status. |
| `RESOLUTION` | Records completion of a work order. | `id`: resolution identifier; `work_order_id`: completed work order; `repair_notes`: work performed; `resolved_at`: completion time; `evidence_url`: supporting repair evidence reference. |
| `FEEDBACK` | Captures a reporter's evaluation of the completed response. | `id`: feedback identifier; `issue_id`: evaluated issue; `reporter_id`: submitting reporter; `rating`: numeric score; `comment`: written feedback. The rating scale is a business rule to define. |

### 2.3 Relationships and cardinalities

| Relationship | Cardinality | Meaning |
| --- | --- | --- |
| User reports water issues | One to zero or many | Each issue belongs to exactly one reporter; a user may submit multiple issues. |
| User is assigned work orders | One to zero or many | Each work order has one assigned technician; a technician may receive multiple jobs. |
| User assigns work orders | One to zero or many | Each work order records one assigning coordinator; a coordinator may assign multiple jobs. |
| User performs issue events | One to zero or many | Each event records its acting user under the supplied model. |
| Water issue contains media | One to zero or many | Each media record belongs to one issue; attachments are optional. |
| Water issue tracks events | One to zero or many | Each event belongs to one issue. Normal operation should create an initial submission event even though the ER cardinality permits zero. |
| Water issue has a work order | One to zero or one | An unassigned issue has no work order; this baseline permits at most one work order per issue. |
| Work order produces a resolution | One to zero or one | A pending work order has no resolution; a completed one has at most one resolution record. |
| Water issue receives feedback | One to zero or many | Each feedback record refers to one issue. |
| User submits feedback | One to zero or many | Each feedback record has one submitting user. |

`WORK_ORDER.technician_id`, `WORK_ORDER.assigned_by`, `WATER_ISSUE.reporter_id`, `ISSUE_EVENT.actor_id`, and `FEEDBACK.reporter_id` all reference `USER.id`. Foreign keys establish account existence; service-layer authorization must also enforce the required role and record ownership.

### 2.4 Resolution and status updates

The supplied line `RESOLUTION ||--o{ WATER_ISSUE : Updates_Status` implies that a resolution owns many issues and that every issue has a resolution. The supplied attributes do not support that relationship, and unresolved reports must be allowed to exist.

The existing foreign keys already identify the affected issue:

`RESOLUTION.work_order_id -> WORK_ORDER.id -> WORK_ORDER.issue_id -> WATER_ISSUE.id`

Resolving work is a business operation. In one database transaction, the backend validates the technician and required completion data, creates the resolution, updates the work-order and issue statuses to `RESOLVED`, and appends an `ISSUE_EVENT`. Notifications follow a successful commit. A direct resolution-to-issue foreign key is unnecessary for this baseline model.

### 2.5 Constraints and design additions

The following details are needed to support the full workflow but are not all present in the supplied attributes:

| Area | Required rule or proposed addition |
| --- | --- |
| One-to-one relationships | Add unique constraints on `WORK_ORDER.issue_id` and `RESOLUTION.work_order_id`. A foreign key alone would permit multiple child records. |
| Duplicate reports | Add nullable `WATER_ISSUE.duplicate_of_issue_id` referencing `WATER_ISSUE.id`, or a separate duplicate-link table. Preserve each original report and its reporter, prevent self-links and cycles, and route duplicate reporters to the canonical issue's progress. |
| Registration and OTP | Add an email-verification flag/timestamp and a verification-token store containing a protected OTP representation, expiry, and attempt controls. These are additions to the seven-entity baseline. |
| Notifications | Add a notification store with recipient, issue, message, creation time, and read/delivery state if persistent alerts are required. The baseline has no notification entity. |
| Reopening | Add `reopen_count`, retain the existing event history, and define who may reopen an issue. Multiple repair attempts require either resolution revisions/history or a documented change to the one-work-order/one-resolution model. |
| Audit timestamps | Add `created_at` and `updated_at` where needed. `observed_at` describes the reported observation, not the submission time. Submission and assignment timestamps are needed for response metrics. |
| Location and status | Validate a supported category and valid location, including latitude from -90 to 90 and longitude from -180 to 180. Use controlled values for roles, priorities, and statuses. |
| Feedback | Enforce eligibility and ownership server-side. The ERD permits multiple feedback records; add a unique constraint on `(issue_id, reporter_id)` if the chosen policy allows one response per reporter per issue. |
| Resolution evidence | Require repair notes, completion time, and completion evidence before resolution. The brief calls an after-photo optional while requiring completion evidence; define acceptable evidence explicitly rather than requiring a photo in every case. |

These additions are documented separately so the ER diagram remains recognizable as the supplied seven-entity model.

## 3. Project workflow

### 3.1 Workflow diagram

Solid arrows show navigation or decisions within a role's workflow. Dotted arrows show handoffs or system updates between workflows. The activity views can be revisited; viewing analytics does not require a repair to finish first.

```mermaid
flowchart TD
    A([Start]) --> B{Existing user?}
    B -- No --> REG[Register account]
    REG --> OTP[Verify email using OTP]
    OTP --> V{Verified?}
    V -- No --> RETRY[Retry or resend OTP]
    RETRY --> OTP
    V -- Yes --> LOGIN[Log in]
    B -- Yes --> LOGIN
    LOGIN --> AUTH{Valid credentials and verified account?}
    AUTH -- No --> ERR[Display sign-in error or verification guidance]
    ERR --> LOGIN
    AUTH -- Yes --> ROLE{Route by authorized role}

    subgraph Reporter [REPORTER]
        direction TB
        R1[Start water-loss report] --> R2[Enter category, description, location and observed time]
        R2 --> R3[Optionally upload issue photos]
        R3 --> R4[Validate and submit report]
        R4 --> R5[Track issue status]
        R5 --> R6[View notifications and issue history]
        R6 --> R7{Issue resolved?}
        R7 -- No --> R5
        R7 -- Yes --> R8[Optionally submit feedback]
    end

    subgraph Coordinator [SERVICE COORDINATOR]
        direction TB
        C1[View and filter reports] --> C2[Validate report]
        C2 --> CV{Valid report?}
        CV -- No --> CX[Record validation problem and request clarification]
        CX --> C2
        CV -- Yes --> C3{Duplicate?}
        C3 -- Yes --> C4[Link to canonical issue and preserve reporter context]
        C4 --> C7[Monitor issue progress]
        C3 -- No --> C5[Set priority]
        C5 --> C6[Assign technician and due date]
        C6 --> C7
        C1 --> C8[View analytics]
        C8 --> C9[Export filtered reports]
    end

    subgraph Technician [FIELD TECHNICIAN]
        direction TB
        T1[View assigned jobs] --> T2[Accept work order]
        T2 --> T3[Inspect issue]
        T3 --> T4[Set status to IN_PROGRESS and record updates]
        T4 --> T5[Perform repair]
        T5 --> T6[Submit repair notes, completion time and evidence]
        T6 --> CHECK{Completion requirements met?}
        CHECK -- No --> T6
        CHECK -- Yes --> T7[Resolve work order and issue; append history]
    end

    ROLE -- Reporter --> R1
    ROLE -- Coordinator --> C1
    ROLE -- Technician --> T1
    R4 -. New report .-> C1
    C6 -. Assignment .-> T1
    T4 -. Status change .-> N[Notify affected reporters]
    T7 -. Resolution .-> N
    N -. Notification .-> R5
    T7 -. Updated progress .-> C7
    R8 --> Z([End session or return to dashboard])
    C7 --> Z
    C9 --> Z
    T7 --> Z
```

The clarification loop is a proposed handling path for invalid or incomplete reports; the supplied workflow does not define a rejection or clarification status. Email verification, clarification, and notification persistence require the additions described in Section 2.5.

### 3.2 Registration and authentication

1. A new user creates an account and verifies their email using an OTP. An unsuccessful verification allows retry or resend subject to expiry and attempt limits.
2. An existing user signs in. The backend checks credentials and verification state before granting access.
3. The application opens the dashboard permitted by the stored role. Any role switch is limited to roles actually granted to the account.

Public registration should create reporter accounts by default. Coordinator and technician access should be provisioned through a controlled process. This is a recommended authorization policy, rather than an extra public registration option.

### 3.3 Reporter workflow

The reporter enters a category, description, map location or address, and observation time, with optional photos. After validation, the backend creates the `WATER_ISSUE`, any `ISSUE_MEDIA`, and its initial `ISSUE_EVENT`. The reporter then follows the issue timeline and status notifications. After resolution, the reporter may submit a rating and comment stored in `FEEDBACK`.

If a report is linked as a duplicate, its original ownership and history remain available. The reporter should see the canonical issue's repair progress rather than an abandoned duplicate record.

### 3.4 Service coordinator workflow

The coordinator reviews incoming reports, checks completeness and location, and determines whether an existing issue covers the same problem. A duplicate is linked to the canonical issue; a new issue receives a priority and a technician assignment with a target date. The coordinator monitors progress and can independently view analytics and export filtered reports.

Duplicate linking should avoid automatically creating a second repair job. Reassignment should preserve an audit event even if the baseline stores only the current technician in `WORK_ORDER`.

### 3.5 Field technician workflow

The technician opens the assigned work queue, accepts a work order, inspects the problem, and records repair progress. The brief specifies the field statuses `ACCEPTED`, `INSPECTING`, `IN_PROGRESS`, and `RESOLVED`. Completion requires repair notes, a completion timestamp, and acceptable evidence. The backend checks that the technician is still assigned before accepting each update.

Resolution updates the work order, related issue, and issue history together. Reporters receive status notifications, and the coordinator sees the updated progress.

### 3.6 Suggested lifecycle

| Stage | Issue status | Work-order status | Main action |
| --- | --- | --- | --- |
| Report submitted | `OPEN` | No work order | Reporter submits valid issue details. |
| Technician assigned | `ASSIGNED` | `ASSIGNED` | Coordinator assigns a technician and due date. |
| Work accepted | `ACCEPTED` | `ACCEPTED` | Assigned technician accepts the job. |
| Inspection | `INSPECTING` | `INSPECTING` | Technician inspects the problem. |
| Repair underway | `IN_PROGRESS` | `IN_PROGRESS` | Technician records active repair work. |
| Repair completed | `RESOLVED` | `RESOLVED` | Backend accepts completion data and records resolution. |
| Duplicate identified | `DUPLICATE` | No new work order | Coordinator links the report to its canonical issue. |
| Issue reopened | `REOPENED` | Determined by reopening policy | An authorized user records the reason, preserves history, and increments the reopen counter. |

This table proposes a complete vocabulary around the four field-work statuses specified in the brief. The extra values and allowed transitions must be finalized before implementation. Keeping issue and work-order states consistent is a backend responsibility. Feedback is a separate activity and does not automatically create a new issue status.

## 4. Use case diagram

### 4.1 Diagram

This diagram uses Mermaid flowchart syntax to show use case concepts: actors outside the system boundary and oval use cases inside it. Actor connections indicate access, not execution order. `include` identifies required behavior within a use case; `extend` identifies conditional behavior. Login is a precondition for protected actions rather than a repeated step included in every action.

```mermaid
flowchart LR
    R["Actor: Reporter"]
    C["Actor: Service coordinator"]
    T["Actor: Field technician"]

    subgraph SYS [AquaSentinel system]
        direction TB
        U1([Register account])
        U2([Verify email using OTP])
        U3([Log in])
        U4([Submit water-loss report])
        U5([Attach issue photos])
        U6([Track status, notifications and history])
        U7([Submit feedback])
        U8([Review and validate reports])
        U9([Link duplicate report])
        U10([Set priority])
        U11([Assign technician and due date])
        U12([Monitor progress])
        U13([View analytics])
        U14([Export reports])
        U15([View assigned jobs])
        U16([Accept work order])
        U17([Record inspection and repair progress])
        U18([Resolve issue])
        U19([Record notes, completion time and evidence])
        U20([Update statuses and append issue history])
        U21([Send status notification])
    end

    R --- U1
    R --- U3
    R --- U4
    R --- U6
    R --- U7
    C --- U3
    C --- U8
    C --- U10
    C --- U11
    C --- U12
    C --- U13
    C --- U14
    T --- U3
    T --- U15
    T --- U16
    T --- U17
    T --- U18

    U1 -. include .-> U2
    U5 -. "extend: optional attachment" .-> U4
    U9 -. "extend: duplicate found" .-> U8
    U18 -. include .-> U19
    U18 -. include .-> U20
    U18 -. include .-> U21
```

Photo attachment is optional during reporting. Duplicate linking is available to the coordinator when validation identifies a duplicate. Resolution always requires completion details, status/history updates, and a notification trigger; actual delivery can be asynchronous and retried.

### 4.2 Main use case descriptions

| Use case | Actor | Preconditions | Successful outcome |
| --- | --- | --- | --- |
| Register and verify account | Reporter | Email is not already registered. | Account is created and email ownership is verified using an OTP. |
| Log in | Any registered actor | Valid credentials and verified account. | Authenticated session opens the authorized dashboard. |
| Submit water-loss report | Reporter | Signed in with valid category and location. | Issue, initial history event, and any attachments are stored. |
| Track issue and view notifications | Reporter | Reporter owns the report or is linked through an authorized duplicate report. | Current status, timeline, and available notifications are displayed. |
| Review and validate report | Coordinator | Signed in as coordinator; report exists. | Report is ready for priority/assignment or clarification is requested. |
| Link duplicate | Coordinator | Existing canonical issue is identified. | Original report is retained and linked without losing reporter context. |
| Prioritize and assign work | Coordinator | Valid issue and eligible technician exist. | Priority, technician, assigning coordinator, due date, and audit event are recorded. |
| Accept and update assigned work | Technician | Technician is assigned to the work order. | Acceptance, inspection, or repair progress is recorded through an allowed transition. |
| Resolve issue | Technician | Assigned work is eligible for completion; required notes, time, and evidence are provided. | Resolution is saved, issue/work order are resolved, history is appended, and notification is triggered. |
| Submit feedback | Reporter | Reporter is eligible to review a resolved issue. | Valid rating/comment are stored according to the feedback policy. |
| Monitor, analyze, and export | Coordinator | Authorized access and valid report filters. | Progress, service metrics, and filtered exports are available. |

### 4.3 Exceptions and access rules

- An invalid or expired OTP does not verify the account; retry/resend follows the configured limits.
- Missing location, unsupported category, or invalid coordinates prevents report submission.
- A reporter cannot set priority, assign work, or write a technician's repair status.
- A technician cannot update a work order assigned to another technician.
- A duplicate link must not discard the original report or create a self-reference or cycle.
- Missing completion notes or required evidence prevents resolution and leaves the prior status intact.
- A stale or unsupported status transition is rejected without overwriting a newer update.
- Failed notification delivery should be retried without undoing a successfully committed repair resolution.

## 5. How the diagrams work together

The use case diagram explains **who can do what**. The workflow explains **how reporting, coordination, and repair progress over time**. The ER diagram explains **which records persist those actions and how they relate**.

For example, a resident reporting a leaking public tap creates a `WATER_ISSUE`, optional `ISSUE_MEDIA`, and an initial `ISSUE_EVENT`. A coordinator creates a `WORK_ORDER` for an assigned technician. Progress adds events to the issue timeline. Completion creates a `RESOLUTION` and changes the related statuses. The reporter can then create `FEEDBACK`.

Analytics should use recorded submission, assignment, progress, and resolution events. Distinguish duplicate reports from canonical repair jobs when counting work. Define response time and closure rate consistently, and do not infer litres of water saved from report counts alone.

## 6. References and scope

- User-supplied Mermaid ER diagram and role-based project workflow.
- **3_AquaSentinel_Black_Theme-v4.pdf**, pages 1-2: project overview, actors, business rules, functional scope, and suggested database design; page 3: API behavior and screens; pages 4-5: history, access control, and demonstration scenarios.

The PDF is used as project reference material. Its implementation tasks are not claims that those features have been built. This deliverable documents the design and identifies the decisions needed to make the supplied diagrams consistent.
