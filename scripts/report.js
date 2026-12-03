'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const projectRoot = path.resolve(__dirname, '..');
const reportDir = path.join(projectRoot, 'reports');
const coverageDir = path.join(reportDir, 'coverage');
const outputFile = path.join(reportDir, 'test-output.txt');
const jestBin = require.resolve('jest/bin/jest');

fs.mkdirSync(reportDir, { recursive: true });
const result = spawnSync(process.execPath, [
  jestBin,
  '--verbose',
  '--coverage',
  '--coverageProvider=v8',
  `--coverageDirectory=${coverageDir}`,
  '--coverageReporters=html',
  '--coverageReporters=text'
], {
  cwd: projectRoot,
  encoding: 'utf8',
  maxBuffer: 10 * 1024 * 1024
});

let output = '';
if (result.stdout) output += result.stdout;
if (result.stderr) output += result.stderr;
if (result.error) output += `${result.error.message}\n`;
fs.writeFileSync(outputFile, output, 'utf8');
process.stdout.write(output);
process.exitCode = result.status === null ? 1 : result.status;
