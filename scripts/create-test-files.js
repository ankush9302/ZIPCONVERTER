#!/usr/bin/env node

/**
 * Script to generate test files for testing the ZIP converter
 * Run: node scripts/create-test-files.js
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const testDir = path.join(__dirname, '../test-files');

// Create test directory
if (!fs.existsSync(testDir)) {
  fs.mkdirSync(testDir, { recursive: true });
}

console.log('📁 Creating test files...\n');

// 1. Create a sample CSV file
function createCSV() {
  const csvPath = path.join(testDir, 'sample-data.csv');
  const rows = ['Name,Age,City,Country,Occupation'];

  // Generate 1000 rows
  for (let i = 1; i <= 1000; i++) {
    const names = ['John', 'Jane', 'Bob', 'Alice', 'Charlie', 'Diana'];
    const cities = ['New York', 'Los Angeles', 'Chicago', 'Houston', 'Phoenix'];
    const countries = ['USA', 'Canada', 'UK', 'Australia', 'Germany'];
    const jobs = ['Engineer', 'Designer', 'Manager', 'Developer', 'Analyst'];

    const name = names[i % names.length];
    const age = 20 + (i % 50);
    const city = cities[i % cities.length];
    const country = countries[i % countries.length];
    const job = jobs[i % jobs.length];

    rows.push(`${name}${i},${age},${city},${country},${job}`);
  }

  fs.writeFileSync(csvPath, rows.join('\n'));
  const stats = fs.statSync(csvPath);
  console.log(`✅ Created CSV file: ${csvPath}`);
  console.log(`   Size: ${(stats.size / 1024).toFixed(2)} KB\n`);
}

// 2. Create another CSV with different data
function createCSV2() {
  const csvPath = path.join(testDir, 'sales-data.csv');
  const rows = ['Date,Product,Quantity,Price,Total'];

  for (let i = 1; i <= 500; i++) {
    const products = ['Laptop', 'Phone', 'Tablet', 'Monitor', 'Keyboard', 'Mouse'];
    const product = products[i % products.length];
    const quantity = 1 + (i % 10);
    const price = 100 + (i % 900);
    const total = quantity * price;
    const date = `2026-01-${String((i % 28) + 1).padStart(2, '0')}`;

    rows.push(`${date},${product},${quantity},${price},${total}`);
  }

  fs.writeFileSync(csvPath, rows.join('\n'));
  const stats = fs.statSync(csvPath);
  console.log(`✅ Created CSV file: ${csvPath}`);
  console.log(`   Size: ${(stats.size / 1024).toFixed(2)} KB\n`);
}

// 3. Create a mock PDF (text-based for testing)
function createMockPDF() {
  const pdfPath = path.join(testDir, 'sample-document.pdf');

  // PDF structure (simplified)
  const pdfContent = `%PDF-1.4
1 0 obj
<<
/Type /Catalog
/Pages 2 0 R
>>
endobj

2 0 obj
<<
/Type /Pages
/Kids [3 0 R]
/Count 1
>>
endobj

3 0 obj
<<
/Type /Page
/Parent 2 0 R
/Resources <<
/Font <<
/F1 4 0 R
>>
>>
/MediaBox [0 0 612 792]
/Contents 5 0 R
>>
endobj

4 0 obj
<<
/Type /Font
/Subtype /Type1
/BaseFont /Helvetica
>>
endobj

5 0 obj
<<
/Length 100
>>
stream
BT
/F1 24 Tf
100 700 Td
(This is a test PDF document!) Tj
ET
endstream
endobj

xref
0 6
0000000000 65535 f
0000000009 00000 n
0000000058 00000 n
0000000115 00000 n
0000000262 00000 n
0000000341 00000 n
trailer
<<
/Size 6
/Root 1 0 R
>>
startxref
492
%%EOF
`;

  // Repeat content to make it larger (~2MB)
  let largeContent = pdfContent;
  for (let i = 0; i < 100; i++) {
    largeContent += `\n% Padding data ${i}\n`;
    largeContent += 'Lorem ipsum dolor sit amet, consectetur adipiscing elit. '.repeat(100);
  }

  fs.writeFileSync(pdfPath, largeContent);
  const stats = fs.statSync(pdfPath);
  console.log(`✅ Created mock PDF: ${pdfPath}`);
  console.log(`   Size: ${(stats.size / 1024).toFixed(2)} KB`);
  console.log(`   Note: This is a simplified PDF for testing purposes\n`);
}

// Run all generators
try {
  createCSV();
  createCSV2();
  createMockPDF();

  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('✨ Test files created successfully!');
  console.log(`📂 Location: ${testDir}`);
  console.log('\n🚀 Next steps:');
  console.log('   1. Start the server: npm run dev');
  console.log('   2. Open http://localhost:3000');
  console.log('   3. Upload files from the test-files folder');
  console.log('   4. Watch the terminal for detailed logs!');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
} catch (error) {
  console.error('❌ Error creating test files:', error.message);
  process.exit(1);
}
