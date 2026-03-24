# Architecture Overview

**Visual guide to how SharePoint sync works.**

## System Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                     SharePoint ↔ Obsidian Sync                  │
└─────────────────────────────────────────────────────────────────┘

┌──────────────────┐                              ┌──────────────────┐
│   SharePoint     │                              │    Obsidian      │
│   Online List    │                              │  Markdown File   │
│                  │                              │                  │
│ ┌──────────────┐ │                              │ # Team Projects  │
│ │ Title Status │ │                              │                  │
│ │ ════════════ │ │                              │ | Title | Status|│
│ │ Project A    │ │                              │ | ═════ | ═════ |│
│ │ Project B    │ │                              │ | Proj A| Active|│
│ │ Project C    │ │                              │ | Proj D| Done  |│
│ └──────────────┘ │                              │                  │
└────────┬─────────┘                              └────────┬─────────┘
         │                                                 │
         │                                                 │
    ┌────▼─────────────────────────────────────────────▼────┐
    │                                                        │
    │              Sync Engine (sync-api.js)                │
    │                                                        │
    │  ┌──────────────────────────────────────────────┐    │
    │  │ 1. Fetch from SharePoint (Graph API)         │    │
    │  │ 2. Read from Obsidian (parse markdown)       │    │
    │  │ 3. Compare (normalize titles)                │    │
    │  │ 4. Show diff (only in SP, only in Obsidian)  │    │
    │  │ 5. Sync both directions                      │    │
    │  │ 6. Log results                               │    │
    │  └──────────────────────────────────────────────┘    │
    │                                                        │
    └────────────────────────────────────────────────────────┘
```

## Data Flow

### Method 1: Graph API

```
┌─────────────┐
│ User runs:  │
│ ./sync.sh   │
│    api      │
└──────┬──────┘
       │
       ▼
┌──────────────────────────────────────────┐
│ sync-api.js (Node.js)                    │
│                                          │
│ ┌────────────────────────────────────┐  │
│ │ 1. Authenticate with Azure AD      │  │
│ │    → Get access token              │  │
│ └────────────────────────────────────┘  │
│           │                              │
│           ▼                              │
│ ┌────────────────────────────────────┐  │
│ │ 2. Call Microsoft Graph API        │  │
│ │    GET /sites/{id}/lists/{id}/items│ │
│ │    → Fetch SharePoint projects     │  │
│ └────────────────────────────────────┘  │
│           │                              │
│           ▼                              │
│ ┌────────────────────────────────────┐  │
│ │ 3. Read Obsidian markdown          │  │
│ │    → Parse table or list format    │  │
│ └────────────────────────────────────┘  │
│           │                              │
│           ▼                              │
│ ┌────────────────────────────────────┐  │
│ │ 4. Compare projects                │  │
│ │    → Normalize titles              │  │
│ │    → Find differences              │  │
│ └────────────────────────────────────┘  │
│           │                              │
│           ▼                              │
│ ┌────────────────────────────────────┐  │
│ │ 5. Show diff to user               │  │
│ │    • Only in SharePoint: X         │  │
│ │    • Only in Obsidian: Y           │  │
│ │    • In both: Z                    │  │
│ └────────────────────────────────────┘  │
│           │                              │
│           ▼                              │
│ ┌────────────────────────────────────┐  │
│ │ 6. Sync (if confirmed)             │  │
│ │    → Add SP projects to Obsidian   │  │
│ │    → Add Obsidian projects to SP   │  │
│ └────────────────────────────────────┘  │
│           │                              │
│           ▼                              │
│ ┌────────────────────────────────────┐  │
│ │ 7. Log results                     │  │
│ │    → logs/sync-api.log             │  │
│ └────────────────────────────────────┘  │
└──────────────────────────────────────────┘
```

### Method 2: CLI/CSV

```
┌─────────────┐
│ User runs:  │
│ ./sync.sh   │
│    csv      │
└──────┬──────┘
       │
       ▼
