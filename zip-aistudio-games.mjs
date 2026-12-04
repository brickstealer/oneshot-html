#!/usr/bin/env node
import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';
import { FRAMEWORK_OUTPUT_CANDIDATES } from './scripts/lib/constants.mjs';
import { isCommandAvailable } from './scripts/lib/builder.mjs';
import { discoverWorkspace, filterProjects } from './scripts/lib/discover.mjs';
import { copyFilteredTree, ensureDir, pathExists, readTextOptional, toPosixPath } from './scripts/lib/fs-utils.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = __dirname;

const PRECOMPRESSED_EXTS = new Set([
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
  '.gif',
  '.avif',
  '.woff',
  '.woff2',
  '.mp3',
  '.ogg',
  '.mp4',
  '.webm',
  '.gz',
  '.br',
  '.zip',
]);

// Standard IEEE 802.3 CRC-32 lookup table
const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(buffer) {
  let crc = 0xffffffff;
  for (let i = 0; i < buffer.length; i++) {
    crc = CRC32_TABLE[(crc ^ buffer[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function toDosTimeDate(date) {
  const year = Math.max(1980, date.getFullYear());
  const dosTime =
    ((date.getHours() & 0x1f) << 11) |
    ((date.getMinutes() & 0x3f) << 5) |
    ((date.getSeconds() >> 1) & 0x1f);
  const dosDate =
    (((year - 1980) & 0x7f) << 9) |
    (((date.getMonth() + 1) & 0x0f) << 5) |
    (date.getDate() & 0x1f);
  return { dosTime, dosDate };
}

/**
 * Recursively collects all files in a directory with POSIX relative paths.
 */
async function collectFiles(dir, baseDir = dir, results = []) {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  entries.sort((a, b) => a.name.localeCompare(b.name));

  for (const entry of entries) {
    if (entry.isSymbolicLink()) {
      continue;
    }
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      await collectFiles(fullPath, baseDir, results);
    } else if (entry.isFile()) {
      results.push({
        absPath: fullPath,
        zipPath: toPosixPath(path.relative(baseDir, fullPath)),
      });
    }
  }
  return results;
}

/**
 * Writes a standard ZIP archive from a directory without requiring external CLI tools.
 */
async function createZipFromDir(sourceDir, zipFilePath) {
  const files = await collectFiles(sourceDir);
  const localChunks = [];
  const centralChunks = [];
  let offset = 0;

  for (const file of files) {
    const rawData = await fs.readFile(file.absPath);
    const stat = await fs.stat(file.absPath);
    const { dosTime, dosDate } = toDosTimeDate(stat.mtime);
    const nameBuf = Buffer.from(file.zipPath, 'utf8');
    const crc = crc32(rawData);

    const ext = path.extname(file.zipPath).toLowerCase();
    let method = 0; // STORE
    let payload = rawData;

    if (!PRECOMPRESSED_EXTS.has(ext) && rawData.length > 64) {
      const deflated = zlib.deflateRawSync(rawData, { level: 6 });
      if (deflated.length < rawData.length) {
        method = 8; // DEFLATE
        payload = deflated;
      }
    }

    const flags = 0x0800; // UTF-8 filename

    // Local File Header (30 bytes + filename)
    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0);
    localHeader.writeUInt16LE(20, 4); // version needed: 2.0
    localHeader.writeUInt16LE(flags, 6);
    localHeader.writeUInt16LE(method, 8);
    localHeader.writeUInt16LE(dosTime, 10);
    localHeader.writeUInt16LE(dosDate, 12);
    localHeader.writeUInt32LE(crc, 14);
    localHeader.writeUInt32LE(payload.length, 18);
    localHeader.writeUInt32LE(rawData.length, 22);
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28); // extra length

    localChunks.push(localHeader, nameBuf, payload);

    // Central Directory Header (46 bytes + filename)
    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0);
    centralHeader.writeUInt16LE(0x0314, 4); // version made by: Unix, 2.0
    centralHeader.writeUInt16LE(20, 6); // version needed: 2.0
    centralHeader.writeUInt16LE(flags, 8);
    centralHeader.writeUInt16LE(method, 10);
    centralHeader.writeUInt16LE(dosTime, 12);
    centralHeader.writeUInt16LE(dosDate, 14);
    centralHeader.writeUInt32LE(crc, 16);
    centralHeader.writeUInt32LE(payload.length, 20);
    centralHeader.writeUInt32LE(rawData.length, 24);
    centralHeader.writeUInt16LE(nameBuf.length, 28);
    centralHeader.writeUInt16LE(0, 30); // extra length
    centralHeader.writeUInt16LE(0, 32); // comment length
    centralHeader.writeUInt16LE(0, 34); // disk number start
    centralHeader.writeUInt16LE(0, 36); // internal attrs
    centralHeader.writeUInt32LE((0o100644 << 16) >>> 0, 38); // external attrs (regular file)
    centralHeader.writeUInt32LE(offset, 42);

    centralChunks.push(centralHeader, nameBuf);
    offset += localHeader.length + nameBuf.length + payload.length;
  }

  const centralDirBuf = Buffer.concat(centralChunks);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4); // disk number
  eocd.writeUInt16LE(0, 6); // disk with central dir
  eocd.writeUInt16LE(files.length, 8);
  eocd.writeUInt16LE(files.length, 10);
  eocd.writeUInt32LE(centralDirBuf.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20); // comment length

  await ensureDir(path.dirname(zipFilePath));
  await fs.writeFile(zipFilePath, Buffer.concat([...localChunks, centralDirBuf, eocd]));
  return files.length;
}

