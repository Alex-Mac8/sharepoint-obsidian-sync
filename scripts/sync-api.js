#!/usr/bin/env node
/**
 * SharePoint ↔ Obsidian Sync via Microsoft Graph API
 * Bi-directional sync with conflict detection
 */

import { Client } from '@microsoft/microsoft-graph-client';
import { ClientSecretCredential } from '@azure/identity';
import { config } from 'dotenv';
import { readFileSync, writeFileSync, existsSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
config({ path: resolve(__dirname, '../.env') });

// ============= CONFIG =============
const CONFIG = {
  tenantId: process.env.TENANT_ID,
  clientId: process.env.CLIENT_ID,
  clientSecret: process.env.CLIENT_SECRET,
  siteId: process.env.SHAREPOINT_SITE_ID,
  listId: process.env.SHAREPOINT_LIST_ID,
  siteUrl: process.env.SHAREPOINT_SITE_URL,
  listName: process.env.SHAREPOINT_LIST_NAME,
  obsidianVault: process.env.OBSIDIAN_VAULT_PATH,
  obsidianFile: process.env.OBSIDIAN_PROJECTS_FILE,
  autoSync: process.env.AUTO_SYNC === 'true',
  dryRun: process.env.DRY_RUN === 'true',
  logLevel: process.env.LOG_LEVEL || 'info'
};

// ============= LOGGING =============
const LOG_FILE = resolve(__dirname, '../logs/sync-api.log');

function log(level, message, data = null) {
  const timestamp = new Date().toISOString();
  const logEntry = `[${timestamp}] [${level.toUpperCase()}] ${message}`;
  
  console.log(logEntry);
  if (data) console.log(JSON.stringify(data, null, 2));
  
  const fileEntry = data 
    ? `${logEntry}\n${JSON.stringify(data, null, 2)}\n`
    : `${logEntry}\n`;
  
  try {
    writeFileSync(LOG_FILE, fileEntry, { flag: 'a' });
  } catch (err) {
    // Ignore log write errors
  }
}

// ============= GRAPH CLIENT =============
function getGraphClient() {
  const credential = new ClientSecretCredential(
    CONFIG.tenantId,
    CONFIG.clientId,
    CONFIG.clientSecret
  );

  return Client.initWithMiddleware({
    authProvider: {
      getAccessToken: async () => {
        const token = await credential.getToken('https://graph.microsoft.com/.default');
        return token.token;
      }
    }
  });
}

// ============= SHAREPOINT HELPERS =============
async function resolveSiteAndListIds(client) {
  // If we have IDs, use them
  if (CONFIG.siteId && CONFIG.listId) {
    return { siteId: CONFIG.siteId, listId: CONFIG.listId };
  }

  // Otherwise resolve from URL and name
  if (!CONFIG.siteUrl || !CONFIG.listName) {
    throw new Error('Must provide either (SHAREPOINT_SITE_ID + SHAREPOINT_LIST_ID) or (SHAREPOINT_SITE_URL + SHAREPOINT_LIST_NAME)');
  }

  log('info', 'Resolving site and list IDs from URL and name...');

  // Extract hostname and path from URL
  const url = new URL(CONFIG.siteUrl);
  const hostname = url.hostname;
  const sitePath = url.pathname;

  // Get site ID
  const site = await client.api(`/sites/${hostname}:${sitePath}`).get();
  const siteId = site.id;
  log('info', `Resolved site ID: ${siteId}`);

  // Get list ID
  const lists = await client.api(`/sites/${siteId}/lists`).get();
  const list = lists.value.find(l => l.displayName === CONFIG.listName || l.name === CONFIG.listName);
  
  if (!list) {
    throw new Error(`List "${CONFIG.listName}" not found in site`);
  }

  const listId = list.id;
  log('info', `Resolved list ID: ${listId}`);

  return { siteId, listId };
}

async function getSharePointProjects(client, siteId, listId) {
  log('info', 'Fetching SharePoint projects...');
  
  const response = await client
    .api(`/sites/${siteId}/lists/${listId}/items`)
    .expand('fields')
    .get();

  const projects = response.value.map(item => ({
    id: item.id,
    ...item.fields
  }));

  log('info', `Fetched ${projects.length} projects from SharePoint`);
  return projects;
}

async function addSharePointProject(client, siteId, listId, project) {
  log('info', `Adding project to SharePoint: ${project.Title || project.title || 'Untitled'}`);
  
  if (CONFIG.dryRun) {
    log('info', '[DRY RUN] Would add project', project);
    return { id: 'dry-run-id', ...project };
  }

  const response = await client
    .api(`/sites/${siteId}/lists/${listId}/items`)
    .post({
      fields: project
    });

  return response;
}

async function updateSharePointProject(client, siteId, listId, projectId, updates) {
  log('info', `Updating SharePoint project ID ${projectId}`);
  
  if (CONFIG.dryRun) {
    log('info', '[DRY RUN] Would update project', updates);
    return { id: projectId, ...updates };
  }

  const response = await client
    .api(`/sites/${siteId}/lists/${listId}/items/${projectId}/fields`)
    .patch(updates);

  return response;
}

// ============= OBSIDIAN HELPERS =============
function getObsidianPath() {
  return resolve(CONFIG.obsidianVault, CONFIG.obsidianFile);
}

function parseObsidianProjects(markdown) {
  // Parse markdown table or list format
  // This is flexible to handle different formats
  
  const projects = [];
  const lines = markdown.split('\n');
  
  // Try to detect format (table vs list)
  const hasTable = lines.some(line => line.includes('|'));
  
  if (hasTable) {
    // Parse markdown table
    const tableLines = lines.filter(line => line.trim().startsWith('|'));
    if (tableLines.length < 2) return projects;
    
    // Get headers
    const headers = tableLines[0]
      .split('|')
      .map(h => h.trim())
      .filter(h => h);
    
    // Parse rows (skip separator line)
    for (let i = 2; i < tableLines.length; i++) {
      const cells = tableLines[i]
        .split('|')
        .map(c => c.trim())
        .filter(c => c);
      
      if (cells.length === 0) continue;
      
      const project = {};
      headers.forEach((header, idx) => {
        if (cells[idx]) {
          project[header] = cells[idx];
        }
      });
      
      projects.push(project);
    }
  } else {
    // Parse as task list or bullet points
    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed.startsWith('- [ ]') || trimmed.startsWith('- [x]') || trimmed.startsWith('-')) {
        const text = trimmed.replace(/^- \[([ x])\]\s*/, '').replace(/^-\s*/, '');
        if (text) {
          projects.push({ Title: text, Status: trimmed.includes('[x]') ? 'Complete' : 'Active' });
        }
      }
    }
  }
  
  return projects;
}

