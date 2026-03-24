# Setup Checklist

**Follow this checklist to get SharePoint sync working.**

## Pre-Setup

- [ ] You have access to SharePoint (can view the team projects list)
- [ ] You know the SharePoint site URL
- [ ] You know the list name (e.g., "Team Projects")
- [ ] Node.js is installed (`node --version`)
- [ ] You have 10-15 minutes

---

## Method 1: Graph API (Recommended)

### Azure AD App Setup

- [ ] Azure Portal access (or IT admin to help)
- [ ] Go to Azure AD → App registrations
- [ ] Create new app: "SharePoint Obsidian Sync"
- [ ] Copy **Tenant ID** → Save for .env
- [ ] Copy **Client ID** → Save for .env
- [ ] Create **Client Secret** → Copy VALUE (not ID!) → Save for .env
- [ ] Add API permissions:
  - [ ] Sites.Read.All
  - [ ] Sites.ReadWrite.All
- [ ] Grant admin consent (green checkmarks)

### Local Setup

- [ ] `cd /Users/ceci/.openclaw/workspace/sharepoint-sync`
- [ ] `npm install`
- [ ] `cp .env.example .env`
- [ ] Edit `.env` and fill in:
  - [ ] TENANT_ID
  - [ ] CLIENT_ID
  - [ ] CLIENT_SECRET
  - [ ] SHAREPOINT_SITE_URL
  - [ ] SHAREPOINT_LIST_NAME
  - [ ] OBSIDIAN_VAULT_PATH (should be pre-filled)
  - [ ] OBSIDIAN_PROJECTS_FILE (should be pre-filled)

### Test It

- [ ] `./sync.sh api --dry-run`
- [ ] See projects fetched from SharePoint
- [ ] See projects read from Obsidian
- [ ] No errors in output
- [ ] Review what would be synced

### First Real Sync

- [ ] `./sync.sh api`
- [ ] Confirm sync when prompted
- [ ] Check SharePoint list - new items added?
- [ ] Check Obsidian file - new items added?
- [ ] Check logs: `tail logs/sync-api.log`

### Automate (Optional)

- [ ] Decide frequency (daily, twice daily, hourly?)
- [ ] Create cron job (see CRON-EXAMPLES.md)
- [ ] Test cron command manually first
- [ ] Monitor logs for 24-48h

---

## Method 2: CLI/CSV (Alternative)

### Local Setup

- [ ] `cd /Users/ceci/.openclaw/workspace/sharepoint-sync`
- [ ] `npm install`
- [ ] `npm install -g @pnp/cli-microsoft365`
- [ ] `cp .env.example .env`
- [ ] Edit `.env` and fill in:
  - [ ] SHAREPOINT_SITE_URL
  - [ ] SHAREPOINT_LIST_NAME
  - [ ] OBSIDIAN_VAULT_PATH (should be pre-filled)
  - [ ] OBSIDIAN_PROJECTS_FILE (should be pre-filled)

### Login

- [ ] `m365 login`
- [ ] Follow auth prompts
- [ ] Verify: `m365 status` shows "Logged in"

### Test It

- [ ] `./sync.sh csv --dry-run`
- [ ] See projects exported from SharePoint
- [ ] See projects read from Obsidian
- [ ] No errors in output
- [ ] Review what would be synced

### First Real Sync

- [ ] `./sync.sh csv`
- [ ] Confirm sync when prompted
- [ ] Check SharePoint list - new items added?
- [ ] Check Obsidian file - new items added?
- [ ] Check logs: `tail logs/sync-csv.log`

### Automate (Optional)

- [ ] Decide frequency (daily, twice daily, hourly?)
- [ ] Create cron job (see CRON-EXAMPLES.md)
- [ ] Note: m365 login may expire after 90 days
- [ ] Test cron command manually first
- [ ] Monitor logs for 24-48h

---

## Verification

After first sync, verify:

### SharePoint Check

- [ ] Open SharePoint list in browser
- [ ] See all projects from Obsidian?
- [ ] No duplicates?
- [ ] All columns populated correctly?

### Obsidian Check

- [ ] Open Obsidian file: `01 - Projects/Team Projects.md`
- [ ] See all projects from SharePoint?
- [ ] Table format looks good?
- [ ] "Last sync" timestamp updated?
- [ ] No duplicates?

### Logs Check

- [ ] `cat logs/sync-api.log` (or sync-csv.log)
- [ ] No ERROR lines?
- [ ] "Sync Complete" at end?
- [ ] Counts make sense (X added to SP, Y added to Obsidian)?

---

## Troubleshooting Checklist

If something goes wrong:

### Can't authenticate to Azure AD

- [ ] Check TENANT_ID, CLIENT_ID, CLIENT_SECRET in .env
- [ ] SECRET is the VALUE, not the Secret ID
- [ ] API permissions granted?
- [ ] Admin consent clicked?

### Can't find SharePoint list

- [ ] SHAREPOINT_SITE_URL correct?
- [ ] SHAREPOINT_LIST_NAME matches exactly (case-sensitive)?
- [ ] Try browser: can you open the list manually?

### Can't read/write Obsidian

- [ ] OBSIDIAN_VAULT_PATH correct?
- [ ] OBSIDIAN_PROJECTS_FILE correct?
- [ ] File exists? (will be created if not)
- [ ] Check permissions: `ls -la "$OBSIDIAN_VAULT_PATH"`

### Dependencies issues

- [ ] Run `npm install` again
- [ ] Check Node.js version: `node --version` (should be 16+)
- [ ] Check npm version: `npm --version`

### m365 CLI issues (CSV method)

- [ ] `m365 --version` works?
- [ ] `m365 status` shows logged in?
- [ ] Re-login: `m365 logout && m365 login`

---

## Final Checks

Before considering it "done":

- [ ] First sync completed successfully
- [ ] Verified in both SharePoint and Obsidian
- [ ] No errors in logs
- [ ] Understand how to run it manually
- [ ] (Optional) Cron automation set up
- [ ] Know where logs are: `logs/sync-api.log`
- [ ] Bookmarked this directory in terminal

---

## Recommended Next Steps

Once working:

1. **Run it a few times manually**
   - Get comfortable with the process
   - Verify it's idempotent (safe to run multiple times)

2. **Test dry-run regularly**
   - Before making changes, run `--dry-run` first
   - Verify expected behavior

3. **Set up automation**
   - Start with daily sync
   - Increase frequency if needed

4. **Monitor for a week**
   - Check logs daily
   - Verify syncs are working
   - Adjust as needed

5. **Forget about it** 🎉
   - Once stable, it runs itself
   - Check logs occasionally
   - Update credentials when they expire

---

## Success Criteria

You're done when:

✅ First sync completed  
✅ Projects visible in both SharePoint and Obsidian  
✅ No duplicates  
✅ No errors in logs  
✅ You can run it manually anytime  
✅ (Optional) Cron automation working  

**Time investment:** 10-15 min setup, then ~0 min/week maintenance

**Value delivered:** Automated bi-directional sync, no more manual copy-paste!

---

**Questions?** Check README.md, SETUP-AZURE.md, or QUICKSTART.md
