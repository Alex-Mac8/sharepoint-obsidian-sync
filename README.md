# SharePoint ↔ Obsidian Sync

**Two fully automated solutions for bi-directional sync between SharePoint lists and Obsidian project tracking.**

## 📦 What's Included

1. **Graph API Solution** (`sync-api.js`) - Direct API access, most reliable
2. **CLI/CSV Solution** (`sharepoint-sync-csv.sh`) - Uses m365 CLI, great for automation

Both solutions:
- ✅ Fully automated (no manual CSV exports!)
- ✅ Bi-directional sync
- ✅ Flexible schema handling
- ✅ Idempotent (safe to run multiple times)
- ✅ Dry-run mode
- ✅ Detailed logging

## 🚀 Quick Start

### Option 1: Graph API (Recommended)

**Pros:** Direct API access, most reliable, better error handling  
**Cons:** Requires Azure AD app registration

```bash
cd /Users/ceci/.openclaw/workspace/sharepoint-sync

# 1. Install dependencies
npm install

# 2. Set up Azure AD app (see Azure Setup below)

# 3. Configure environment
cp .env.example .env
# Edit .env with your credentials

# 4. Run sync
npm run sync-api
```

### Option 2: CLI/CSV

**Pros:** Easier setup, uses existing m365 CLI  
**Cons:** Requires interactive login

```bash
cd /Users/ceci/.openclaw/workspace/sharepoint-sync

# 1. Install dependencies
npm install

# 2. Install m365 CLI (if not already installed)
npm install -g @pnp/cli-microsoft365

# 3. Configure environment
cp .env.example .env
# Edit .env with SharePoint site URL and list name

# 4. Run sync
npm run sync-csv
```

## 🔧 Azure AD App Setup (Graph API)

### Step 1: Register App