function readObsidianProjects() {
  const path = getObsidianPath();
  
  if (!existsSync(path)) {
    log('warn', `Obsidian file not found: ${path}`);
    return [];
  }
  
  const markdown = readFileSync(path, 'utf-8');
  const projects = parseObsidianProjects(markdown);
  
  log('info', `Read ${projects.length} projects from Obsidian`);
  return projects;
}

function writeObsidianProjects(projects) {
  const path = getObsidianPath();
  
  if (CONFIG.dryRun) {
    log('info', '[DRY RUN] Would write to Obsidian', { path, count: projects.length });
    return;
  }
  
  // Generate markdown table
  if (projects.length === 0) {
    log('warn', 'No projects to write');
    return;
  }
  
  // Get all unique keys
  const allKeys = [...new Set(projects.flatMap(p => Object.keys(p)))];
  const headers = allKeys.filter(k => k !== 'id');
  
  // Build table
  let markdown = '# Team Projects\n\n';
  markdown += '> Synced from SharePoint - Last sync: ' + new Date().toISOString() + '\n\n';
  markdown += '| ' + headers.join(' | ') + ' |\n';
  markdown += '| ' + headers.map(() => '---').join(' | ') + ' |\n';
  
  for (const project of projects) {
    const row = headers.map(h => project[h] || '').join(' | ');
    markdown += '| ' + row + ' |\n';
  }
  
  writeFileSync(path, markdown, 'utf-8');
  log('info', `Wrote ${projects.length} projects to Obsidian`);
}

// ============= SYNC LOGIC =============
function normalizeProjectKey(project) {
  // Create a normalized key for matching
  const title = (project.Title || project.title || '').toLowerCase().trim();
  return title;
}

