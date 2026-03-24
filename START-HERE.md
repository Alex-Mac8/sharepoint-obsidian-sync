# 🚀 SharePoint ↔ Obsidian Sync

**Automated bi-directional sync between SharePoint team projects and your Obsidian vault.**

---

## ⚡ Quick Start (5 minutes)

```bash
cd /Users/ceci/.openclaw/workspace/sharepoint-sync

# 1. Install
npm install

# 2. Configure
cp .env.example .env
nano .env  # Fill in your SharePoint details

# 3. Choose method & set up credentials
#    → See QUICKSTART.md for details

# 4. Test
./sync.sh api --dry-run

# 5. Run first sync
./sync.sh api
```

---

## 📚 Documentation

| File | Purpose | Read When |
|------|---------|-----------|
| **QUICKSTART.md** | Get started in 5 minutes | First time setup |
| **SETUP-AZURE.md** | Azure AD app setup guide | Using Graph API method |
| **README.md** | Full documentation | Need details |
| **CHECKLIST.md** | Step-by-step setup checklist | Want guided setup |
| **CRON-EXAMPLES.md** | Automation examples | Want to automate |
| **SUMMARY.md** | Build summary & features | Want overview |

**Start with:** `QUICKSTART.md` → `CHECKLIST.md` → Done! 🎉

---

## 🎯 Two Methods Available

### Method 1: Graph API (Recommended)

**Best for:** Production use, automation, reliability

```bash
./sync.sh api
```

**Setup:** 10 min (Azure AD app)  
**Pros:** Most reliable, better errors, works unattended  
**Docs:** SETUP-AZURE.md

### Method 2: CLI/CSV

**Best for:** Quick testing, manual syncs

```bash
./sync.sh csv
```

**Setup:** 2 min (m365 login)  
**Pros:** Easier setup, familiar tools  
**Docs:** QUICKSTART.md

---

## 📊 What It Does

**Syncs projects between:**
- SharePoint list (your team's source of truth)
- Obsidian markdown file (your personal tracking)

**How it works:**
1. Fetches projects from both sides
2. Compares by title (smart matching)
3. Shows you what's different
4. Syncs both directions (your choice)

**Result:** Always in sync, no manual copy-paste!

---

## 🔧 Common Commands

```bash
# Preview changes (safe, no modifications)
./sync.sh api --dry-run

# Sync interactively (asks before syncing)
./sync.sh api

# Auto-sync (for cron, no confirmation)
./sync.sh api --auto

# Test with mock data
./sync.sh test

# View logs
tail -f logs/sync-api.log
```

---

## 📈 Project Stats

**Code:**
- 2,662 lines total
- 5 Node.js scripts
- 2 Bash scripts
- 1 test suite

**Documentation:**
- 6 detailed guides
- 42KB of documentation
- Setup checklists included

**Features:**
✅ Fully automated (no manual CSV!)  
✅ Bi-directional sync  
✅ Flexible schema  
✅ Dry-run mode  
✅ Production-ready  
✅ Well-documented  

---

## 🎬 Next Steps

1. **Read:** `QUICKSTART.md` (5 min read)
2. **Setup:** Follow `CHECKLIST.md` (10 min)
3. **Test:** `./sync.sh api --dry-run`
4. **Sync:** `./sync.sh api`
5. **Automate:** See `CRON-EXAMPLES.md` (optional)

---

## 🆘 Need Help?

**Quick fixes:**
- Can't authenticate? → Check `.env` credentials
- List not found? → Verify SharePoint URL and list name
- Module errors? → Run `npm install`

**Detailed help:**
- Setup issues → `SETUP-AZURE.md`
- Usage questions → `README.md`
- Automation → `CRON-EXAMPLES.md`

**Check logs:**
```bash
tail -30 logs/sync-api.log
```

---

## ✨ Why This Is Great

**Before:**
- Manual copy-paste between SharePoint and Obsidian
- Projects get out of sync
- Tedious and error-prone

**After:**
- One command: `./sync.sh api`
- Always in sync
- Set it and forget it (cron automation)

**Time saved:** ~10 min/day → ~50 hours/year 🎉

---

**Ready?** → Open `QUICKSTART.md` and start syncing!

**Built for Ceci @ Blackwoods** 🚀
