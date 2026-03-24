#!/usr/bin/env node
/**
 * Test sync logic with mock data
 */

import { writeFileSync, mkdirSync, existsSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
import { stringify } from 'csv-stringify/sync';

const __dirname = dirname(fileURLToPath(import.meta.url));
const testDir = join(__dirname, '../tmp/test');

// Create test directory
if (!existsSync(testDir)) {
  mkdirSync(testDir, { recursive: true });
}

// Mock SharePoint data
const spProjects = [
  { Title: 'Website Redesign', Status: 'In Progress', Owner: 'Ceci', DueDate: '2026-04-01' },
  { Title: 'Data Migration', Status: 'Planning', Owner: 'Team', DueDate: '2026-05-15' },
  { Title: 'API Integration', Status: 'Not Started', Owner: 'Paul', DueDate: '2026-06-01' },
  { Title: 'Security Audit', Status: 'Complete', Owner: 'IT', DueDate: '2026-03-01' }
];

// Mock Obsidian data (some overlap, some unique)
const obsidianProjects = [
  { Title: 'Website Redesign', Status: 'In Progress' },
  { Title: 'Data Migration', Status: 'Planning' },
  { Title: 'Documentation Update', Status: 'In Progress' },
  { Title: 'Team Training', Status: 'Not Started' }
];

// Write mock CSVs
const spCsv = stringify(spProjects, { header: true });
const obsCsv = stringify(obsidianProjects, { header: true });

writeFileSync(join(testDir, 'mock-sharepoint.csv'), spCsv);
writeFileSync(join(testDir, 'mock-obsidian.csv'), obsCsv);

// Write mock Obsidian markdown
const markdown = `# Team Projects

> Last sync: 2026-03-23T12:00:00.000Z

| Title | Status |
| --- | --- |
| Website Redesign | In Progress |
| Data Migration | Planning |
| Documentation Update | In Progress |
| Team Training | Not Started |
`;

writeFileSync(join(testDir, 'mock-obsidian.md'), markdown);

console.log('✅ Test data created in tmp/test/');
console.log('\nMock SharePoint projects:', spProjects.length);
console.log('Mock Obsidian projects:', obsidianProjects.length);

console.log('\nExpected results:');
console.log('  - Only in SharePoint: API Integration, Security Audit');
console.log('  - Only in Obsidian: Documentation Update, Team Training');
console.log('  - In both: Website Redesign, Data Migration');

console.log('\nTo test comparison:');
console.log('  node scripts/compare-csv.js tmp/test/mock-sharepoint.csv tmp/test/mock-obsidian.csv');

console.log('\nTo test Obsidian parsing:');
console.log('  node scripts/parse-obsidian.js tmp/test/mock-obsidian.md tmp/test/parsed.csv');