┌──────────────────────────────────────────┐
│ sharepoint-sync-csv.sh (Bash)            │
│                                          │
│ ┌────────────────────────────────────┐  │
│ │ 1. Check m365 CLI installed        │  │
│ │    → Auto-install if missing       │  │
│ └────────────────────────────────────┘  │
│           │                              │
│           ▼                              │
│ ┌────────────────────────────────────┐  │
│ │ 2. Login to m365 (if needed)       │  │
│ │    → Interactive auth              │  │
│ └────────────────────────────────────┘  │
│           │                              │
│           ▼                              │
│ ┌────────────────────────────────────┐  │
│ │ 3. Export SharePoint to CSV        │  │
│ │    m365 spo list item list         │  │
│ │    → tmp/sharepoint-export.csv     │  │
│ └────────────────────────────────────┘  │
│           │                              │
│           ▼                              │
│ ┌────────────────────────────────────┐  │
│ │ 4. Parse Obsidian to CSV           │  │
│ │    parse-obsidian.js               │  │
│ │    → tmp/obsidian-export.csv       │  │
│ └────────────────────────────────────┘  │
│           │                              │
│           ▼                              │
│ ┌────────────────────────────────────┐  │
│ │ 5. Compare CSVs                    │  │
│ │    compare-csv.js                  │  │
│ │    → tmp/to-obsidian.csv           │  │
│ │    → tmp/to-sharepoint.csv         │  │
│ └────────────────────────────────────┘  │
│           │                              │
│           ▼                              │
│ ┌────────────────────────────────────┐  │
│ │ 6. Sync to both sides              │  │
│ │    → sync-to-obsidian.js           │  │
│ │    → m365 spo list item add        │  │
│ └────────────────────────────────────┘  │
│           │                              │
│           ▼                              │
│ ┌────────────────────────────────────┐  │
│ │ 7. Log results                     │  │
│ │    → logs/sync-csv.log             │  │
│ └────────────────────────────────────┘  │
└──────────────────────────────────────────┘
```

## File Organization

```
sharepoint-sync/
│
├── 📄 Entry Points
│   ├── sync.sh                    # Unified CLI wrapper
│   ├── START-HERE.md              # First file to read
│   └── .env                       # Configuration (user creates)
│
├── 📚 Documentation (42KB total)
│   ├── QUICKSTART.md              # 5-minute setup guide
│   ├── README.md                  # Full documentation
│   ├── SETUP-AZURE.md             # Azure AD setup
│   ├── CHECKLIST.md               # Step-by-step checklist
│   ├── CRON-EXAMPLES.md           # Automation examples
│   ├── SUMMARY.md                 # Build summary
│   └── ARCHITECTURE.md            # This file
│
├── 🔧 Core Scripts
│   ├── scripts/sync-api.js        # Graph API sync (Node.js)
│   ├── scripts/sharepoint-sync-csv.sh  # CLI/CSV sync (Bash)
│   ├── scripts/parse-obsidian.js  # Markdown → CSV parser
│   ├── scripts/compare-csv.js     # CSV comparison
│   └── scripts/sync-to-obsidian.js # CSV → Markdown writer
│
├── 🧪 Testing
│   └── tests/test-sync.js         # Mock data tests
│
├── 📊 Runtime Files (created automatically)
│   ├── logs/
│   │   ├── sync-api.log           # Graph API logs
│   │   ├── sync-csv.log           # CLI/CSV logs
│   │   └── cron.log               # Cron job logs
│   │
│   └── tmp/
│       ├── sharepoint-export.csv
│       ├── obsidian-export.csv
│       ├── to-obsidian.csv
│       └── to-sharepoint.csv
│
└── ⚙️ Config
    ├── package.json               # Node.js dependencies
    ├── .env.example               # Config template
    └── .gitignore                 # Security
