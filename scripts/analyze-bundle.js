#!/usr/bin/env node

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🔍 Analyzing bundle size and performance...\n');

// Run build
console.log('📦 Building application...');
try {
  execSync('npm run build', { stdio: 'inherit' });
  console.log('✅ Build completed successfully\n');
} catch (error) {
  console.error('❌ Build failed:', error.message);
  process.exit(1);
}

// Analyze bundle size
const distPath = path.join(__dirname, '../dist');
if (fs.existsSync(distPath)) {
  console.log('📊 Bundle Analysis:');
  
  const analyzeDirectory = (dir, prefix = '') => {
    const items = fs.readdirSync(dir);
    let totalSize = 0;
    
    items.forEach(item => {
      const itemPath = path.join(dir, item);
      const stats = fs.statSync(itemPath);
      
      if (stats.isDirectory()) {
        const subSize = analyzeDirectory(itemPath, prefix + '  ');
        totalSize += subSize;
      } else {
        const sizeKB = Math.round(stats.size / 1024);
        totalSize += stats.size;
        console.log(`${prefix}📄 ${item}: ${sizeKB}KB`);
      }
    });
    
    return totalSize;
  };
  
  const totalSize = analyzeDirectory(distPath);
  const totalSizeMB = Math.round(totalSize / (1024 * 1024) * 100) / 100;
  
  console.log(`\n📈 Total bundle size: ${totalSizeMB}MB`);
  
  // Performance recommendations
  console.log('\n🚀 Performance Recommendations:');
  console.log('• Use React.memo() for components that receive stable props');
  console.log('• Implement code splitting for large components');
  console.log('• Optimize images and assets');
  console.log('• Use lazy loading for non-critical components');
  console.log('• Consider using React.lazy() for route-based splitting');
  
  // Check for large files
  const checkLargeFiles = (dir, threshold = 100) => {
    const items = fs.readdirSync(dir);
    items.forEach(item => {
      const itemPath = path.join(dir, item);
      const stats = fs.statSync(itemPath);
      
      if (stats.isFile() && stats.size > threshold * 1024) {
        const sizeKB = Math.round(stats.size / 1024);
        console.log(`⚠️  Large file detected: ${item} (${sizeKB}KB)`);
      }
    });
  };
  
  console.log('\n🔍 Checking for large files (>100KB):');
  checkLargeFiles(distPath);
  
} else {
  console.log('❌ Dist directory not found. Build may have failed.');
}

console.log('\n✨ Bundle analysis complete!');