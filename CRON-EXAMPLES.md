# Cron Automation Examples

**Schedule automated syncs between SharePoint and Obsidian.**

## OpenClaw Cron Jobs (Recommended)

Use OpenClaw's built-in cron scheduler for better integration.

### Create Sync Job

```bash
# Daily sync at 9 AM (Graph API)
openclaw cron create \
  --name "sharepoint-sync-daily" \
  --schedule "0 9 * * *" \
  --exec "cd /Users/ceci/.openclaw/workspace/sharepoint-sync && ./sync.sh api --auto" \
  --group "Finance & Treasury"

# Every 2 hours during work hours (Graph API)
openclaw cron create \
  --name "sharepoint-sync-hourly" \
  --schedule "0 9-17/2 * * 1-5" \
  --exec "cd /Users/ceci/.openclaw/workspace/sharepoint-sync && ./sync.sh api --auto" \
  --group "Finance & Treasury"
```

### List Jobs

```bash
openclaw cron list
```

### Delete Job

```bash
openclaw cron delete sharepoint-sync-daily
```

---

## System Crontab (Alternative)

If you prefer system cron over OpenClaw cron:

### Edit Crontab

```bash
crontab -e
```

### Daily Sync Examples

```cron
# Every day at 9 AM
0 9 * * * cd /Users/ceci/.openclaw/workspace/sharepoint-sync && ./sync.sh api --auto >> logs/cron.log 2>&1

# Every weekday at 9 AM
0 9 * * 1-5 cd /Users/ceci/.openclaw/workspace/sharepoint-sync && ./sync.sh api --auto >> logs/cron.log 2>&1

# Twice a day (9 AM and 5 PM)
0 9,17 * * * cd /Users/ceci/.openclaw/workspace/sharepoint-sync && ./sync.sh api --auto >> logs/cron.log 2>&1
```

### Hourly Sync Examples

```cron
# Every hour during work hours (9 AM - 5 PM, weekdays)
0 9-17 * * 1-5 cd /Users/ceci/.openclaw/workspace/sharepoint-sync && ./sync.sh api --auto >> logs/cron.log 2>&1

# Every 2 hours (9 AM, 11 AM, 1 PM, 3 PM, 5 PM)
0 9-17/2 * * * cd /Users/ceci/.openclaw/workspace/sharepoint-sync && ./sync.sh api --auto >> logs/cron.log 2>&1

# Every 30 minutes during work hours
*/30 9-17 * * 1-5 cd /Users/ceci/.openclaw/workspace/sharepoint-sync && ./sync.sh api --auto >> logs/cron.log 2>&1
```

### Weekly Sync Examples

```cron
# Every Monday at 9 AM
0 9 * * 1 cd /Users/ceci/.openclaw/workspace/sharepoint-sync && ./sync.sh api --auto >> logs/cron.log 2>&1

# Every Friday at 5 PM (end of week)
0 17 * * 5 cd /Users/ceci/.openclaw/workspace/sharepoint-sync && ./sync.sh api --auto >> logs/cron.log 2>&1
```

---

## Cron Schedule Syntax

```
* * * * *
│ │ │ │ │
│ │ │ │ └─── Day of week (0-7, 0 or 7 is Sunday)
│ │ │ └───── Month (1-12)
│ │ └─────── Day of month (1-31)
│ └───────── Hour (0-23)
└─────────── Minute (0-59)
```

### Common Patterns

| Pattern | Meaning |
|---------|---------|
| `0 9 * * *` | Every day at 9 AM |
| `0 9 * * 1-5` | Weekdays at 9 AM |
| `*/30 * * * *` | Every 30 minutes |
| `0 9-17 * * *` | Every hour from 9 AM to 5 PM |
| `0 9-17/2 * * *` | Every 2 hours from 9 AM to 5 PM |
| `0 9 * * 1` | Every Monday at 9 AM |
| `0 0 1 * *` | First day of every month at midnight |

---

## Log Rotation

Prevent logs from growing indefinitely:

### Option 1: Logrotate (Linux/macOS)

Create `/etc/logrotate.d/sharepoint-sync`:

