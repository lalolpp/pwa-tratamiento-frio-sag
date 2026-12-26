import { execSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = process.cwd();
const androidDir = path.join(root, 'android');

function run(cmd, cwd = root) {
  console.log(`\n> ${cmd}`);
  execSync(cmd, { stdio: 'inherit', cwd, env: process.env });
}

function findAndroidSdk() {
  const candidates = [
    process.env.ANDROID_HOME,
    process.env.ANDROID_SDK_ROOT,
    process.platform === 'win32' && process.env.LOCALAPPDATA ? path.join(process.env.LOCALAPPDATA, 'Android', 'Sdk') : null,
    path.join(os.homedir(), 'Android', 'Sdk'),
    path.join(os.homedir(), 'Library', 'Android', 'sdk'),
  ].filter(Boolean);
  return candidates.find(p => fs.existsSync(p)) || null;
}

const sdk = findAndroidSdk();
if (sdk) {
  process.env.ANDROID_HOME = sdk;
  process.env.ANDROID_SDK_ROOT = sdk;
  const escaped = sdk.replace(/\\/g, '\\\\');
  fs.writeFileSync(path.join(androidDir, 'local.properties'), `sdk.dir=${escaped}\n`);
  console.log(`Android SDK: ${sdk}`);
} else {
  console.warn('No se encontró el Android SDK. Gradle intentará usar las variables de entorno.');
}

function getJavaMajor(javaHome) {
  try {
    const release = fs.readFileSync(path.join(javaHome, 'release'), 'utf8');
    const match = release.match(/JAVA_VERSION="(\d+)/);
    return match ? parseInt(match[1], 10) : null;
  } catch {
    return null;
  }
}

function findJava21() {
  const candidates = [];
  if (process.env.JAVA_HOME) candidates.push(process.env.JAVA_HOME);
  try {
    const out = execSync('java -XshowSettings:properties -version 2>&1', { encoding: 'utf8' });
    const match = out.match(/java\.home\s*=\s*(.+)/);
    if (match) candidates.push(match[1].trim());
  } catch {
    // Sin java en el PATH.
  }
  const installDirs = process.platform === 'win32'
    ? ['C:\\Program Files\\Eclipse Adoptium', 'C:\\Program Files\\Java', 'C:\\Program Files\\Microsoft']
    : process.platform === 'darwin'
      ? ['/Library/Java/JavaVirtualMachines']
      : ['/usr/lib/jvm'];
  for (const dir of installDirs) {
    if (!fs.existsSync(dir)) continue;
    for (const entry of fs.readdirSync(dir)) {
      candidates.push(path.join(dir, entry));
    }
  }
  return candidates.find(home => {
    const major = getJavaMajor(home);
    return major !== null && major >= 21;
  }) || null;
}

const javaHome = findJava21();
if (javaHome) {
  process.env.JAVA_HOME = javaHome;
  process.env.PATH = `${path.join(javaHome, 'bin')}${path.delimiter}${process.env.PATH || ''}`;
  console.log(`Java: ${javaHome}`);
} else {
  console.warn('No se encontró Java 21 o superior. Capacitor necesita Java 21.');
}

run('npm run build');
run('npx cap sync android');

const gradlew = process.platform === 'win32' ? '.\\gradlew.bat' : './gradlew';
run(`${gradlew} assembleDebug`, androidDir);

const apkSource = path.join(androidDir, 'app', 'build', 'outputs', 'apk', 'debug', 'app-debug.apk');
if (!fs.existsSync(apkSource)) {
  throw new Error(`No se generó el APK en ${apkSource}`);
}

const outDir = path.join(root, 'release');
fs.mkdirSync(outDir, { recursive: true });
const apkDest = path.join(outDir, 'TratamientoFrioSAG.apk');
fs.copyFileSync(apkSource, apkDest);
console.log(`\nAPK listo: ${apkDest}`);
