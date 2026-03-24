# Azure AD App Setup Guide

**Complete guide to registering an Azure AD app for SharePoint sync.**

## Prerequisites

- Azure AD admin access (or someone who can grant consent)
- SharePoint site access
- 10 minutes

## Step-by-Step Setup

### 1. Register Azure AD App

1. Open [Azure Portal](https://portal.azure.com)
2. Search for **Azure Active Directory** in top search bar
3. In left sidebar: **App registrations**
4. Click **+ New registration**

**Fill in the form:**
- **Name:** `SharePoint Obsidian Sync`
- **Supported account types:** 
  - Select: **Accounts in this organizational directory only (Blackwoods only - Single tenant)**
- **Redirect URI:** Leave blank (not needed for client credentials flow)

5. Click **Register**

### 2. Copy Application Details

You'll see the app overview page. Copy these values to `.env`:

| Field | Where to Find | .env Variable |
|-------|--------------|---------------|
| Application (client) ID | Overview page, top section | `CLIENT_ID` |
| Directory (tenant) ID | Overview page, top section | `TENANT_ID` |

**Screenshot location:**
```
Azure Portal → Azure Active Directory → App registrations → SharePoint Obsidian Sync → Overview
```

### 3. Create Client Secret

1. In left sidebar: **Certificates & secrets**
2. Click **+ New client secret**
3. Fill in:
   - **Description:** `Sync script`
   - **Expires:** 24 months (or 12 months if that's your policy)
4. Click **Add**
5. **IMMEDIATELY** copy the **Value** (not the Secret ID!)
   - ⚠️ **This is shown only once!** If you miss it, you must create a new secret.
6. Paste into `.env` as `CLIENT_SECRET`

**Example:**
```bash
CLIENT_SECRET=abc123XYZ~def456-ghi789_jkl012
```

### 4. Grant API Permissions

1. In left sidebar: **API permissions**
2. Click **+ Add a permission**
3. Select **Microsoft Graph**
4. Select **Application permissions** (not Delegated)
5. Expand **Sites** and check:
   - ✅ `Sites.Read.All`
   - ✅ `Sites.ReadWrite.All`
6. Click **Add permissions**
7. **IMPORTANT:** Click **Grant admin consent for [Your Org]**
   - This requires admin rights
   - If you're not an admin, ask your IT admin to do this step

**Final permissions should show:**
```
Microsoft Graph (2)
  Sites.Read.All         Application  ✅ Granted for [Your Org]
  Sites.ReadWrite.All    Application  ✅ Granted for [Your Org]
```

### 5. Get SharePoint Details

You need either:
- **Option A:** Site URL + List Name (easier, script auto-resolves)
- **Option B:** Site ID + List ID (faster, no resolution needed)

#### Option A: Use URLs (Recommended)

1. Open your SharePoint site in a browser
2. Copy the URL, e.g.:
   ```
   https://blackwoods.sharepoint.com/sites/TeamProjects
   ```
3. Find your list name (e.g., "Team Projects")
4. Add to `.env`:
   ```bash
   SHAREPOINT_SITE_URL=https://blackwoods.sharepoint.com/sites/TeamProjects
   SHAREPOINT_LIST_NAME=Team Projects
   ```

#### Option B: Get IDs Manually

**Get Site ID:**

1. Open [Graph Explorer](https://developer.microsoft.com/en-us/graph/graph-explorer)
2. Sign in with your work account
3. Run this query (replace with your values):
   ```
   GET https://graph.microsoft.com/v1.0/sites/blackwoods.sharepoint.com:/sites/TeamProjects
   ```
4. Copy the `id` field from response
5. Add to `.env`:
   ```bash
   SHAREPOINT_SITE_ID=blackwoods.sharepoint.com,xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx,yyyyyyyy-yyyy-yyyy-yyyy-yyyyyyyyyyyy
   ```

**Get List ID:**

1. In Graph Explorer, run (replace `{site-id}` with your site ID):
   ```
   GET https://graph.microsoft.com/v1.0/sites/{site-id}/lists
   ```
2. Find your list in the response by `displayName: "Team Projects"`
3. Copy its `id` field
4. Add to `.env`:
   ```bash
   SHAREPOINT_LIST_ID=xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
   ```

### 6. Verify Your .env File

Your `.env` should look like this:

```bash
# Azure AD App
TENANT_ID=xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
CLIENT_ID=yyyyyyyy-yyyy-yyyy-yyyy-yyyyyyyyyyyy
CLIENT_SECRET=abc123XYZ~def456-ghi789_jkl012

# SharePoint (Option A: URLs)
SHAREPOINT_SITE_URL=https://blackwoods.sharepoint.com/sites/TeamProjects
SHAREPOINT_LIST_NAME=Team Projects

# OR Option B: IDs
# SHAREPOINT_SITE_ID=blackwoods.sharepoint.com,xxx,yyy
# SHAREPOINT_LIST_ID=zzz

# Obsidian
OBSIDIAN_VAULT_PATH=/Users/ceci/Library/Mobile Documents/com~apple~CloudDocs/Personal
OBSIDIAN_PROJECTS_FILE=01 - Projects/Team Projects.md

# Settings
AUTO_SYNC=false
DRY_RUN=false
LOG_LEVEL=info
```

### 7. Test the Connection

```bash
cd /Users/ceci/.openclaw/workspace/sharepoint-sync
npm install
npm run sync-api
```

**Expected output:**
```
[2026-03-24T04:22:00.000Z] [INFO] === Starting SharePoint ↔ Obsidian Sync ===
[2026-03-24T04:22:01.000Z] [INFO] Fetching SharePoint projects...
[2026-03-24T04:22:02.000Z] [INFO] Fetched 5 projects from SharePoint
[2026-03-24T04:22:02.000Z] [INFO] Read 3 projects from Obsidian

📊 Projects only in SharePoint (will add to Obsidian):
  - Website Redesign
  - API Integration

📝 Projects only in Obsidian (will add to SharePoint):
  - Documentation Update

✅ 3 projects in both (no action needed)

Sync options:
  1. Sync both directions (recommended)
  2. Only sync SharePoint → Obsidian
  3. Only sync Obsidian → SharePoint
  4. Cancel

[Auto-selecting: Sync both directions]
```

## Troubleshooting

### "Invalid client secret"
- Secret may have expired or been copied incorrectly
- Go to Azure Portal → App → Certificates & secrets
- Delete old secret, create new one
- Copy the **Value** (not Secret ID)
- Update `.env`

### "Unauthorized" or "Access denied"
- API permissions not granted
- Go to Azure Portal → App → API permissions
- Ensure both `Sites.Read.All` and `Sites.ReadWrite.All` show "✅ Granted"
- If not, click "Grant admin consent"
- May need to ask IT admin

### "Tenant not found"
- Check `TENANT_ID` is correct
- Get it from Azure Portal → Azure AD → Overview → Tenant ID

### "Application not found"
- Check `CLIENT_ID` is correct
- Get it from Azure Portal → App registrations → Your App → Application ID

### "Resource not found" (Site or List)
- Check SharePoint URL and list name
- Try opening the list in a browser to verify it exists
- List name is case-sensitive!

## Security Best Practices

1. **Keep `.env` secure**
   - Never commit to git (already in `.gitignore`)
   - Don't share in chat/email
   - Store in password manager if needed

2. **Rotate secrets regularly**
   - Azure AD client secrets expire (12-24 months)
   - Calendar reminder to rotate before expiry

3. **Use least privilege**
   - Only grant `Sites.ReadWrite.All` if you need write access
   - Use `Sites.Read.All` for read-only sync

4. **Monitor usage**
   - Check logs for unexpected activity
   - Review Azure AD sign-in logs periodically

## Next Steps

✅ App registered  
✅ Credentials copied to `.env`  
✅ Permissions granted  
✅ SharePoint details configured  
✅ Test sync successful  

Now you can:
- Run manual syncs: `npm run sync-api`
- Set up cron for automation (see README.md)
- Enable `AUTO_SYNC=true` for unattended operation

---

**Need help?** Check logs in `logs/sync-api.log` or contact your IT admin for Azure AD access.