```
/Users/ceci/.openclaw/workspace/sharepoint-sync/logs/*.log {
    daily
    rotate 30
    compress
    missingok
    notifempty
}
```

### Option 2: Cron-based cleanup

Add to crontab:

```cron
# Delete logs older than 30 days (runs at 2 AM daily)
0 2 * * * find /Users/ceci/.openclaw/workspace/sharepoint-sync/logs -name "*.log" -mtime +30 -delete
```

---

## Error Notifications

### Email on Failure (requires sendmail)

Wrap sync in error handler:

```bash
#!/bin/bash
cd /Users/ceci/.openclaw/workspace/sharepoint-sync

if ! ./sync.sh api --auto; then
    echo "SharePoint sync failed at $(date)" | mail -s "Sync Error" ceci@example.com
fi
```

### OpenClaw Message on Failure

```bash
#!/bin/bash
cd /Users/ceci/.openclaw/workspace/sharepoint-sync

if ! ./sync.sh api --auto; then
    openclaw message send \
      --group "Finance & Treasury" \
      --message "⚠️ SharePoint sync failed! Check logs: logs/sync-api.log"
fi
```

---

## Environment Variables in Cron

Cron has a limited environment. Ensure paths are set:

### Add to top of crontab

```cron
SHELL=/bin/bash
PATH=/usr/local/bin:/usr/bin:/bin:/opt/homebrew/bin
NODE_PATH=/opt/homebrew/lib/node_modules

# Then your cron jobs...
0 9 * * * cd /Users/ceci/.openclaw/workspace/sharepoint-sync && ./sync.sh api --auto >> logs/cron.log 2>&1
```

Or use absolute paths in sync commands:

```bash
#!/bin/bash
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
cd /Users/ceci/.openclaw/workspace/sharepoint-sync
./sync.sh api --auto
```

---

## Testing Your Cron Job

### Run manually first

```bash
cd /Users/ceci/.openclaw/workspace/sharepoint-sync
./sync.sh api --auto
```

### Test cron command

```bash
# Copy your cron command exactly and run it
cd /Users/ceci/.openclaw/workspace/sharepoint-sync && ./sync.sh api --auto >> logs/cron.log 2>&1

# Check logs
cat logs/cron.log
```

### Dry-run cron job

Set environment variable first:

```cron
# Test cron with dry-run (doesn't actually sync)
0 9 * * * cd /Users/ceci/.openclaw/workspace/sharepoint-sync && DRY_RUN=true ./sync.sh api --auto >> logs/cron.log 2>&1
```

---

## Recommended Setup

For Ceci's use case (team lead, needs daily updates):

```bash
# OpenClaw cron (recommended)
openclaw cron create \
  --name "sharepoint-sync-morning" \
  --schedule "0 9 * * 1-5" \
  --exec "cd /Users/ceci/.openclaw/workspace/sharepoint-sync && ./sync.sh api --auto" \
  --group "Finance & Treasury"

# Afternoon sync to catch updates
openclaw cron create \
  --name "sharepoint-sync-afternoon" \
  --schedule "0 14 * * 1-5" \
  --exec "cd /Users/ceci/.openclaw/workspace/sharepoint-sync && ./sync.sh api --auto" \
  --group "Finance & Treasury"
```

**Why?**
- Morning sync: Start day with latest SharePoint projects
- Afternoon sync: Catch any updates made during the day
- Weekdays only: No syncs on weekends
- Auto mode: No manual intervention needed

---

## Monitoring

### Check last run

```bash
ls -lht logs/sync-api.log
tail -20 logs/sync-api.log
```

### Check cron status (OpenClaw)

```bash
openclaw cron list
openclaw cron logs sharepoint-sync-morning
```

### Check cron status (system)

```bash
crontab -l
grep CRON /var/log/syslog  # Linux
log show --predicate 'process == "cron"' --last 1d  # macOS
```

---

**Choose the frequency that works for you!**

- **High-frequency (hourly):** Real-time sync, catch changes fast
- **Medium-frequency (2-4x/day):** Balance between freshness and overhead
- **Low-frequency (daily):** Minimal overhead, good for stable projects

Start with **twice daily** (morning + afternoon) and adjust based on your team's needs.
