const axios = require('axios');
const { execFile, spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const os = require('os');
require('dotenv').config();

const JUDGE0_URL = process.env.JUDGE0_API_URL || '';

// Language ID mapping for Judge0
const LANGUAGE_IDS = {
  'python': 71,
  'java': 62,
  'cpp': 54,
  'javascript': 63
};

// ========== LOCAL EXECUTION ENGINE ==========

function createTempFile(ext, content) {
  const tmpDir = os.tmpdir();
  const filename = `leetmax_${Date.now()}_${Math.random().toString(36).slice(2)}${ext}`;
  const filepath = path.join(tmpDir, filename);
  fs.writeFileSync(filepath, content, 'utf8');
  return filepath;
}

function cleanupFiles(...files) {
  files.forEach(f => { try { if (f) fs.unlinkSync(f); } catch(e) {} });
}

function runProcess(cmd, args, stdin, timeoutMs = 10000) {
  return new Promise((resolve) => {
    const startTime = Date.now();
    let stdout = '', stderr = '';
    let killed = false;

    const proc = spawn(cmd, args, {
      timeout: timeoutMs,
      stdio: ['pipe', 'pipe', 'pipe'],
      windowsHide: true
    });

    if (stdin) {
      proc.stdin.write(stdin);
      proc.stdin.end();
    } else {
      proc.stdin.end();
    }

    proc.stdout.on('data', d => { stdout += d.toString(); });
    proc.stderr.on('data', d => { stderr += d.toString(); });

    const timer = setTimeout(() => {
      killed = true;
      try { proc.kill('SIGKILL'); } catch(e) {}
    }, timeoutMs);

    proc.on('close', (code) => {
      clearTimeout(timer);
      const elapsed = ((Date.now() - startTime) / 1000).toFixed(3);
      resolve({
        stdout: stdout.trim(),
        stderr: stderr.trim(),
        exitCode: code,
        time: elapsed,
        killed
      });
    });

    proc.on('error', (err) => {
      clearTimeout(timer);
      resolve({
        stdout: '',
        stderr: err.message,
        exitCode: 1,
        time: '0',
        killed: false
      });
    });
  });
}

async function executeLocally(sourceCode, language, stdin, timeLimitSec = 10) {
  const timeoutMs = timeLimitSec * 1000;

  if (language === 'python') {
    const filePath = createTempFile('.py', sourceCode);
    try {
      const result = await runProcess('python', [filePath], stdin, timeoutMs);
      return formatLocalResult(result);
    } finally {
      cleanupFiles(filePath);
    }
  }

  if (language === 'javascript') {
    const filePath = createTempFile('.js', sourceCode);
    try {
      const result = await runProcess('node', [filePath], stdin, timeoutMs);
      return formatLocalResult(result);
    } finally {
      cleanupFiles(filePath);
    }
  }

  if (language === 'java') {
    // Extract class name (default to Main)
    const classMatch = sourceCode.match(/public\s+class\s+(\w+)/);
    const className = classMatch ? classMatch[1] : 'Main';
    const tmpDir = path.join(os.tmpdir(), `leetmax_java_${Date.now()}`);
    fs.mkdirSync(tmpDir, { recursive: true });
    const filePath = path.join(tmpDir, `${className}.java`);
    fs.writeFileSync(filePath, sourceCode, 'utf8');

    try {
      // Compile
      const compileResult = await runProcess('javac', [filePath], null, 15000);
      if (compileResult.exitCode !== 0) {
        return {
          stdout: null,
          stderr: null,
          compile_output: compileResult.stderr || compileResult.stdout,
          status: { id: 6, description: 'Compilation Error' },
          time: compileResult.time,
          memory: 0
        };
      }
      // Run
      const result = await runProcess('java', ['-cp', tmpDir, className], stdin, timeoutMs);
      return formatLocalResult(result);
    } finally {
      cleanupFiles(filePath, path.join(tmpDir, `${className}.class`));
      try { fs.rmdirSync(tmpDir); } catch(e) {}
    }
  }

  if (language === 'cpp') {
    const srcPath = createTempFile('.cpp', sourceCode);
    const outPath = srcPath.replace('.cpp', os.platform() === 'win32' ? '.exe' : '.out');
    try {
      // Compile
      const compileResult = await runProcess('g++', [srcPath, '-o', outPath, '-std=c++17'], null, 15000);
      if (compileResult.exitCode !== 0) {
        return {
          stdout: null,
          stderr: null,
          compile_output: compileResult.stderr || compileResult.stdout,
          status: { id: 6, description: 'Compilation Error' },
          time: compileResult.time,
          memory: 0
        };
      }
      // Run
      const result = await runProcess(outPath, [], stdin, timeoutMs);
      return formatLocalResult(result);
    } finally {
      cleanupFiles(srcPath, outPath);
    }
  }

  throw new Error(`Unsupported language: ${language}`);
}

function formatLocalResult(result) {
  if (result.killed) {
    return {
      stdout: result.stdout || null,
      stderr: 'Time limit exceeded',
      compile_output: null,
      status: { id: 5, description: 'Time Limit Exceeded' },
      time: result.time,
      memory: 0
    };
  }

  if (result.exitCode !== 0) {
    return {
      stdout: result.stdout || null,
      stderr: result.stderr || 'Runtime error',
      compile_output: null,
      status: { id: 11, description: 'Runtime Error (NZEC)' },
      time: result.time,
      memory: 0
    };
  }

  return {
    stdout: result.stdout || '',
    stderr: result.stderr || null,
    compile_output: null,
    status: { id: 3, description: 'Accepted' },
    time: result.time,
    memory: 0
  };
}

// ========== JUDGE0 API (FALLBACK) ==========

async function submitToJudge0(sourceCode, languageId, stdin, timeLimit = 5, memoryLimit = 128000) {
  const response = await axios.post(`${JUDGE0_URL}/submissions?base64_encoded=false&wait=true`, {
    source_code: sourceCode,
    language_id: languageId,
    stdin: stdin || '',
    cpu_time_limit: timeLimit,
    memory_limit: memoryLimit
  }, {
    headers: { 'Content-Type': 'application/json' },
    timeout: 30000
  });
  return response.data;
}

// ========== MAIN SUBMIT FUNCTION ==========

async function submitCode(sourceCode, languageIdOrName, stdin, timeLimit = 5, memoryLimit = 128000) {
  // Determine language name from ID or string
  let langName = languageIdOrName;
  if (typeof languageIdOrName === 'number') {
    const idToName = { 71: 'python', 62: 'java', 54: 'cpp', 63: 'javascript' };
    langName = idToName[languageIdOrName] || 'python';
  }

  // Try local execution first (fast, reliable, no external deps)
  try {
    console.log(`⚡ Running ${langName} code locally...`);
    const result = await executeLocally(sourceCode, langName.toLowerCase(), stdin, timeLimit);
    return result;
  } catch (localErr) {
    console.warn('Local execution failed:', localErr.message);
  }

  // Fallback to Judge0 API if configured
  if (JUDGE0_URL) {
    try {
      console.log(`🌐 Falling back to Judge0 API...`);
      const languageId = typeof languageIdOrName === 'number' ? languageIdOrName : getLanguageId(languageIdOrName);
      return await submitToJudge0(sourceCode, languageId, stdin, timeLimit, memoryLimit);
    } catch (judge0Err) {
      console.error('Judge0 API error:', judge0Err.message);
    }
  }

  throw new Error('Code execution failed. Make sure Python/Node.js/Java/g++ are installed locally.');
}

function getLanguageId(language) {
  return LANGUAGE_IDS[language.toLowerCase()] || 71;
}

function mapStatus(statusId) {
  switch (statusId) {
    case 3: return 'accepted';
    case 4: return 'wrong_answer';
    case 5: return 'time_limit_exceeded';
    case 6: return 'compilation_error';
    case 7: case 8: case 9: case 10: case 11: case 12: return 'runtime_error';
    default: return 'wrong_answer';
  }
}

module.exports = { submitCode, getLanguageId, mapStatus, LANGUAGE_IDS };
