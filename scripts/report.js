'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const projectRoot = path.resolve(__dirname, '..');
const reportsDirectory = path.join(projectRoot, 'reports');
const coverageDirectory = path.join(reportsDirectory, 'coverage');
const outputFile = path.join(reportsDirectory, 'test-output.txt');
const jestCli = path.join(projectRoot, 'node_modules', 'jest', 'bin', 'jest.js');

fs.mkdirSync(reportsDirectory, { recursive: true });

const result = spawnSync(process.execPath, [
  jestCli,
  '--verbose',
  '--coverage',
  '--coverageProvider=v8',
  '--coverageReporters',
  'text',
  'html',
  'lcov',
  `--coverageDirectory=${coverageDirectory}`
], {
  cwd: projectRoot,
  encoding: 'utf8',
  maxBuffer: 10 * 1024 * 1024
});

let output = `${result.stdout || ''}${result.stderr || ''}`;
if (result.error) output += `\nGagal menjalankan Jest: ${result.error.message}\n`;
fs.writeFileSync(outputFile, output, 'utf8');
process.stdout.write(output);

if (result.error) process.exitCode = 1;
else if (typeof result.status === 'number') process.exitCode = result.status;
else process.exitCode = 1;