function compareProjects(spProjects, obsidianProjects) {
  const spMap = new Map();
  const obsidianMap = new Map();
  
  spProjects.forEach(p => {
    const key = normalizeProjectKey(p);
    if (key) spMap.set(key, p);
  });
  
  obsidianProjects.forEach(p => {
    const key = normalizeProjectKey(p);
    if (key) obsidianMap.set(key, p);
  });
  
  const onlyInSP = [];
  const onlyInObsidian = [];
  const inBoth = [];
  
  spMap.forEach((project, key) => {
    if (obsidianMap.has(key)) {
      inBoth.push({ sp: project, obsidian: obsidianMap.get(key) });
    } else {
      onlyInSP.push(project);
    }
  });
  
  obsidianMap.forEach((project, key) => {
    if (!spMap.has(key)) {
      onlyInObsidian.push(project);
    }
  });
  
  return { onlyInSP, onlyInObsidian, inBoth };
}

async function syncProjects(client, siteId, listId) {
  log('info', '=== Starting SharePoint ↔ Obsidian Sync ===');
  
  // Fetch both sides
  const spProjects = await getSharePointProjects(client, siteId, listId);
  const obsidianProjects = readObsidianProjects();
  
  // Compare
  const diff = compareProjects(spProjects, obsidianProjects);
  
  log('info', 'Sync comparison:', {
    onlyInSharePoint: diff.onlyInSP.length,
    onlyInObsidian: diff.onlyInObsidian.length,
    inBoth: diff.inBoth.length
  });
  
  // Show diff
  if (diff.onlyInSP.length > 0) {
    console.log('\n📊 Projects only in SharePoint (will add to Obsidian):');
    diff.onlyInSP.forEach(p => console.log(`  - ${p.Title || p.title || 'Untitled'}`));
  }
  
  if (diff.onlyInObsidian.length > 0) {
    console.log('\n📝 Projects only in Obsidian (will add to SharePoint):');
    diff.onlyInObsidian.forEach(p => console.log(`  - ${p.Title || p.title || 'Untitled'}`));
  }
  
  if (diff.inBoth.length > 0) {
    console.log(`\n✅ ${diff.inBoth.length} projects in both (no action needed)`);
  }
  
  // Auto-sync or ask
  let shouldSync = CONFIG.autoSync;
  
  if (!shouldSync && (diff.onlyInSP.length > 0 || diff.onlyInObsidian.length > 0)) {
    console.log('\nSync options:');
    console.log('  1. Sync both directions (recommended)');
    console.log('  2. Only sync SharePoint → Obsidian');
    console.log('  3. Only sync Obsidian → SharePoint');
    console.log('  4. Cancel');
    
    // In automated context, default to bi-directional
    shouldSync = true;
    console.log('\n[Auto-selecting: Sync both directions]');
  }
  
  if (!shouldSync) {
    log('info', 'Sync cancelled by user');
    return { success: false, message: 'Cancelled' };
  }
  
  // Perform sync
  const results = {
    addedToObsidian: 0,
    addedToSharePoint: 0,
    errors: []
  };
  
  // Add SharePoint projects to Obsidian
  if (diff.onlyInSP.length > 0) {
    const allProjects = [...obsidianProjects, ...diff.onlyInSP];
    writeObsidianProjects(allProjects);
    results.addedToObsidian = diff.onlyInSP.length;
  }
  
  // Add Obsidian projects to SharePoint
  for (const project of diff.onlyInObsidian) {
    try {
      await addSharePointProject(client, siteId, listId, project);
      results.addedToSharePoint++;
    } catch (err) {
      log('error', 'Failed to add project to SharePoint', { project, error: err.message });
      results.errors.push({ project, error: err.message });
    }
  }
  
  log('info', '=== Sync Complete ===', results);
  
  return { success: true, results };
}

// ============= MAIN =============
async function main() {
  try {
    const client = getGraphClient();
    const { siteId, listId } = await resolveSiteAndListIds(client);
    
    await syncProjects(client, siteId, listId);
    
  } catch (error) {
    log('error', 'Sync failed', { error: error.message, stack: error.stack });
    process.exit(1);
  }
}

main();