```

## Authentication Flow

### Graph API Method

```
┌──────────────┐
│ sync-api.js  │
└──────┬───────┘
       │
       │ 1. Load credentials from .env
       ▼
┌──────────────────────────────────────┐
│ Azure AD Token Endpoint              │
│                                      │
│ POST /oauth2/v2.0/token              │
│ Body:                                │
│   grant_type: client_credentials     │
│   client_id: xxx                     │
│   client_secret: xxx                 │
│   scope: https://graph.microsoft.com │
└──────┬───────────────────────────────┘
       │
       │ 2. Returns access token
       ▼
┌──────────────────────────────────────┐
│ Microsoft Graph API                  │
│                                      │
│ GET /sites/{id}/lists/{id}/items    │
│ Header:                              │
│   Authorization: Bearer {token}      │
└──────┬───────────────────────────────┘
       │
       │ 3. Returns SharePoint data
       ▼
┌──────────────┐
│ sync-api.js  │
│ (processes)  │
└──────────────┘
```

### CLI Method

```
┌───────────────────┐
│ m365 login        │
└────────┬──────────┘
         │
         │ 1. Opens browser for interactive auth
         ▼
┌──────────────────────────────────────┐
│ Microsoft 365 Login Page             │
│                                      │
│ User enters credentials              │
│ (your work email/password)           │
└──────┬───────────────────────────────┘
       │
       │ 2. Token stored in m365 CLI config
       ▼
┌──────────────────────────────────────┐
│ m365 spo list item list              │
│                                      │
│ Uses stored token automatically      │
└──────┬───────────────────────────────┘
       │
       │ 3. Returns CSV data
       ▼
┌──────────────────┐
│ Bash script      │
│ (processes CSV)  │
└──────────────────┘
```

## Comparison Algorithm

```
┌─────────────────────┐        ┌─────────────────────┐
│ SharePoint Projects │        │ Obsidian Projects   │
│                     │        │                     │
│ - Project A         │        │ - Project A         │
│ - Project B         │        │ - Project D         │
│ - Project C         │        │ - Project E         │
└──────────┬──────────┘        └──────────┬──────────┘
           │                              │
           │ 1. Normalize titles          │
           │    (lowercase, trim)         │
           │                              │
           ▼                              ▼
      ┌─────────┐                    ┌─────────┐
      │ Map by  │                    │ Map by  │
      │  title  │                    │  title  │
      └────┬────┘                    └────┬────┘
           │                              │
           └───────────┬──────────────────┘
                       │
                       ▼
           ┌───────────────────────┐
           │ Compare Maps          │
           │                       │
           │ ┌───────────────────┐ │
           │ │ Only in SP:       │ │
           │ │  - Project B      │ │
           │ │  - Project C      │ │
           │ └───────────────────┘ │
           │                       │
           │ ┌───────────────────┐ │
           │ │ Only in Obsidian: │ │
           │ │  - Project D      │ │
           │ │  - Project E      │ │
           │ └───────────────────┘ │
           │                       │
           │ ┌───────────────────┐ │
           │ │ In both:          │ │
           │ │  - Project A      │ │
           │ └───────────────────┘ │
           └───────────────────────┘
```

## Sync Operations

### SharePoint → Obsidian

```
Projects only in SharePoint
         │
         ▼
┌────────────────────────┐
│ 1. Read Obsidian file  │
│    (existing content)  │
└────────┬───────────────┘
         │
         ▼
┌────────────────────────┐
│ 2. Append new rows     │
│    to markdown table   │
└────────┬───────────────┘
         │
         ▼
┌────────────────────────┐
│ 3. Update timestamp    │
│    > Last sync: ...    │
└────────┬───────────────┘
         │
         ▼
┌────────────────────────┐
│ 4. Write to file       │
│    (preserves format)  │
└────────────────────────┘
```

### Obsidian → SharePoint

```
Projects only in Obsidian
         │
         ▼
