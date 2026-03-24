#!/bin/bash
###############################################################################
# SharePoint ↔ Obsidian Sync via CLI (CSV Export)
# Fully automated - no manual CSV exports!
###############################################################################

set -euo pipefail

# ============= CONFIG =============
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"
ENV_FILE="$PROJECT_ROOT/.env"
LOG_DIR="$PROJECT_ROOT/logs"
LOG_FILE="$LOG_DIR/sync-csv.log"
TMP_DIR="$PROJECT_ROOT/tmp"

# Load environment
if [[ -f "$ENV_FILE" ]]; then
    source "$ENV_FILE"
fi

# Defaults
OBSIDIAN_VAULT_PATH="${OBSIDIAN_VAULT_PATH:-/Users/ceci/Library/Mobile Documents/com~apple~CloudDocs/Personal}"
OBSIDIAN_PROJECTS_FILE="${OBSIDIAN_PROJECTS_FILE:-01 - Projects/Team Projects.md}"
DRY_RUN="${DRY_RUN:-false}"
AUTO_SYNC="${AUTO_SYNC:-false}"

OBSIDIAN_FULL_PATH="$OBSIDIAN_VAULT_PATH/$OBSIDIAN_PROJECTS_FILE"
SP_CSV="$TMP_DIR/sharepoint-export.csv"
OBSIDIAN_CSV="$TMP_DIR/obsidian-export.csv"

# ============= LOGGING =============
mkdir -p "$LOG_DIR" "$TMP_DIR"

log() {
    local level="$1"
    shift
    local message="$*"
    local timestamp=$(date '+%Y-%m-%d %H:%M:%S')
    echo "[$timestamp] [$level] $message" | tee -a "$LOG_FILE"
}

# ============= M365 CLI CHECK =============
check_m365_cli() {
    if ! command -v m365 &> /dev/null; then
        log "ERROR" "m365 CLI not found. Installing..."
        
        # Install m365 CLI
        if command -v npm &> /dev/null; then
            npm install -g @pnp/cli-microsoft365
        else
            log "ERROR" "npm not found. Please install Node.js first."
            exit 1
        fi
    fi
    
    log "INFO" "m365 CLI found: $(m365 --version)"
}

# ============= M365 LOGIN =============
m365_login() {
    log "INFO" "Checking m365 login status..."
    
    # Check if already logged in
    if m365 status 2>/dev/null | grep -q "Logged in"; then
        log "INFO" "Already logged in to m365"
        return 0
    fi
    
    log "INFO" "Logging in to m365..."
    m365 login
}

# ============= SHAREPOINT EXPORT =============
export_sharepoint_to_csv() {
    log "INFO" "Exporting SharePoint list to CSV..."
    
    if [[ -z "${SHAREPOINT_SITE_URL:-}" ]] || [[ -z "${SHAREPOINT_LIST_NAME:-}" ]]; then
        log "ERROR" "SHAREPOINT_SITE_URL and SHAREPOINT_LIST_NAME must be set in .env"
        exit 1
    fi
    
    # Export list to CSV using m365 CLI
    m365 spo list item list \
        --webUrl "$SHAREPOINT_SITE_URL" \
        --title "$SHAREPOINT_LIST_NAME" \
        --output csv \
        > "$SP_CSV"
    
    local count=$(tail -n +2 "$SP_CSV" | wc -l | tr -d ' ')
    log "INFO" "Exported $count items from SharePoint"
}

# ============= OBSIDIAN PARSING =============
parse_obsidian_to_csv() {
    log "INFO" "Parsing Obsidian projects to CSV..."
    
    if [[ ! -f "$OBSIDIAN_FULL_PATH" ]]; then
        log "WARN" "Obsidian file not found: $OBSIDIAN_FULL_PATH"
        echo "Title,Status" > "$OBSIDIAN_CSV"
        return
    fi
    
    # Use Node.js script for reliable parsing
    node "$SCRIPT_DIR/parse-obsidian.js" "$OBSIDIAN_FULL_PATH" "$OBSIDIAN_CSV"
    
    local count=$(tail -n +2 "$OBSIDIAN_CSV" | wc -l | tr -d ' ')
    log "INFO" "Parsed $count projects from Obsidian"
}

# ============= COMPARISON =============
compare_csv() {
    log "INFO" "Comparing SharePoint and Obsidian..."
    
    # Use Node.js for CSV comparison
    node "$SCRIPT_DIR/compare-csv.js" "$SP_CSV" "$OBSIDIAN_CSV"
}

# ============= SYNC TO SHAREPOINT =============
sync_to_sharepoint() {
    local csv_file="$1"
    
    if [[ ! -f "$csv_file" ]]; then
        log "INFO" "No items to sync to SharePoint"
        return
    fi
    
    log "INFO" "Syncing items to SharePoint..."
    
    local count=0
    # Skip header, read CSV
    tail -n +2 "$csv_file" | while IFS=, read -r title status; do
        if [[ "$DRY_RUN" == "true" ]]; then
            log "INFO" "[DRY RUN] Would add to SharePoint: $title"
        else
            log "INFO" "Adding to SharePoint: $title"
            
            # Add item to SharePoint list
            m365 spo list item add \
                --webUrl "$SHAREPOINT_SITE_URL" \
                --listTitle "$SHAREPOINT_LIST_NAME" \
                --Title "$title" \
                --Status "${status:-Active}" \
                || log "ERROR" "Failed to add: $title"
        fi
        ((count++))
    done
    
    log "INFO" "Synced $count items to SharePoint"
}

# ============= SYNC TO OBSIDIAN =============
sync_to_obsidian() {
    local csv_file="$1"
    
    if [[ ! -f "$csv_file" ]]; then
        log "INFO" "No items to sync to Obsidian"
        return
    fi
    
    log "INFO" "Syncing items to Obsidian..."
    
    # Use Node.js to append to Obsidian markdown
    node "$SCRIPT_DIR/sync-to-obsidian.js" "$csv_file" "$OBSIDIAN_FULL_PATH" "$DRY_RUN"
}

# ============= MAIN =============
main() {
    log "INFO" "=== Starting SharePoint ↔ Obsidian Sync (CSV Method) ==="
    
    # Pre-flight checks
    check_m365_cli
    m365_login
    
    # Export both sides
    export_sharepoint_to_csv
    parse_obsidian_to_csv
    
    # Compare and show diff
    compare_csv
    
    # Sync (will create temp CSVs with items to sync)
    if [[ -f "$TMP_DIR/to-obsidian.csv" ]]; then
        sync_to_obsidian "$TMP_DIR/to-obsidian.csv"
    fi
    
    if [[ -f "$TMP_DIR/to-sharepoint.csv" ]]; then
        sync_to_sharepoint "$TMP_DIR/to-sharepoint.csv"
    fi
    
    log "INFO" "=== Sync Complete ==="
}

main "$@"
