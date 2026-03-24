#!/usr/bin/env node
/**
 * Sync items to Obsidian markdown
 */

import { readFileSync, writeFileSync, existsSync } from 'fs';
import { parse } from 'csv-parse/sync';

const [,, csvFile, obsidianFile, dryRun] = process.argv;

if (!csvFile || !obsidianFile) {
  console.error('Usage: sync-to-obsidian.js <items.csv> <output.md> [dry-run]');
  process.exit(1);
}

const isDryRun = dryRun === 'true';

try {
  const items = parse(readFileSync(csvFile, 'utf-8'), { columns: true });
  
  if (items.length === 0) {
    console.log('No items to sync to Obsidian');
    process.exit(0);
  }
  
  // Read existing Obsidian file or create new
  let content = '';
  if (existsSync(obsidianFile)) {
    content = readFileSync(obsidianFile, 'utf-8');
  } else {
    content = '# Team Projects\n\n';
  }
  
  // Check if file has a table
  const hasTable = content.includes('|');
  
  if (hasTable) {
    // Append to table
    const lines = content.split('\n');
    const lastTableLine = lines.findLastIndex(line => line.trim().startsWith('|'));
    
    if (lastTableLine >= 0) {
      // Get headers from table
      const headerLine = lines.find(line => line.trim().startsWith('|'));
      const headers = headerLine.split('|').map(h => h.trim()).filter(h => h);
      
      // Build new rows
      const newRows = items.map(item => {
        const cells = headers.map(h => item[h] || '');
        return '| ' + cells.join(' | ') + ' |';
      });
      
      // Insert after last table line
      lines.splice(lastTableLine + 1, 0, ...newRows);
      content = lines.join('\n');
    }
  } else {
    // Create table from scratch
    const allKeys = [...new Set(items.flatMap(item => Object.keys(item)))];
    const headers = allKeys;
    
    content += '\n| ' + headers.join(' | ') + ' |\n';
    content += '| ' + headers.map(() => '---').join(' | ') + ' |\n';
    
    items.forEach(item => {
      const cells = headers.map(h => item[h] || '');
      content += '| ' + cells.join(' | ') + ' |\n';
    });
  }
  
  // Update sync timestamp
  const timestamp = new Date().toISOString();
  if (content.includes('Last sync:')) {
    content = content.replace(/Last sync: [^\n]+/, `Last sync: ${timestamp}`);
  } else {
    const lines = content.split('\n');
    lines.splice(2, 0, `> Last sync: ${timestamp}`);
    content = lines.join('\n');
  }
  
  if (isDryRun) {
    console.log('[DRY RUN] Would write to Obsidian:');
    console.log(content);
  } else {
    writeFileSync(obsidianFile, content);
    console.log(`✅ Synced ${items.length} items to Obsidian`);
  }
  
} catch (err) {
  console.error('Error:', err.message);
  process.exit(1);
}