┌────────────────────────┐
│ 1. For each project:   │
└────────┬───────────────┘
         │
         ▼
┌────────────────────────┐
│ 2. POST to Graph API   │
│    /lists/{id}/items   │
│    Body: { fields: {} }│
└────────┬───────────────┘
         │
         ▼
┌────────────────────────┐
│ 3. Log result          │
│    ✅ Added: Project X │
└────────────────────────┘
```

## Error Handling

```
┌─────────────────┐
│ Any operation   │
└────────┬────────┘
         │
         ▼
    ┌────────┐
    │ Error? │
    └───┬────┘
        │
        ├─── No ──→ Continue
        │
        └─── Yes ──→ ┌──────────────────────┐
                     │ 1. Log error         │
                     │    → logs/sync.log   │
                     └──────┬───────────────┘
                            │
                            ▼
                     ┌──────────────────────┐
                     │ 2. Show user-friendly│
                     │    error message     │
                     └──────┬───────────────┘
                            │
                            ▼
                     ┌──────────────────────┐
                     │ 3. Continue with     │
                     │    next item (if any)│
                     └──────────────────────┘
```

## Security Model

```
┌─────────────────────────────────────────┐
│ Credentials (in .env)                   │
│                                         │
│ • Azure AD credentials (Graph API)      │
│ • SharePoint URLs                       │
│ • Obsidian paths                        │
│                                         │
│ 🔒 Protected by:                        │
│   - .gitignore (never committed)        │
│   - File permissions (user only)        │
│   - Never logged or exposed             │
└─────────────────────────────────────────┘
           │
           ▼
┌─────────────────────────────────────────┐
│ Azure AD Token                          │
│                                         │
│ • Short-lived (1 hour)                  │
│ • Scoped to specific permissions        │
│ • Auto-refreshed as needed              │
│                                         │
│ 🔒 Protected by:                        │
│   - In-memory only                      │
│   - HTTPS transport                     │
│   - Never logged                        │
└─────────────────────────────────────────┘
```

## Performance Characteristics

| Operation | Time | API Calls | Notes |
|-----------|------|-----------|-------|
| Fetch SharePoint (API) | ~1-2s | 1-2 | Depends on list size |
| Fetch SharePoint (CLI) | ~2-5s | 1 | CSV export |
| Read Obsidian | <0.1s | 0 | Local file read |
| Compare | <0.1s | 0 | In-memory operation |
| Sync to SharePoint | ~0.5s/item | 1/item | Batch possible |
| Sync to Obsidian | <0.1s | 0 | Single file write |

**Total sync time:** 2-10 seconds for typical use (10-50 projects)

## Automation Architecture

```
┌─────────────────────┐
│ Cron Job            │
│                     │
│ Schedule: 0 9 * * * │  (Daily at 9 AM)
└──────────┬──────────┘
           │
           ▼
┌─────────────────────────────────────┐
│ ./sync.sh api --auto                │
│                                     │
│ Flags:                              │
│   --auto: Skip confirmation         │
│   (optional: --dry-run)             │
└──────────┬──────────────────────────┘
           │
           ▼
┌─────────────────────────────────────┐
│ sync-api.js                         │
│                                     │
│ 1. Runs unattended                  │
│ 2. Syncs automatically              │
│ 3. Logs to file                     │
│ 4. Exits with status code           │
└──────────┬──────────────────────────┘
           │
           ▼
┌─────────────────────────────────────┐
│ Logs                                │
│                                     │
│ • logs/sync-api.log (operations)    │
│ • logs/cron.log (cron output)       │
│                                     │
│ Rotation: Keep last 30 days         │
└─────────────────────────────────────┘
```

---

**This architecture delivers:**
- ✅ Reliable bi-directional sync
- ✅ Flexible schema handling
- ✅ Secure credential management
- ✅ Production-ready error handling
- ✅ Minimal performance overhead
- ✅ Easy automation

**Built for scale, designed for simplicity.** 🚀
