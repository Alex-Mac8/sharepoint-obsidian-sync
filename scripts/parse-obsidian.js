#!/usr/bin/env node
/**
 * Parse Obsidian markdown to CSV
 */

import { readFileSync, writeFileSync } from 'fs';
import { stringify } from 'csv-stringify/sync';

const [,, inputFile, outputFile] = process.argv;

if (!inputFile || !outputFile) {
  console.error('Usage: parse-obsidian.js <input.md> <output.csv>');
  process.exit(1);
}

function parseMarkdown(content) {
  const projects = [];
  const lines = content.split('\n');
  
  // Try table format first
  const tableLines = lines.filter(line => line.trim().startsWith('|'));
  
  if (tableLines.length >= 2) {
    // Parse table
    const headers = tableLines[0]
      .split('|')
      .map(h => h.trim())
      .filter(h => h);
    
    for (let i = 2; i < tableLines.length; i++) {
      const cells = tableLines[i]
        .split('|')
        .map(c => c.trim())
        .filter((c, idx) => idx < headers.length);
      
      if (cells.length === 0) continue;
      
      const project = {};
      headers.forEach((header, idx) => {
        project[header] = cells[idx] || '';
      });
      
      projects.push(project);
    }
  } else {
    // Parse as list
    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed.startsWith('- [ ]') || trimmed.startsWith('- [x]') || trimmed.startsWith('-')) {
        const text = trimmed
          .replace(/^- \[([ x])\]\s*/, '')
          .replace(/^-\s*/, '');
        
        if (text && !text.startsWith('#')) {
          projects.push({
            Title: text,
            Status: trimmed.includes('[x]') ? 'Complete' : 'Active'
          });
        }
      }
    }
  }
  
  return projects;
}

try {
  const content = readFileSync(inputFile, 'utf-8');
  const projects = parseMarkdown(content);
  
  // Get all unique headers
  const headers = [...new Set(projects.flatMap(p => Object.keys(p)))];
  
  // Convert to CSV
  const csv = stringify(projects, {
    header: true,
    columns: headers
  });
  
  writeFileSync(outputFile, csv);
  console.log(`✅ Parsed ${projects.length} projects to ${outputFile}`);
  
} catch (err) {
  console.error('Error:', err.message);
  process.exit(1);
}
