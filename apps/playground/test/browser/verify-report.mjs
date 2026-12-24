import { argv } from 'node:process';
import { readReport, summaryLine } from './report.mjs';

console.log(summaryLine(readReport(argv[2], Number(argv[3]))));
