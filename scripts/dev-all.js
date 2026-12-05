import { spawn } from 'node:child_process';
import readline from 'node:readline';
import path from 'node:path';
import process from 'node:process';

const isWindows = process.platform === 'win32';
const npmCmd = isWindows ? 'npm.cmd' : 'npm';

// ANSI colors for clean terminal logs
const cyan = '\x1b[36m';
const yellow = '\x1b[33m';
const reset = '\x1b[0m';
const bold = '\x1b[1m';
const red = '\x1b[31m';

console.log(`${bold}${yellow}====================================================${reset}`);
console.log(`${bold} 🚀 Starting HireHaat Full Stack (Backend + Frontend)${reset}`);
console.log(`${bold}${yellow}====================================================${reset}\n`);

function runProcess(name, color, dir) {
  const child = spawn(`${npmCmd} run dev`, {
    cwd: path.resolve(dir),
    shell: true,
    stdio: ['inherit', 'pipe', 'pipe'],
    env: { ...process.env, FORCE_COLOR: '1' }
  });

  const rlOut = readline.createInterface({ input: child.stdout });
  rlOut.on('line', (line) => {
    console.log(`${color}[${name}]${reset} ${line}`);
  });

  const rlErr = readline.createInterface({ input: child.stderr });
  rlErr.on('line', (line) => {
    console.error(`${color}[${name}]${reset} ${line}`);
  });

  child.on('close', (code) => {
    if (code !== 0 && code !== null) {
      console.log(`${color}[${name}]${reset} exited with code ${code}`);
    }
  });

  child.on('error', (err) => {
    console.error(`${red}[${name} Error]${reset}`, err);
  });

  return child;
}

const backendProcess = runProcess('backend', cyan, 'backend');
const frontendProcess = runProcess('frontend', yellow, 'frontend');

const shutdown = () => {
  console.log(`\n${bold}Shutting down HireHaat services...${reset}`);
  try {
    if (isWindows) {
      if (backendProcess.pid) spawn('taskkill', ['/pid', backendProcess.pid.toString(), '/f', '/t']);
      if (frontendProcess.pid) spawn('taskkill', ['/pid', frontendProcess.pid.toString(), '/f', '/t']);
    } else {
      if (backendProcess.pid) backendProcess.kill('SIGTERM');
      if (frontendProcess.pid) frontendProcess.kill('SIGTERM');
    }
  } catch (e) {
    // Ignore cleanup errors
  }
  process.exit();
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