function runProcess(command, args, { cwd, env, shell = false }) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd,
      env,
      shell,
      stdio: 'inherit',
    });
    child.on('error', reject);
    child.on('close', (code) => {
      if (code === 0) {
        resolve();
      } else {
        reject(new Error(`Command "${[command, ...args].join(' ')}" exited with code ${code}`));
      }
    });
  });
}

function resolvePackageManager(project) {
  const preferred = project.packageManager?.name ?? 'npm';
  if (isCommandAvailable(preferred)) {
    return { pm: preferred, fellBack: false };
  }
  if (!isCommandAvailable('npm')) {
    throw new Error('Neither preferred package manager nor "npm" was found in PATH.');
  }
  console.warn(`  [warn] "${preferred}" not found in PATH, falling back to "npm".`);
  return { pm: 'npm', fellBack: true };
}

async function shouldPassViteRelativeBaseFlag(project) {
  if (project.framework !== 'vite') {
    return false;
  }
  const buildScript = project.pkgJson?.scripts?.build ?? '';
  if (!/\bvite\s+build\b/.test(buildScript) || /\bvite\s+build\b[^;&|]*(?:&&|\|\||;)/.test(buildScript)) {
    return false;
  }
  for (const name of ['vite.config.ts', 'vite.config.mjs', 'vite.config.js']) {
    const text = await readTextOptional(path.join(project.absPath, name));
    if (text && /(?:\bbase\s*:|\{\s*base\b|,\s*base\b)/.test(text)) {
      return false;
    }
  }
  return true;
}

async function resolveBuildOutputDir(project) {
  if (project.config?.outputDir) {
    const explicitDir = path.resolve(project.absPath, project.config.outputDir);
    if (await pathExists(explicitDir)) {
      return explicitDir;
    }
    throw new Error(`Configured outputDir "${project.config.outputDir}" does not exist after build.`);
  }
  const candidates =
    FRAMEWORK_OUTPUT_CANDIDATES[project.framework] ?? FRAMEWORK_OUTPUT_CANDIDATES.node;
  for (const candidate of candidates) {
    const candidatePath = path.join(project.absPath, candidate);
    if (await pathExists(candidatePath)) {
      return candidatePath;
    }
  }
  throw new Error(
    `Could not locate build output directory for ${project.id}. Checked: ${candidates.join(', ')}`,
  );
}

/**
 * Rewrites Next.js static export root-relative `/_next/...` and `/...` links to relative paths
 * so the bundle can be hosted under any arbitrary URL subpath.
 */
async function rewriteNextExportToRelative(stageDir) {
  const files = await collectFiles(stageDir);

  for (const file of files) {
    const ext = path.extname(file.zipPath).toLowerCase();
    if (!['.html', '.css', '.js', '.txt'].includes(ext)) {
      continue;
    }

    const depth = file.zipPath.split('/').length - 1;
    const rootPrefix = depth === 0 ? './' : '../'.repeat(depth);

    const original = await fs.readFile(file.absPath, 'utf8');
    let updated = original;

    if (ext === '.html') {
      // Rewrite standard HTML attributes and inline Next.js RSC/hydration script references
      updated = updated.replace(/(["']|\\")\/_next\//g, `$1${rootPrefix}_next/`);
      updated = updated.replace(/\b(href|src)=(["'])\/(?!\/)/g, `$1=$2${rootPrefix}`);
    } else if (ext === '.css') {
      updated = updated.replace(/url\(\s*(["']?)\/_next\//g, `url($1${rootPrefix}_next/`);
      updated = updated.replace(/url\(\s*(["']?)\/(?!\/)/g, `url($1${rootPrefix}`);
    } else if (ext === '.js') {
      // Browser JS dynamic chunk loading (webpack publicPath, etc.) resolves relative to document URL
      updated = updated.replace(/(["'])\/_next\//g, '$1./_next/');
    } else if (ext === '.txt') {
      updated = updated.replace(/(["'])\/_next\//g, `$1${rootPrefix}_next/`);
    }

    if (updated !== original) {
      await fs.writeFile(file.absPath, updated, 'utf8');
    }
  }
}

/**
 * Finds all PNG screenshots inside a project's `.aistudio` directory and picks one at random.
 */
async function pickRandomAistudioScreenshot(projectAbsPath) {
  const aistudioMetaDir = path.join(projectAbsPath, '.aistudio');
  if (!(await pathExists(aistudioMetaDir))) {
    return null;
  }

  const pngFiles = [];

  async function walk(dir) {
    const entries = await fs.readdir(dir, { withFileTypes: true });
    for (const entry of entries) {
      if (entry.isSymbolicLink()) {
        continue;
      }
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        await walk(fullPath);
      } else if (entry.isFile() && /\.png$/i.test(entry.name)) {
        pngFiles.push(fullPath);
      }
    }
  }

  await walk(aistudioMetaDir);
  if (pngFiles.length === 0) {
    return null;
  }

  const chosenIndex = Math.floor(Math.random() * pngFiles.length);
  return {
    absPath: pngFiles[chosenIndex],
    totalCount: pngFiles.length,
  };
}

/**
 * Builds a single aistudio project with relative paths, stages it + preview.png, and zips it.
 */
async function packProject(project, outDir, options) {
  const relUnderAistudio = project.relPath.replace(/^aistudio\//, '');
  const zipName = `${relUnderAistudio.replace(/\//g, '--')}.zip`;
  const zipPath = path.join(outDir, zipName);

  console.log(`\n==> Packing [${project.framework}] ${project.relPath} -> ${path.relative(ROOT_DIR, zipPath)}`);

  const stageDir = await fs.mkdtemp(path.join(os.tmpdir(), `aistudio-zip-${path.basename(project.relPath)}-`));

  try {
    if (project.kind === 'node') {
      const { pm, fellBack } = resolvePackageManager(project);

      // Clean base-path env vars so Vite uses `base: './'` and Next.js builds without a fixed basePath
      const env = { ...process.env, CI: 'true' };
      delete env.PAGES_BASE_PATH;
      delete env.NEXT_PUBLIC_BASE_PATH;
      delete env.PUBLIC_URL;
      delete env.VITE_BASE_PATH;

      const nodeModulesExists = await pathExists(path.join(project.absPath, 'node_modules'));
      if (!(options.skipInstall && nodeModulesExists)) {
        const winShell = process.platform === 'win32';
        const installArgs =
          pm === 'npm'
            ? ['install', '--no-audit', '--no-fund', ...(fellBack ? ['--no-package-lock'] : [])]
            : ['install'];
        console.log(`  -> Installing dependencies with ${pm}...`);
        await runProcess(pm, installArgs, { cwd: project.absPath, env, shell: winShell });
      } else {
        console.log('  -> Skipping install (--skip-install and node_modules present)');
      }

      if (project.framework === 'next') {
        // Clear stale Next.js cache/export so basePath changes don't break next/font or leak old files
        await fs.rm(path.join(project.absPath, '.next'), { recursive: true, force: true });
        await fs.rm(path.join(project.absPath, 'out'), { recursive: true, force: true });
      }

      const winShell = process.platform === 'win32';
      const passViteBase = await shouldPassViteRelativeBaseFlag(project);
      const buildArgs = ['run', 'build', ...(passViteBase ? ['--', '--base=./'] : [])];

      console.log(`  -> Building static bundle with relative paths (${pm})...`);
      await runProcess(pm, buildArgs, { cwd: project.absPath, env, shell: winShell });

      const buildOutputDir = await resolveBuildOutputDir(project);
      const entryFile = project.config?.entry || 'index.html';
      if (!(await pathExists(path.join(buildOutputDir, entryFile)))) {
        throw new Error(`Build output at ${buildOutputDir} does not contain "${entryFile}".`);
      }

      await copyFilteredTree(buildOutputDir, stageDir, (entry) => entry.name !== '.git');

      if (project.framework === 'next') {
        console.log('  -> Rewriting Next.js export URLs to relative paths...');
        await rewriteNextExportToRelative(stageDir);
      }
    } else if (project.kind === 'static-site') {
      await copyFilteredTree(project.absPath, stageDir, (entry) => !entry.name.startsWith('.'));
    } else {
      await fs.copyFile(project.absPath, path.join(stageDir, 'index.html'));
    }

    // Add random preview.png from .aistudio/
    const screenshot = await pickRandomAistudioScreenshot(project.absPath);
    if (screenshot) {
      await fs.copyFile(screenshot.absPath, path.join(stageDir, 'preview.png'));
      console.log(
        `  -> Added preview.png (random 1 of ${screenshot.totalCount}: ${path.basename(screenshot.absPath)})`,
      );
    } else {
      console.warn(`  [warn] No PNG screenshots found in ${project.relPath}/.aistudio`);
    }

    // Quick sanity check on index.html for root-relative paths
    const indexHtml = await readTextOptional(path.join(stageDir, 'index.html'));
    if (indexHtml && /\b(?:src|href)=["']\/(?!\/)/.test(indexHtml)) {
      console.warn(`  [warn] ${project.relPath}/index.html still contains a root-relative src/href attribute.`);
    }

    const fileCount = await createZipFromDir(stageDir, zipPath);
    const stat = await fs.stat(zipPath);
    const sizeKb = (stat.size / 1024).toFixed(1);
    console.log(`  -> Created ${path.relative(ROOT_DIR, zipPath)} (${fileCount} files, ${sizeKb} KB)`);

    return {
      project: project.relPath,
      zipPath: path.relative(ROOT_DIR, zipPath),
      fileCount,
      sizeBytes: stat.size,
      previewSource: screenshot ? path.relative(project.absPath, screenshot.absPath) : null,
    };
  } finally {
    await fs.rm(stageDir, { recursive: true, force: true });
  }
}

function parseCliArgs(argv) {
  const options = {
    outDir: path.join(ROOT_DIR, 'tmp'),
    skipInstall: false,
    project: null,
    help: false,
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') {
      options.help = true;
    } else if (arg === '--skip-install') {
      options.skipInstall = true;
    } else if (arg === '--out-dir' && argv[i + 1]) {
      options.outDir = path.resolve(ROOT_DIR, argv[++i]);
    } else if (arg.startsWith('--out-dir=')) {
      options.outDir = path.resolve(ROOT_DIR, arg.slice('--out-dir='.length));
    } else if (arg === '--project' && argv[i + 1]) {
      options.project = argv[++i];
    } else if (arg.startsWith('--project=')) {
      options.project = arg.slice('--project='.length);
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }

  return options;
}

function printUsage() {
  console.log(`Usage: node zip-aistudio-games.mjs [options]

Builds all games under aistudio/ as static bundles with relative paths,
adds a random preview.png from each game's .aistudio/ folder to the archive root,
and writes <game>.zip archives into tmp/.

Options:
  --project <name>   Pack only a single aistudio game (e.g. trains-1 or aistudio/trains-1)
  --out-dir <dir>    Output directory for .zip files (default: tmp)
  --skip-install     Skip dependency installation if node_modules already exists
  -h, --help         Show this help message
`);
}

async function main() {
  const options = parseCliArgs(process.argv.slice(2));
  if (options.help) {
    printUsage();
    return;
  }

  const workspace = await discoverWorkspace(ROOT_DIR);
  let projects = filterProjects(workspace.projects, 'aistudio');

  if (options.project) {
    const filter = options.project.startsWith('aistudio/')
      ? options.project
      : `aistudio/${options.project}`;
    projects = filterProjects(projects, filter);
  }

  await ensureDir(options.outDir);

  console.log(`Found ${projects.length} aistudio game(s) to pack into ${path.relative(ROOT_DIR, options.outDir) || '.'}/`);

  const summary = [];
  const failures = [];

  for (const project of projects) {
    try {
      const result = await packProject(project, options.outDir, options);
      summary.push(result);
    } catch (error) {
      console.error(`[error] Failed packing ${project.relPath}: ${error.message}`);
      failures.push({ project: project.relPath, error: error.message });
    }
  }

  console.log('\n=== Summary ===');
  for (const item of summary) {
    const sizeKb = (item.sizeBytes / 1024).toFixed(1);
    console.log(`  OK  ${item.zipPath} (${item.fileCount} files, ${sizeKb} KB, preview: ${item.previewSource ?? 'none'})`);
  }
  for (const fail of failures) {
    console.error(`  ERR ${fail.project}: ${fail.error}`);
  }

  if (failures.length > 0) {
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error(`[fatal] ${error.message}`);
  process.exitCode = 1;
});
