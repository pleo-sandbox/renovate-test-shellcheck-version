import { execSync } from 'child_process';
import { existsSync, mkdirSync, chmodSync } from 'fs';
import { platform, arch } from 'os';
import { join } from 'path';

const SHELLCHECK_VERSION = 'v0.11.0';

function getPlatformInfo(): { platformName: string; archName: string } {
  const osPlatform = platform();
  const osArch = arch();

  let platformName: string;
  let archName: string;

  switch (osPlatform) {
    case 'darwin':
      platformName = 'darwin';
      break;
    case 'linux':
      platformName = 'linux';
      break;
    default:
      throw new Error(`Unsupported platform: ${osPlatform}`);
  }

  switch (osArch) {
    case 'x64':
      archName = 'x86_64';
      break;
    case 'arm64':
      archName = 'aarch64';
      break;
    default:
      throw new Error(`Unsupported architecture: ${osArch}`);
  }

  return { platformName, archName };
}

function getShellCheckPath(): string {
  // From tests/setup -> project root is two levels up
  const projectRoot = join(__dirname, '..', '..');
  const binDir = join(projectRoot, 'bin');

  return join(binDir, 'shellcheck');
}

function getBinDir(): string {
  const projectRoot = join(__dirname, '..', '..');
  return join(projectRoot, 'bin');
}

export function installShellCheck(): void {
  const shellcheckPath = getShellCheckPath();
  const binDir = getBinDir();

  console.log('Checking for ShellCheck installation...');

  if (existsSync(shellcheckPath)) {
    console.log('ShellCheck already installed at:', shellcheckPath);
    return;
  }

  console.log('Installing ShellCheck from official GitHub releases...');

  const { platformName, archName } = getPlatformInfo();
  const fileName = `shellcheck-${SHELLCHECK_VERSION}.${platformName}.${archName}.tar.xz`;
  const downloadUrl = `https://github.com/koalaman/shellcheck/releases/download/${SHELLCHECK_VERSION}/${fileName}`;

  console.log(`Downloading ShellCheck ${SHELLCHECK_VERSION} for ${platformName}-${archName}...`);

  if (!existsSync(binDir)) {
    mkdirSync(binDir, { recursive: true });
  }

  const tempDir = join(binDir, 'temp');
  if (!existsSync(tempDir)) {
    mkdirSync(tempDir, { recursive: true });
  }

  const tempFile = join(tempDir, fileName);

  try {
    execSync(`curl -L -o "${tempFile}" "${downloadUrl}"`, { stdio: 'inherit' });

    console.log('Download complete. Extracting...');

    execSync(`tar -xJf "${tempFile}" -C "${tempDir}"`, { stdio: 'inherit' });

    const extractedBinary = join(tempDir, `shellcheck-${SHELLCHECK_VERSION}`, 'shellcheck');
    execSync(`mv "${extractedBinary}" "${shellcheckPath}"`, { stdio: 'inherit' });

    chmodSync(shellcheckPath, 0o755);

    execSync(`rm -rf "${tempDir}"`, { stdio: 'inherit' });

    console.log('ShellCheck installed successfully!');

    console.log('Location:', shellcheckPath);

    const version = execSync(`"${shellcheckPath}" --version`, { encoding: 'utf8' });

    console.log('\n' + version);
  } catch (error) {
    console.error('Failed to install ShellCheck:', (error as Error).message);
    process.exit(1);
  }
}

// Run installation when executed as part of Jest setup
installShellCheck();
