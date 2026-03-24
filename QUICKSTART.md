# Quick Start Guide

**Get syncing in 5 minutes!**

## Choose Your Method

### Method 1: Graph API (Recommended)

**Best for:** Production use, automation, reliability  
**Setup time:** 10 minutes (Azure AD app registration)  
**Pros:** Most reliable, better error handling, works unattended  
**Cons:** Requires Azure admin access for initial setup

### Method 2: CLI/CSV

**Best for:** Quick testing, manual syncs  
**Setup time:** 2 minutes  
**Pros:** Easier initial setup, uses familiar m365 CLI  
**Cons:** Requires interactive login periodically

---

## Graph API Quick Start

### 1. Install Dependencies

```bash
cd /Users/ceci/.openclaw/workspace/sharepoint-sync
npm install
```

### 2. Set Up Azure AD App

**Option A: Have IT admin do it**
- Send them `SETUP-AZURE.md`
- They give you: Tenant ID, Client ID, Client Secret

**Option B: Do it yourself (if you have Azure admin access)**
- Follow `SETUP-AZURE.md` step-by-step
- Takes ~10 minutes

### 3. Configure .env

```bash
cp .env.example .env
nano .env
```

Fill in (from Azure AD app):
```bash
TENANT_ID=your-tenant-id
CLIENT_ID=your-client-id
CLIENT_SECRET=your-secret

SHAREPOINT_SITE_URL=https://yourcompany.sharepoint.com/sites/YourSite
SHAREPOINT_LIST_NAME=Team Projects
```

### 4. Test It

```bash
./sync.sh api --dry-run
```

If it works, you'll see:
```
✅ Fetched X projects from SharePoint
✅ Read Y projects from Obsidian
📊 Comparison results...
```

### 5. Run Real Sync

```bash
./sync.sh api
```

### 6. Automate (Optional)

Add to crontab:
```bash
0 9 * * * cd /Users/ceci/.openclaw/workspace/sharepoint-sync && ./sync.sh api --auto
```

---

## CLI/CSV Quick Start

### 1. Install Dependencies

```bash
cd /Users/ceci/.openclaw/workspace/sharepoint-sync
npm install
npm install -g @pnp/cli-microsoft365
```

### 2. Configure .env

```bash
cp .env.example .env
nano .env
```

Fill in (no Azure app needed!):
```bash
SHAREPOINT_SITE_URL=https://yourcompany.sharepoint.com/sites/YourSite
SHAREPOINT_LIST_NAME=Team Projects
```

### 3. Login to m365

```bash
m365 login
```

Follow the prompts to authenticate.

### 4. Test It

```bash
./sync.sh csv --dry-run
```

### 5. Run Real Sync

```bash
./sync.sh csv
```

---

## Common Commands

### Dry Run (Preview Changes)
```bash
./sync.sh api --dry-run
./sync.sh csv --dry-run
```

### Auto Sync (No Confirmation)
```bash
./sync.sh api --auto
./sync.sh csv --auto
```

### Run Tests
```bash
./sync.sh test
```

### View Logs
```bash
tail -f logs/sync-api.log
tail -f logs/sync-csv.log
```

---

## Troubleshooting

### "Module not found"
```bash
npm install
```

### ".env file not found"
```bash
cp .env.example .env
# Edit .env with your details
```

### "Invalid client secret" (Graph API)
- Secret may have expired
- Go to Azure Portal → App → Certificates & secrets
- Create new secret
- Update `.env`

### "Not logged in" (CLI/CSV)
```bash
m365 login
```

### "List not found"
- Check `SHAREPOINT_LIST_NAME` is correct (case-sensitive!)
- Or get list ID and use `SHAREPOINT_LIST_ID` instead

---

## What Gets Synced?

**From SharePoint → Obsidian:**
- Projects that exist in SharePoint but not in Obsidian
- Added to your Obsidian markdown table

**From Obsidian → SharePoint:**
- Projects that exist in Obsidian but not in SharePoint
- Added as new items in SharePoint list

**Already in both:**
- No action (comparison by title)

---

## Next Steps

✅ First sync successful!

Now you can:

1. **Customize Obsidian format**
   - Edit the markdown table in your vault
   - Script preserves your format

2. **Add more fields**
   - SharePoint schema is flexible
   - All columns auto-detected and synced

3. **Automate**
   - Add to cron for daily/hourly syncs
   - Use `--auto` flag to skip confirmation

4. **Monitor**
   - Check logs regularly
   - Set up alerts for failures

---

**Need help?** See README.md for full docs or SETUP-AZURE.md for Azure issues.
