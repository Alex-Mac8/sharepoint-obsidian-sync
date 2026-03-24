#!/bin/bash
###############################################################################
# SharePoint Sync - Unified wrapper script
# Usage: ./sync.sh [method] [options]
###############################################################################

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Helper functions
info() { echo -e "${BLUE}ℹ${NC} $*"; }
success() { echo -e "${GREEN}✅${NC} $*"; }
warn() { echo -e "${YELLOW}⚠${NC} $*"; }
error() { echo -e "${RED}❌${NC} $*"; }

usage() {
    cat << EOF
SharePoint ↔ Obsidian Sync

Usage:
  ./sync.sh [method] [options]

Methods:
  api         Use Graph API (recommended, requires Azure AD app)
  csv         Use CLI/CSV method (requires m365 CLI)
  test        Run tests with mock data

Options:
  --dry-run   Show changes without applying
  --auto      Auto-sync without confirmation
  --help      Show this help

Examples:
  ./sync.sh api               # Sync using Graph API
  ./sync.sh api --dry-run     # Preview changes (API method)
  ./sync.sh csv               # Sync using CLI/CSV
  ./sync.sh test              # Run tests

Setup:
  1. Copy .env.example to .env
  2. Fill in your credentials
  3. Run: ./sync.sh api

For Azure AD setup: See SETUP-AZURE.md
For detailed docs: See README.md

EOF
}

# Check if .env exists
check_env() {
    if [[ ! -f .env ]]; then
        error ".env file not found!"
        info "Copy .env.example to .env and fill in your credentials:"
        echo "  cp .env.example .env"
        echo "  nano .env"
        exit 1
    fi
}

# Check dependencies
check_deps() {
    if [[ ! -d node_modules ]]; then
        info "Installing dependencies..."
        npm install
        success "Dependencies installed"
    fi
}

# Run API sync
run_api() {
    info "Running Graph API sync..."
    check_env
    check_deps
    
    export DRY_RUN="${DRY_RUN:-false}"
    export AUTO_SYNC="${AUTO_SYNC:-false}"
    
    npm run sync-api
}

# Run CSV sync
run_csv() {
    info "Running CLI/CSV sync..."
    check_env
    check_deps
    
    # Check m365 CLI
    if ! command -v m365 &> /dev/null; then
        warn "m365 CLI not found. Installing..."
        npm install -g @pnp/cli-microsoft365
    fi
    
    export DRY_RUN="${DRY_RUN:-false}"
    export AUTO_SYNC="${AUTO_SYNC:-false}"
    
    npm run sync-csv
}

# Run tests
run_test() {
    info "Running tests with mock data..."
    check_deps
    npm test
}

# Parse arguments
METHOD="${1:-}"
shift || true

DRY_RUN=false
AUTO_SYNC=false

while [[ $# -gt 0 ]]; do
    case $1 in
        --dry-run)
            DRY_RUN=true
            shift
            ;;
        --auto)
            AUTO_SYNC=true
            shift
            ;;
        --help)
            usage
            exit 0
            ;;
        *)
            error "Unknown option: $1"
            usage
            exit 1
            ;;
    esac
done

export DRY_RUN
export AUTO_SYNC

# Execute
case "$METHOD" in
    api)
        run_api
        ;;
    csv)
        run_csv
        ;;
    test)
        run_test
        ;;
    "")
        error "No method specified"
        usage
        exit 1
        ;;
    *)
        error "Unknown method: $METHOD"
        usage
        exit 1
        ;;
esac

success "Done!"
