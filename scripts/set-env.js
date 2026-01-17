const fs = require('fs');
const path = require('path');

const environment = process.argv[2];

if (!environment || !['development', 'production'].includes(environment)) {
  console.error('Usage: node scripts/set-env.js [development|production]');
  process.exit(1);
}

const sourceFile = path.join(__dirname, '..', `.env.${environment}`);
const targetFile = path.join(__dirname, '..', '.env');

if (!fs.existsSync(sourceFile)) {
  console.error(`Environment file not found: .env.${environment}`);
  process.exit(1);
}

fs.copyFileSync(sourceFile, targetFile);
console.log(`✓ Environment set to: ${environment}`);
console.log(`✓ Copied .env.${environment} to .env`);
console.log('\nNext steps:');
console.log('1. Restart your Expo development server');
console.log('2. Clear cache if needed: expo start --clear');
