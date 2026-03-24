#!/usr/bin/env node
/**
 * Compare SharePoint and Obsidian CSVs
 * Output: to-obsidian.csv and to-sharepoint.csv
 */

import { readFileSync, writeFileSync } from 'fs';
import { parse } from 'csv-parse/sync';
import { stringify } from 'csv-stringify/sync';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const [,, spFile, obsidianFile] = process.argv;

if (!spFile || !obsidianFile) {
  console.error('Usage: compare-csv.js <sharepoint.csv> <obsidian.csv>');
  process.exit(1);
}

function normalizeKey(title) {
  return (title || '').toLowerCase().trim();
}

try {
  // Read CSVs
  const spData = parse(readFileSync(spFile, 'utf-8'), { columns: true });
  const obsidianData = parse(readFileSync(obsidianFile, 'utf-8'), { columns: true });
  
  // Build maps
  const spMap = new Map();
  const obsidianMap = new Map();
  
  spData.forEach(row => {
    const key = normalizeKey(row.Title || row.title);
    if (key) spMap.set(key, row);
  });
  
  obsidianData.forEach(row => {
    const key = normalizeKey(row.Title || row.title);
    if (key) obsidianMap.set(key, row);
  });
  
  // Compare
  const onlyInSP = [];
  const onlyInObsidian = [];
  const inBoth = [];
  
  spMap.forEach((row, key) => {
    if (obsidianMap.has(key)) {
      inBoth.push(key);
    } else {
      onlyInSP.push(row);
    }
  });
  
  obsidianMap.forEach((row, key) => {
    if (!spMap.has(key)) {
      onlyInObsidian.push(row);
    }
  });
  
  // Output
  console.log('\n📊 Comparison Results:');
  console.log(`   SharePoint only: ${onlyInSP.length}`);
  console.log(`   Obsidian only: ${onlyInObsidian.length}`);
  console.log(`   In both: ${inBoth.length}`);
  
  if (onlyInSP.length > 0) {
    console.log('\n📝 Items only in SharePoint (will add to Obsidian):');
    onlyInSP.forEach(row => console.log(`   - ${row.Title || row.title}`));
  }
  
  if (onlyInObsidian.length > 0) {
    console.log('\n📊 Items only in Obsidian (will add to SharePoint):');
    onlyInObsidian.forEach(row => console.log(`   - ${row.Title || row.title}`));
  }
  
  // Write temp files for sync
  const tmpDir = join(dirname(__dirname), 'tmp');
  
  if (onlyInSP.length > 0) {
    const csv = stringify(onlyInSP, { header: true });
    writeFileSync(join(tmpDir, 'to-obsidian.csv'), csv);
  }
  
  if (onlyInObsidian.length > 0) {
    const csv = stringify(onlyInObsidian, { header: true });
    writeFileSync(join(tmpDir, 'to-sharepoint.csv'), csv);
  }
  
  console.log('');
  
} catch (err) {
  console.error('Error:', err.message);
  process.exit(1);
}