1. Go to [Azure Portal](https://portal.azure.com)
2. Navigate to **Azure Active Directory** → **App registrations**
3. Click **New registration**
4. Fill in:
   - **Name:** SharePoint Obsidian Sync
   - **Supported account types:** Accounts in this organizational directory only
   - **Redirect URI:** Leave blank
5. Click **Register**

### Step 2: Get Credentials

1. Copy **Application (client) ID** → `CLIENT_ID` in `.env`
2. Copy **Directory (tenant) ID** → `TENANT_ID` in `.env`
3. Go to **Certificates & secrets** → **New client secret**
4. Description: "Sync script", Expires: 24 months
5. Copy the **Value** (not ID!) → `CLIENT_SECRET` in `.env`

### Step 3: Grant Permissions

1. Go to **API permissions**
2. Click **Add a permission** → **Microsoft Graph** → **Application permissions**
3. Add these permissions:
   - `Sites.Read.All` (read SharePoint sites)
   - `Sites.ReadWrite.All` (write to SharePoint lists)
4. Click **Grant admin consent** (requires admin rights)

### Step 4: Get Site and List IDs

**Option A: Use URLs (easier)**

Just set in `.env`:
```bash
SHAREPOINT_SITE_URL=https://yourtenant.sharepoint.com/sites/YourSite
SHAREPOINT_LIST_NAME=Team Projects
```

The script will auto-resolve IDs.

**Option B: Get IDs manually**

1. **Site ID:**
   ```bash
   # Visit your SharePoint site
   # Go to Site Contents → Site Information
   # Or use Graph Explorer:
   https://developer.microsoft.com/en-us/graph/graph-explorer
   
   # Query:
   GET https://graph.microsoft.com/v1.0/sites/{hostname}:{path}
   ```

2. **List ID:**
   ```bash
   # In Graph Explorer:
   GET https://graph.microsoft.com/v1.0/sites/{site-id}/lists
   
   # Find your list by displayName: "Team Projects"
   ```

## 📝 Configuration

Edit `.env`:

```bash
# ========== Azure AD App (Graph API) ==========
TENANT_ID=xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
CLIENT_ID=xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
CLIENT_SECRET=your-secret-here

# ========== SharePoint Details ==========
# Option 1: Use URLs (script auto-resolves IDs)
SHAREPOINT_SITE_URL=https://yourtenant.sharepoint.com/sites/YourSite
SHAREPOINT_LIST_NAME=Team Projects

# Option 2: Use IDs directly (faster, no resolution)
# SHAREPOINT_SITE_ID=your-site-id
# SHAREPOINT_LIST_ID=your-list-id

# ========== Obsidian Vault ==========
OBSIDIAN_VAULT_PATH=/Users/ceci/Library/Mobile Documents/com~apple~CloudDocs/Personal
OBSIDIAN_PROJECTS_FILE=01 - Projects/Team Projects.md

# ========== Sync Settings ==========
AUTO_SYNC=false        # true = auto-sync without confirmation
DRY_RUN=false          # true = show changes without applying
LOG_LEVEL=info         # debug | info | warn | error
```

## 🔄 Usage

### Manual Sync

```bash
# Graph API method
npm run sync-api

# CLI/CSV method
npm run sync-csv
```

### Dry Run (see changes without applying)

```bash
DRY_RUN=true npm run sync-api
```

### Automated Sync (cron)

Add to crontab:

```bash
# Sync every day at 9 AM
0 9 * * * cd /Users/ceci/.openclaw/workspace/sharepoint-sync && npm run sync-api >> logs/cron.log 2>&1

# Or use CLI method
0 9 * * * cd /Users/ceci/.openclaw/workspace/sharepoint-sync && npm run sync-csv >> logs/cron.log 2>&1
```

## 📊 Obsidian Format Support

The sync scripts handle **two formats**:

### Format 1: Markdown Table (Preferred)

```markdown
# Team Projects

> Last sync: 2026-03-24T04:22:00.000Z

| Title | Status | Owner | Due Date |
| --- | --- | --- | --- |
| Website Redesign | In Progress | Ceci | 2026-04-01 |
| Data Migration | Planning | Team | 2026-05-15 |
```

### Format 2: Task List (Fallback)

```markdown
# Team Projects

- [ ] Website Redesign
- [x] Data Migration (complete)
- [ ] API Integration
```

**Note:** The script auto-detects format and preserves it. If no file exists, it creates a table format.

## 🔍 How It Works

### Graph API Flow

1. **Authenticate** with Azure AD using client credentials
2. **Resolve** site and list IDs (if using URLs)
3. **Fetch** SharePoint list items via Graph API
4. **Parse** Obsidian markdown (table or list)
5. **Compare** using normalized project titles
6. **Show diff:** Projects only in SP, only in Obsidian, or in both
7. **Sync:** 
   - Add SP projects to Obsidian markdown
   - Add Obsidian projects to SharePoint list
8. **Log** all actions

### CLI/CSV Flow

1. **Login** to m365 CLI (interactive first time)
2. **Export** SharePoint list to CSV using `m365 spo list item list`
3. **Parse** Obsidian markdown to CSV
4. **Compare** CSVs using Node.js
5. **Sync:**
   - Add items to Obsidian markdown
   - Add items to SharePoint via `m365 spo list item add`
6. **Log** all actions

## 📂 File Structure

```
sharepoint-sync/
├── package.json              # Node.js dependencies
├── .env.example              # Environment template
├── .env                      # Your credentials (gitignored)
├── README.md                 # This file
├── SETUP-AZURE.md           # Detailed Azure setup guide
├── scripts/
│   ├── sync-api.js           # Graph API sync (Node.js)
│   ├── sharepoint-sync-csv.sh # CLI/CSV sync (Bash)
│   ├── parse-obsidian.js     # Markdown → CSV parser
│   ├── compare-csv.js        # CSV comparison
│   └── sync-to-obsidian.js   # CSV → Markdown sync
├── logs/
│   ├── sync-api.log          # Graph API logs
│   └── sync-csv.log          # CLI/CSV logs
├── tmp/                      # Temporary CSVs
└── tests/
    └── test-sync.js          # Mock data tests
```

## 🧪 Testing

Test with mock data (no real SharePoint/Obsidian changes):

```bash
npm test
```

This creates mock CSVs and tests the comparison logic.

## 🐛 Troubleshooting

### Graph API Issues

**Error: "Invalid client secret"**
- Check `CLIENT_SECRET` in `.env` (use Value, not Secret ID)
- Secret may have expired - create new one in Azure Portal

**Error: "Insufficient privileges"**
- Ensure `Sites.ReadWrite.All` permission is granted
- Click "Grant admin consent" in Azure Portal

**Error: "Resource not found"**
- Check `SHAREPOINT_SITE_URL` and `SHAREPOINT_LIST_NAME`
- Or verify `SHAREPOINT_SITE_ID` and `SHAREPOINT_LIST_ID`

### CLI/CSV Issues

**Error: "m365 command not found"**
```bash
npm install -g @pnp/cli-microsoft365
```

**Error: "Not logged in"**
```bash
m365 login
```

**Error: "List not found"**
- Check `SHAREPOINT_LIST_NAME` matches exactly (case-sensitive)
- Or use `SHAREPOINT_LIST_ID` instead

### Obsidian Issues

**Error: "Obsidian file not found"**
- Check `OBSIDIAN_VAULT_PATH` and `OBSIDIAN_PROJECTS_FILE`
- Path must be absolute
- File will be created if missing

**Projects not parsing correctly**
- Check markdown format (table or list)
- Ensure consistent headers in table
- View logs for parsing details

## 🔒 Security

- ✅ Credentials stored in `.env` (gitignored)
- ✅ Azure AD app uses principle of least privilege
- ✅ Client credentials flow (no user passwords)
- ✅ Logs don't contain secrets

**Never commit `.env` to git!**

## 📈 Logs

Logs are written to `logs/` directory:

```bash
# View Graph API logs
tail -f logs/sync-api.log

# View CLI/CSV logs
tail -f logs/sync-csv.log

# View cron logs (if automated)
tail -f logs/cron.log
```

## 🎯 Next Steps

1. **Choose a method** (Graph API recommended)
2. **Set up credentials** (Azure AD app or m365 login)
3. **Test with dry-run** (`DRY_RUN=true`)
4. **Run first sync**
5. **Automate with cron** (optional)

## 🆘 Support

Check logs first:
- `logs/sync-api.log` - Graph API issues
- `logs/sync-csv.log` - CLI/CSV issues

Common issues and fixes in Troubleshooting section above.

---

**Built for Ceci @ Blackwoods** 🚀
