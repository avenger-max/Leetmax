// Code quality and complexity analysis service

function analyzeCodeQuality(code, language, runtimeMs, memoryKb) {
  const lines = code.split('\n').filter(l => l.trim().length > 0);
  
  // Correctness is determined by test results (passed externally)
  // Here we analyze efficiency, readability, and estimate complexity

  // Readability score (0-100)
  let readability = 100;
  const avgLineLength = lines.reduce((sum, l) => sum + l.length, 0) / Math.max(lines.length, 1);
  if (avgLineLength > 100) readability -= 20;
  else if (avgLineLength > 80) readability -= 10;
  
  // Check for comments
  const commentPatterns = {
    'python': /^\s*#/,
    'javascript': /^\s*\/\//,
    'java': /^\s*\/\//,
    'cpp': /^\s*\/\//
  };
  const commentPattern = commentPatterns[language] || /^\s*\/\//;
  const commentLines = lines.filter(l => commentPattern.test(l)).length;
  if (commentLines === 0 && lines.length > 5) readability -= 10;
  
  // Check for meaningful variable names (heuristic: single-char vars)
  const singleCharVars = (code.match(/\b[a-z]\b\s*=/g) || []).length;
  if (singleCharVars > 3) readability -= 15;
  
  // Check for proper indentation
  const indentedLines = lines.filter(l => /^\s{2,}/.test(l)).length;
  if (indentedLines < lines.length * 0.2 && lines.length > 3) readability -= 10;
  
  readability = Math.max(0, Math.min(100, readability));
  
  // Efficiency score based on runtime and memory
  let efficiency = 100;
  if (runtimeMs > 2000) efficiency -= 40;
  else if (runtimeMs > 1000) efficiency -= 25;
  else if (runtimeMs > 500) efficiency -= 15;
  else if (runtimeMs > 100) efficiency -= 5;
  
  if (memoryKb > 100000) efficiency -= 20;
  else if (memoryKb > 50000) efficiency -= 10;
  else if (memoryKb > 20000) efficiency -= 5;
  
  efficiency = Math.max(0, Math.min(100, efficiency));
  
  // Estimate time complexity (heuristic)
  const timeComplexity = estimateTimeComplexity(code, language);
  
  return {
    readability,
    efficiency,
    timeComplexity,
    runtimeMs,
    memoryKb,
    linesOfCode: lines.length,
    commentRatio: lines.length > 0 ? (commentLines / lines.length * 100).toFixed(1) : 0
  };
}

function estimateTimeComplexity(code, language) {
  const nestedLoops = countNestedLoops(code);
  const hasRecursion = /function\s+\w+|def\s+\w+/.test(code) && 
                       (code.match(/\b(\w+)\s*\(/g) || []).length > 2;
  const hasSorting = /\.sort|sorted|Arrays\.sort|sort\(/.test(code);
  const hasBinarySearch = /mid|binary|bisect|lo.*hi|left.*right/.test(code);
  
  if (nestedLoops >= 3) return 'O(n³)';
  if (nestedLoops === 2) return 'O(n²)';
  if (hasSorting) return 'O(n log n)';
  if (hasBinarySearch) return 'O(log n)';
  if (nestedLoops === 1) return 'O(n)';
  if (hasRecursion) return 'O(2^n)';
  return 'O(n)';
}

function countNestedLoops(code) {
  const lines = code.split('\n');
  let maxDepth = 0;
  let currentDepth = 0;
  
  for (const line of lines) {
    if (/\b(for|while)\b/.test(line)) {
      currentDepth++;
      maxDepth = Math.max(maxDepth, currentDepth);
    }
    if (/^\s*\}/.test(line) || /^\s*$/.test(line)) {
      // Simple heuristic - not perfect but gives reasonable estimates
    }
  }
  
  // Reset based on indentation
  const loopLines = lines.filter(l => /\b(for|while)\b/.test(l));
  if (loopLines.length <= 1) return loopLines.length;
  
  let depths = loopLines.map(l => {
    const indent = l.match(/^\s*/)[0].length;
    return indent;
  });
  
  let nested = 1;
  for (let i = 1; i < depths.length; i++) {
    if (depths[i] > depths[i-1]) nested++;
  }
  
  return Math.min(nested, 3);
}

module.exports = { analyzeCodeQuality, estimateTimeComplexity };
