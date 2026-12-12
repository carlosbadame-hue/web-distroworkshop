import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { execFile, spawn } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

const PORT = Number(process.env.PORT || 3010);
const APP_DIR = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const DIST_DIR = path.join(APP_DIR, 'dist');
const WORKSPACE_DIR = path.join(APP_DIR, 'workspace');
const UPLOADS_DIR = path.join(WORKSPACE_DIR, 'uploads');
const PLIES_DIR = path.join(WORKSPACE_DIR, 'plies');
const BUILDS_DIR = path.join(WORKSPACE_DIR, 'builds');
const AGENT_TOKENS_FILE = path.join(WORKSPACE_DIR, 'agent-tokens.json');
const AGENT_QUEUE_FILE = path.join(WORKSPACE_DIR, 'agent-queue.json');

function sha256Hex(raw) {
  return crypto.createHash('sha256').update(String(raw)).digest('hex');
}

function loadJsonArray(filePath) {
  try {
    if (!fs.existsSync(filePath)) return [];
    const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8') || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveJsonArray(filePath, data) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
}

function requireAgentAuth(req, res) {
  const authHeader = String(req.headers['authorization'] || '');
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    sendJson(res, 401, { ok: false, error: 'Falta Bearer token de agente' });
    return null;
  }
  const tokenHash = sha256Hex(match[1].trim());
  const tokens = loadJsonArray(AGENT_TOKENS_FILE);
  const found = tokens.find((t) => t && t.tokenHash === tokenHash && !t.revokedAt);
  if (!found) {
    sendJson(res, 403, { ok: false, error: 'Token de agente invalido o revocado' });
    return null;
  }
  found.lastUsedAt = new Date().toISOString();
  saveJsonArray(AGENT_TOKENS_FILE, tokens);
  return found;
}


function canWritePath(targetPath) {
  try {
    let probe = targetPath;
    while (probe && !fs.existsSync(probe)) {
      const parent = path.dirname(probe);
      if (parent === probe) break;
      probe = parent;
    }
    fs.accessSync(probe, fs.constants.W_OK);
    return true;
  } catch {
    return false;
  }
}

const preferredCandidates = [
  '/media/adam/MICROWARE_1TB1/microware-build',
  '/media/adam/MICROWARE1/glx-boot-out',
  '/media/adam/MICROWARE_1TB/microware-build',
  '/media/adam/MICROWARE/glx-boot-out',
  path.join(WORKSPACE_DIR, 'storage'),
];

const STORAGE_ROOT = preferredCandidates.find((p) => canWritePath(p)) || '/tmp/microware-build';

const TMP_WORK_DIR = path.join(STORAGE_ROOT, 'tmp');
const OUTPUT_DIR = path.join(STORAGE_ROOT, 'out');
const PROJECTS_DIR = path.join(STORAGE_ROOT, 'projects');

const GLX_BOOT_BIN = '/home/adam/Workspace-Soberano/glx-boot-engine/bin';
const PROBE_AND_STAGE = path.join(GLX_BOOT_BIN, 'probe-and-stage.sh');
const APPLY_OVERLAY = path.join(GLX_BOOT_BIN, 'apply-distroworkshop-overlay.sh');
const PACK_HYBRID_ISO = path.join(GLX_BOOT_BIN, 'pack-hybrid-iso.sh');
const BUILDER_ENGINE = '/home/adam/omnibuild-os-main/scripts/builder-engine.sh';
const PLYMASTER_BIN = '/home/adam/Workspace-Soberano/plymaster/bin/plymaster.sh';

for (const dir of [WORKSPACE_DIR, UPLOADS_DIR, PLIES_DIR, BUILDS_DIR, TMP_WORK_DIR, OUTPUT_DIR, PROJECTS_DIR]) {
  fs.mkdirSync(dir, { recursive: true });
}

function sanitizeProjectScope(rawScope) {
  const clean = String(rawScope || 'default')
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return clean || 'default';
}

function getScopedUploadsDir(rawScope) {
  const scope = sanitizeProjectScope(rawScope);
  const dir = path.join(UPLOADS_DIR, scope);
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function isValidBaseSource(p) {
  if (!p || typeof p !== 'string' || !fs.existsSync(p)) return false;
  const st = fs.statSync(p);
  if (st.isFile()) return true;
  if (st.isDirectory()) {
    return (
      fs.existsSync(path.join(p, 'casper')) ||
      fs.existsSync(path.join(p, 'live')) ||
      fs.existsSync(path.join(p, 'boot')) ||
      fs.existsSync(path.join(p, 'isolinux')) ||
      fs.existsSync(path.join(p, 'EFI'))
    );
  }
  return false;
}

function describeBaseEntry(p, fallbackName = '') {
  const st = fs.statSync(p);
  const isDir = st.isDirectory();
  const hasBoot =
    isDir &&
    (fs.existsSync(path.join(p, 'isolinux')) ||
      fs.existsSync(path.join(p, 'boot')) ||
      fs.existsSync(path.join(p, 'EFI')));
  const hasSquashfs =
    isDir &&
    (fs.existsSync(path.join(p, 'casper', 'filesystem.squashfs')) ||
      fs.existsSync(path.join(p, 'live', 'filesystem.squashfs')));

  return {
    id: path.basename(p),
    name: fallbackName || path.basename(p),
    path: p,
    kind: isDir ? 'directory' : 'iso',
    source: p.startsWith('/home/adam/distro-base') ? 'distro-base' : 'local',
    sizeBytes: isDir ? 0 : st.size,
    hasBoot,
    hasSquashfs,
    liveDir: isDir && fs.existsSync(path.join(p, 'live')) ? 'live' : 'casper',
  };
}

function resolveDetectedBases(candidatePath) {
  const candidates = [
    candidatePath,
    '/home/adam/distro-base/lubuntu-26.10-desktop-amd64',
    '/home/adam/distro-base/lubuntu-26.10-desktop-amd64.iso',
    '/home/adam/distro-base/Ylmf_OS_3.0',
    '/home/adam/Downloads/lubuntu-26.10-desktop-amd64.iso',
    '/home/adam/Downloads/Ylmf_OS_3.0.iso',
    '/media/adam/MICROWARE1/glx-boot-out/distroworkshop-hybrid.iso',
    '/media/adam/MICROWARE_1TB1/isos-y-respaldos/astra-stable.iso',
    '/home/adam/Workspace-Soberano/glx-boot-engine/out/glx-boot-motor.iso',
  ].filter((p) => typeof p === 'string' && p.trim().length > 0);

  const seen = new Set();
  const list = [];
  for (const p of candidates) {
    if (!seen.has(p) && isValidBaseSource(p)) {
      seen.add(p);
      list.push(describeBaseEntry(p));
    }
  }
  return list;
}

function listDirFiles(dirPath, scopeLabel = '') {
  if (!fs.existsSync(dirPath)) return [];
  return fs
    .readdirSync(dirPath, { withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => {
      const fullPath = path.join(dirPath, entry.name);
      const stat = fs.statSync(fullPath);
      return {
        filename: entry.name,
        file: entry.name,
        path: fullPath,
        size: stat.size,
        scope: scopeLabel || path.basename(dirPath),
      };
    });
}

function listPliesEntries(dirPath) {
  if (!fs.existsSync(dirPath)) return [];
  const entries = fs.readdirSync(dirPath, { withFileTypes: true });
  const results = [];
  for (const entry of entries) {
    const fullPath = path.join(dirPath, entry.name);
    const stat = fs.statSync(fullPath);
    if (entry.isDirectory()) {
      results.push({ name: entry.name, path: fullPath, kind: 'ply-dir', size: stat.size });
    } else if (entry.isFile()) {
      results.push({ name: entry.name, path: fullPath, kind: 'ply-file', size: stat.size });
    }
  }
  return results;
}

function sendJson(res, statusCode, payload) {
  if (res.headersSent || res.writableEnded) return;
  const body = JSON.stringify(payload, null, 2);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Cross-Origin-Resource-Policy': 'same-origin',
  });
  res.end(body);
}

function mimeForExt(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === '.html') return 'text/html; charset=utf-8';
  if (ext === '.js' || ext === '.mjs') return 'application/javascript; charset=utf-8';
  if (ext === '.css') return 'text/css; charset=utf-8';
  if (ext === '.svg') return 'image/svg+xml';
  if (ext === '.png') return 'image/png';
  if (ext === '.jpg' || ext === '.jpeg') return 'image/jpeg';
  if (ext === '.json') return 'application/json; charset=utf-8';
  return 'application/octet-stream';
}

function serveStaticFile(res, filePath) {
  if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) return false;
  if (res.headersSent || res.writableEnded) return true;
  res.writeHead(200, {
    'Content-Type': mimeForExt(filePath),
    'Access-Control-Allow-Origin': '*',
    'Cross-Origin-Resource-Policy': 'same-origin',
  });
  fs.createReadStream(filePath).pipe(res);
  return true;
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (chunk) => {
      data += chunk.toString('utf8');
      if (data.length > 50 * 1024 * 1024) {
        reject(new Error('Payload demasiado grande'));
        req.destroy();
      }
    });
    req.on('end', () => resolve(data));
    req.on('error', reject);
  });
}

function safeStageDest(stageDir, relTarget) {
  const cleanRel = String(relTarget || '')
    .replace(/\\/g, '/')
    .replace(/^\/+/, '')
    .replace(/\.\.(\/|$)/g, '');
  if (!cleanRel) return null;
  const resolved = path.resolve(stageDir, cleanRel);
  const rootResolved = path.resolve(stageDir);
  if (resolved !== rootResolved && !resolved.startsWith(rootResolved + path.sep)) {
    return null;
  }
  return resolved;
}

function resolveBootGraphicDest(workTree, requestedTarget) {
  const bootDirs = [
    path.join(workTree, 'isolinux'),
    path.join(workTree, 'boot', 'isolinux'),
    path.join(workTree, 'boot', 'grub'),
  ];

  const normalized = String(requestedTarget || '').trim().replace(/^\/+/, '');
  const candidateNames = [];

  if (normalized === 'auto-boot-bg' || normalized === 'back.jpg') {
    candidateNames.push('back.jpg', 'splash.pcx', 'access.pcx');
  } else if (normalized === 'auto-boot-splash' || normalized === 'splash.png') {
    candidateNames.push('splash.png', 'splash.pcx', 'access.pcx');
  } else if (normalized) {
    candidateNames.push(path.basename(normalized));
  }

  for (const dir of bootDirs) {
    if (!fs.existsSync(dir)) continue;
    for (const fname of candidateNames) {
      const existing = path.join(dir, fname);
      if (fs.existsSync(existing) && fs.statSync(existing).isFile()) {
        return existing;
      }
    }
  }

  const activeDir = bootDirs.find((d) => fs.existsSync(d)) || path.join(workTree, 'isolinux');
  fs.mkdirSync(activeDir, { recursive: true });
  return path.join(activeDir, candidateNames[0] || 'splash.png');
}

function applyBootGraphics(workTree, spec) {
  if (!workTree || !fs.existsSync(workTree)) return [];
  const applied = [];
  const entries = [];

  if (Array.isArray(spec.bootGraphics)) {
    for (const g of spec.bootGraphics) {
      if (g && typeof g.sourcePath === 'string') {
        entries.push({ sourcePath: g.sourcePath, target: g.targetPath || g.target || g.kind || '' });
      }
    }
  }
  if (Array.isArray(spec.uploadedAssets)) {
    for (const a of spec.uploadedAssets) {
      if (a && typeof a.path === 'string' && (a.bootTarget || a.targetPath || a.kind)) {
        entries.push({ sourcePath: a.path, target: a.bootTarget || a.targetPath || a.kind });
      }
    }
  }

  for (const item of entries) {
    if (fs.existsSync(item.sourcePath) && fs.statSync(item.sourcePath).isFile()) {
      const dest = resolveBootGraphicDest(workTree, item.target);
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.copyFileSync(item.sourcePath, dest);
      applied.push(dest);
    }
  }
  return applied;
}

function applyStageCustomization(stageDir, spec) {
  if (!stageDir || !fs.existsSync(stageDir)) return;

  if (Array.isArray(spec.fileReplacements)) {
    for (const item of spec.fileReplacements) {
      if (item && typeof item.targetPath === 'string' && typeof item.content === 'string') {
        const dest = safeStageDest(stageDir, item.targetPath);
        if (dest) {
          fs.mkdirSync(path.dirname(dest), { recursive: true });
          fs.writeFileSync(dest, item.content, 'utf8');
        }
      }
    }
  }

  if (Array.isArray(spec.folderReplacements)) {
    for (const rep of spec.folderReplacements) {
      if (rep && typeof rep.targetDir === 'string' && typeof rep.sourceDir === 'string' && fs.existsSync(rep.sourceDir)) {
        const dest = safeStageDest(stageDir, rep.targetDir);
        if (dest) {
          fs.mkdirSync(path.dirname(dest), { recursive: true });
          fs.cpSync(rep.sourceDir, dest, { recursive: true, force: true });
        }
      }
    }
  }

  if (Array.isArray(spec.images)) {
    for (const img of spec.images) {
      const targetRel = img?.targetPath || img?.path;
      const srcPath = img?.sourcePath || img?.path;
      if (typeof targetRel === 'string') {
        const dest = safeStageDest(stageDir, targetRel);
        if (dest && typeof srcPath === 'string' && fs.existsSync(srcPath) && fs.statSync(srcPath).isFile()) {
          fs.mkdirSync(path.dirname(dest), { recursive: true });
          fs.copyFileSync(srcPath, dest);
        }
      }
    }
  }
}

function pickUploadedAsset(uploadedAssets, kinds) {
  if (!Array.isArray(uploadedAssets)) return '';
  for (let i = uploadedAssets.length - 1; i >= 0; i -= 1) {
    const item = uploadedAssets[i];
    if (item && kinds.includes(item.kind) && typeof item.path === 'string' && fs.existsSync(item.path)) {
      return item.path;
    }
  }
  return '';
}

async function handleIsoBuild(req, res) {
  let stageDir = '';
  let workTree = '';
  try {
    const raw = await readBody(req);
    const spec = JSON.parse(raw || '{}');
    const bases = resolveDetectedBases(spec.srcIso);
    const effectiveSrcIso = bases[0]?.path || '';

    if (!effectiveSrcIso) {
      return sendJson(res, 400, { ok: false, error: 'No se encontró una ISO o carpeta base booteable válida.' });
    }

    const srcIsDir = fs.existsSync(effectiveSrcIso) && fs.statSync(effectiveSrcIso).isDirectory();
    const rawOutName = String(spec.outputName || `${spec.slug || 'distroworkshop-hybrid'}.iso`);
    const safeOutName = path.basename(rawOutName).replace(/[^a-zA-Z0-9._-]/g, '_') || 'distroworkshop-hybrid.iso';
    const outIso = path.join(OUTPUT_DIR, safeOutName);
    const buildStamp = Date.now();
    stageDir = path.join(TMP_WORK_DIR, `stage-${buildStamp}`);
    workTree = path.join(TMP_WORK_DIR, `tree-${buildStamp}`);
    const safeLabel =
      String(spec.label || 'MICROWARE_STUDIO').replace(/[^A-Za-z0-9_]/g, '_').slice(0, 32) || 'MICROWARE_STUDIO';

    const distroName = String(spec.slug || spec.name || `${spec.distro || 'Lubuntu'} Sovereign Edition`).trim();
    const projectScope = sanitizeProjectScope(spec.slug || spec.name || 'default');
    const scopedUploadsDir = getScopedUploadsDir(projectScope);

    const editionVersion = String(spec.editionVersion || '26.10').trim();
    const editionCodename = String(spec.editionCodename || 'Amethyst').trim();
    const authorName = String(spec.authorName || 'GLX Sovereign Studio').trim();
    const liveDir = String(spec.bootMetadata?.liveFolder || 'casper').trim() || 'casper';

    const valkyrieEnabled = spec.valkyrie?.enabled === false ? '0' : '1';
    const valkyrieMode = String(spec.valkyrie?.mode || 'universal-master');
    const valkyrieRuntimes = String(
      spec.valkyrie?.runtimes || 'wine-staging, dxvk, vcredist-all, wine-mono, wine-gecko, corefonts'
    );

    const splashFile = pickUploadedAsset(spec.uploadedAssets, ['grub-splash', 'plymouth-logo']);
    const wallpaperFile = pickUploadedAsset(spec.uploadedAssets, ['wallpaper']);
    const customIsolinuxB64 =
      typeof spec.bootMetadata?.isolinuxConfig === 'string' && spec.bootMetadata.isolinuxConfig.trim().length > 0
        ? Buffer.from(spec.bootMetadata.isolinuxConfig, 'utf8').toString('base64')
        : '';

    fs.mkdirSync(stageDir, { recursive: true });
    fs.mkdirSync(workTree, { recursive: true });
    fs.mkdirSync(path.join(stageDir, 'overlay', 'distroworkshop-assets'), { recursive: true });

    if (Array.isArray(spec.uploadedAssets) && spec.uploadedAssets.length > 0) {
      for (const asset of spec.uploadedAssets) {
        if (asset && typeof asset.path === 'string' && fs.existsSync(asset.path) && fs.statSync(asset.path).isFile()) {
          fs.copyFileSync(asset.path, path.join(stageDir, 'overlay', 'distroworkshop-assets', path.basename(asset.path)));
        }
      }
    } else if (fs.existsSync(scopedUploadsDir)) {
      fs.cpSync(scopedUploadsDir, path.join(stageDir, 'overlay', 'distroworkshop-assets'), { recursive: true, force: true });
    }

    const stageCmd = srcIsDir
      ? `cp -a "${effectiveSrcIso}/." "${workTree}/"`
      : fs.existsSync(PROBE_AND_STAGE)
        ? `"${PROBE_AND_STAGE}" "${effectiveSrcIso}" "${workTree}"`
        : `mkdir -p "${workTree}"`;

    const overlayCmd = fs.existsSync(APPLY_OVERLAY)
      ? `"${APPLY_OVERLAY}" "${workTree}" "${safeLabel}" "${distroName}" "${editionVersion}" "${editionCodename}" "${authorName}" "${liveDir}" "${splashFile}" "${wallpaperFile}" "${valkyrieEnabled}" "${valkyrieMode}" "${valkyrieRuntimes}" "${customIsolinuxB64}"`
      : `true`;

    const profile = String(spec.profile || 'suse-studio-bridge');
    const profileScript = path.join('/home/adam/omnibuild-os-main/profiles', profile, 'run.sh');

    const preparePipeline = [
      fs.existsSync(profileScript) ? `"${profileScript}" "${stageDir}"` : `mkdir -p "${stageDir}/rootfs" "${stageDir}/meta"`,
      fs.existsSync(PLYMASTER_BIN)
        ? `"${PLYMASTER_BIN}" stack --base-dir "${stageDir}" --plies-dir "${PLIES_DIR}" --out-iso "${outIso}.stacked.iso" --label "${safeLabel}" --mode data`
        : `true`,
      `rm -f "${outIso}.stacked.iso"`,
      stageCmd,
      overlayCmd,
    ].join(' && ');

    const { stdout: prepStdout, stderr: prepStderr } = await execFileAsync('/usr/bin/env', ['bash', '-lc', preparePipeline], {
      maxBuffer: 25 * 1024 * 1024,
    });

    const appliedBootGraphics = applyBootGraphics(workTree, spec);
    applyStageCustomization(workTree, spec);

    const packCmd = fs.existsSync(PACK_HYBRID_ISO)
      ? `"${PACK_HYBRID_ISO}" "${workTree}" "${outIso}" "${safeLabel}"`
      : `"${BUILDER_ENGINE}" "${stageDir}" "${outIso}" "${safeLabel}"`;

    const { stdout: packStdout, stderr: packStderr } = await execFileAsync('/usr/bin/env', ['bash', '-lc', packCmd], {
      maxBuffer: 25 * 1024 * 1024,
    });

    return sendJson(res, 200, {
      ok: true,
      outIso,
      label: safeLabel,
      distroName,
      projectScope,
      editionVersion,
      editionCodename,
      liveDir,
      valkyrieEnabled: valkyrieEnabled === '1',
      appliedBootGraphics,
      stdout: `${prepStdout}\n${packStdout}`.trim(),
      stderr: `${prepStderr}\n${packStderr}`.trim(),
    });
  } catch (err) {
    return sendJson(res, 500, {
      ok: false,
      exitCode: err?.code ?? 1,
      error: String(err?.message || err),
      stdout: String(err?.stdout || ''),
      stderr: String(err?.stderr || ''),
    });
  } finally {
    for (const cleanupDir of [stageDir, workTree]) {
      if (cleanupDir && fs.existsSync(cleanupDir)) {
        fs.rmSync(cleanupDir, { recursive: true, force: true });
      }
    }
  }
}

async function handleLaunchVm(req, res) {
  try {
    const raw = await readBody(req);
    const body = JSON.parse(raw || '{}');
    const isoPath = String(body.isoPath || '');
    const memoryMb = Number(body.memoryMb || 2048);

    if (!isoPath || !fs.existsSync(isoPath) || !fs.statSync(isoPath).isFile()) {
      return sendJson(res, 400, { ok: false, error: `ISO no encontrada: ${isoPath}` });
    }

    const ovmfCandidates = ['/usr/share/OVMF/OVMF_CODE_4M.fd', '/usr/share/OVMF/OVMF_CODE.fd'];
    const ovmf = ovmfCandidates.find((p) => fs.existsSync(p));
    const args = ['-enable-kvm', '-m', String(memoryMb), '-smp', '2'];
    if (ovmf) args.push('-bios', ovmf);
    args.push('-cdrom', isoPath, '-boot', 'd', '-vga', 'virtio', '-display', 'gtk');

    const child = spawn('qemu-system-x86_64', args, { detached: true, stdio: 'ignore' });
    child.unref();

    return sendJson(res, 200, { ok: true, pid: child.pid, isoPath });
  } catch (err) {
    return sendJson(res, 500, { ok: false, error: String(err?.message || err) });
  }
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://127.0.0.1:${PORT}`);
  const pathname = url.pathname;

  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    });
    res.end();
    return;
  }

  if (req.method === 'GET' && pathname === '/api/health') {
    return sendJson(res, 200, {
      ok: true,
      studio: 'DistroWorkshop',
      suite: 'DistroWorkshop Sovereign Suite',
      port: PORT,
      storageRoot: STORAGE_ROOT,
      outputDir: OUTPUT_DIR,
      bootEngine: 'glx-boot-engine',
    });
  }

  if (req.method === 'GET' && pathname === '/api/capabilities') {
    return sendJson(res, 200, {
      ok: true,
      studio: 'DistroWorkshop',
      port: PORT,
      storageRoot: STORAGE_ROOT,
      outputDir: OUTPUT_DIR,
      qemuAvailable: fs.existsSync('/usr/bin/qemu-system-x86_64'),
      xorrisoAvailable: fs.existsSync('/usr/bin/xorriso'),
      valkyrieSupport: true,
      tools: {
        xorriso: fs.existsSync('/usr/bin/xorriso'),
        mksquashfs: fs.existsSync('/usr/bin/mksquashfs'),
        unsquashfs: fs.existsSync('/usr/bin/unsquashfs'),
        mtools: fs.existsSync('/usr/bin/mcopy'),
        qemu: fs.existsSync('/usr/bin/qemu-system-x86_64'),
      },
    });
  }

  if (req.method === 'GET' && pathname === '/api/bases') {
    const bases = resolveDetectedBases('');
    return sendJson(res, 200, { ok: true, defaultIso: bases[0]?.path || '', bases });
  }

  if (req.method === 'GET' && pathname === '/api/uploads') {
    const scopeParam = url.searchParams.get('scope') || url.searchParams.get('slug') || '';
    if (scopeParam) {
      const scoped = sanitizeProjectScope(scopeParam);
      const scopedDir = getScopedUploadsDir(scoped);
      return sendJson(res, 200, { ok: true, scope: scoped, files: listDirFiles(scopedDir, scoped) });
    }
    const legacyFiles = listDirFiles(UPLOADS_DIR, 'legacy');
    const scopedEntries = fs.existsSync(UPLOADS_DIR)
      ? fs
          .readdirSync(UPLOADS_DIR, { withFileTypes: true })
          .filter((d) => d.isDirectory())
          .flatMap((d) => listDirFiles(path.join(UPLOADS_DIR, d.name), d.name))
      : [];
    return sendJson(res, 200, { ok: true, files: [...scopedEntries, ...legacyFiles] });
  }

  if (req.method === 'DELETE' && pathname === '/api/uploads') {
    const scopeParam = url.searchParams.get('scope') || url.searchParams.get('slug') || '';
    const fileParam = url.searchParams.get('file') || '';
    if (scopeParam && fileParam) {
      const target = path.join(getScopedUploadsDir(scopeParam), path.basename(fileParam));
      if (fs.existsSync(target) && fs.statSync(target).isFile()) fs.unlinkSync(target);
      return sendJson(res, 200, { ok: true, deleted: target });
    }
    if (scopeParam) {
      const scopedDir = getScopedUploadsDir(scopeParam);
      fs.rmSync(scopedDir, { recursive: true, force: true });
      fs.mkdirSync(scopedDir, { recursive: true });
      return sendJson(res, 200, { ok: true, clearedScope: sanitizeProjectScope(scopeParam) });
    }
    return sendJson(res, 400, { ok: false, error: 'Indica ?scope=<slug> (y opcionalmente &file=<nombre>)' });
  }

  if (req.method === 'GET' && pathname === '/api/plies') {
    const plies = listPliesEntries(PLIES_DIR);
    return sendJson(res, 200, { ok: true, plies, files: plies });
  }

  if (req.method === 'POST' && pathname === '/api/plies') {
    try {
      const body = JSON.parse((await readBody(req)) || '{}');
      const safePly =
        String(body.name || `ply-${Date.now()}`)
          .toLowerCase()
          .replace(/[^a-z0-9._-]+/g, '-')
          .replace(/^-+|-+$/g, '') || `ply-${Date.now()}`;
      const plyDir = path.join(PLIES_DIR, safePly);
      fs.mkdirSync(plyDir, { recursive: true });
      const noteText = String(body.note || `Ply layer ${safePly}`).trim();
      fs.writeFileSync(path.join(plyDir, 'README.txt'), `${noteText}\n`, 'utf8');
      const plies = listPliesEntries(PLIES_DIR);
      return sendJson(res, 200, { ok: true, name: safePly, path: plyDir, kind: 'ply-dir', plies, files: plies });
    } catch (err) {
      return sendJson(res, 500, { ok: false, error: String(err?.message || err) });
    }
  }

  if (req.method === 'POST' && pathname === '/api/uploads') {
    try {
      const data = JSON.parse((await readBody(req)) || '{}');
      const scope = sanitizeProjectScope(data.scope || data.slug || data.distro || 'default');
      const targetDir = data.bucket === 'plies' ? PLIES_DIR : getScopedUploadsDir(scope);
      const safeName = path.basename(String(data.filename || `asset-${Date.now()}.txt`)).replace(/[^a-zA-Z0-9._-]/g, '_');
      const destPath = path.join(targetDir, safeName);

      let buf = null;
      if (typeof data.contentBase64 === 'string' && data.contentBase64.length > 0) {
        const cleaned = data.contentBase64.replace(/^data:[^;]+;base64,/, '');
        buf = Buffer.from(cleaned, 'base64');
      } else if (typeof data.base64 === 'string' && data.base64.length > 0) {
        buf = Buffer.from(data.base64, 'base64');
      } else if (typeof data.content === 'string') {
        buf = Buffer.from(data.content, 'utf8');
      } else {
        return sendJson(res, 400, { ok: false, error: 'Falta contenido (contentBase64, base64 o content)' });
      }

      fs.writeFileSync(destPath, buf);
      return sendJson(res, 200, {
        ok: true,
        scope,
        filename: safeName,
        file: safeName,
        path: destPath,
        size: buf.length,
        bootTarget: data.bootTarget || data.targetPath || '',
      });
    } catch (err) {
      return sendJson(res, 500, { ok: false, error: String(err?.message || err) });
    }
  }

  if (req.method === 'POST' && pathname === '/api/projects/save') {
    try {
      const payload = JSON.parse((await readBody(req)) || '{}');
      fs.mkdirSync(PROJECTS_DIR, { recursive: true });
      const safeSlug =
        String(payload?.name || payload?.slug || 'project')
          .toLowerCase()
          .replace(/[^a-z0-9._-]+/g, '-')
          .replace(/^-+|-+$/g, '') || 'project';
      const outFile = path.join(PROJECTS_DIR, `${safeSlug}-${Date.now()}.json`);
      fs.writeFileSync(outFile, JSON.stringify(payload, null, 2), 'utf8');
      return sendJson(res, 200, { ok: true, savedPath: outFile, name: safeSlug, project: { slug: safeSlug } });
    } catch (err) {
      return sendJson(res, 400, { ok: false, error: String(err?.message || err) });
    }
  }

  if (req.method === 'POST' && (pathname === '/api/iso/build' || pathname === '/api/build')) {
    return handleIsoBuild(req, res);
  }

  if (req.method === 'POST' && pathname === '/api/vm/qemu') {
    return handleLaunchVm(req, res);
  }

  
  if (req.method === 'POST' && pathname === '/api/agent/tokens') {
    try {
      const payload = JSON.parse((await readBody(req)) || '{}');
      const label = String(payload?.label || 'admb-agent').trim().slice(0, 64) || 'admb-agent';
      const plainToken = 'dw_' + crypto.randomBytes(24).toString('hex');
      const record = {
        id: 'tok_' + crypto.randomBytes(6).toString('hex'),
        label,
        tokenHash: sha256Hex(plainToken),
        createdAt: new Date().toISOString(),
        lastUsedAt: null,
        revokedAt: null,
      };
      const tokens = loadJsonArray(AGENT_TOKENS_FILE);
      tokens.push(record);
      saveJsonArray(AGENT_TOKENS_FILE, tokens);
      return sendJson(res, 200, {
        ok: true,
        token: plainToken,
        tokenMeta: { id: record.id, label: record.label, createdAt: record.createdAt },
      });
    } catch (err) {
      return sendJson(res, 400, { ok: false, error: String(err?.message || err) });
    }
  }

  if (req.method === 'GET' && pathname === '/api/agent/jobs') {
    const jobs = loadJsonArray(AGENT_QUEUE_FILE);
    return sendJson(res, 200, { ok: true, jobs });
  }

  if (req.method === 'POST' && pathname === '/api/agent/jobs') {
    try {
      const payload = JSON.parse((await readBody(req)) || '{}');
      const jobs = loadJsonArray(AGENT_QUEUE_FILE);
      const job = {
        id: 'job-' + Date.now() + '-' + crypto.randomBytes(3).toString('hex'),
        mode: String(payload?.mode || 'self-hosted'),
        distroName: String(payload?.distroName || 'DreamSuse OS'),
        baseDistro: String(payload?.baseDistro || 'openSUSE'),
        engine: String(payload?.engine || 'kiwi'),
        recipe: payload?.recipe || null,
        status: 'queued',
        createdAt: new Date().toISOString(),
        claimedAt: null,
        completedAt: null,
        claimedBy: null,
        result: null,
      };
      jobs.unshift(job);
      saveJsonArray(AGENT_QUEUE_FILE, jobs);
      return sendJson(res, 200, { ok: true, job });
    } catch (err) {
      return sendJson(res, 400, { ok: false, error: String(err?.message || err) });
    }
  }

  if (req.method === 'POST' && pathname === '/api/agent/jobs/claim') {
    const tokenRec = requireAgentAuth(req, res);
    if (!tokenRec) return;
    try {
      const payload = JSON.parse((await readBody(req)) || '{}');
      const jobs = loadJsonArray(AGENT_QUEUE_FILE);
      const nextJob = jobs.find((j) => j.status === 'queued');
      if (!nextJob) {
        return sendJson(res, 200, { ok: true, job: null });
      }
      nextJob.status = 'claimed';
      nextJob.claimedAt = new Date().toISOString();
      nextJob.claimedBy = String(payload?.hostname || tokenRec.label || 'agent');
      saveJsonArray(AGENT_QUEUE_FILE, jobs);
      return sendJson(res, 200, { ok: true, job: nextJob });
    } catch (err) {
      return sendJson(res, 400, { ok: false, error: String(err?.message || err) });
    }
  }

  const completeMatch = pathname.match(/^\/api\/agent\/jobs\/([^/]+)\/complete$/);
  if (req.method === 'POST' && completeMatch) {
    const tokenRec = requireAgentAuth(req, res);
    if (!tokenRec) return;
    try {
      const jobId = decodeURIComponent(completeMatch[1]);
      const payload = JSON.parse((await readBody(req)) || '{}');
      const jobs = loadJsonArray(AGENT_QUEUE_FILE);
      const job = jobs.find((j) => j.id === jobId);
      if (!job) {
        return sendJson(res, 404, { ok: false, error: 'Trabajo no encontrado' });
      }
      const status = payload?.status === 'failed' ? 'failed' : 'completed';
      job.status = status;
      job.completedAt = new Date().toISOString();
      job.result = {
        status,
        isoPath: String(payload?.isoPath || ''),
        sha256: String(payload?.sha256 || ''),
        logFile: String(payload?.logFile || ''),
        reportedBy: tokenRec.label,
      };
      saveJsonArray(AGENT_QUEUE_FILE, jobs);

      fs.mkdirSync(BUILDS_DIR, { recursive: true });
      const buildRecordFile = path.join(BUILDS_DIR, job.id + '.json');
      fs.writeFileSync(buildRecordFile, JSON.stringify(job, null, 2), 'utf8');

      return sendJson(res, 200, { ok: true, job });
    } catch (err) {
      return sendJson(res, 400, { ok: false, error: String(err?.message || err) });
    }
  }

  if (req.method === 'GET' && !pathname.startsWith('/api/') && fs.existsSync(DIST_DIR)) {
    const cleanRel = pathname.replace(/^\/+/, '');
    const candidate = cleanRel ? path.join(DIST_DIR, cleanRel) : path.join(DIST_DIR, 'index.html');
    if (serveStaticFile(res, candidate)) return;
    if (serveStaticFile(res, path.join(DIST_DIR, 'index.html'))) return;
  }

  if (req.method === 'GET' && pathname === '/favicon.ico') {
    res.writeHead(204, { 'Access-Control-Allow-Origin': '*' });
    res.end();
    return;
  }

  console.error('[404]', { method: req.method, pathname });
  return sendJson(res, 404, { ok: false, error: 'Ruta no encontrada' });
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`[DistroWorkshop] Escuchando en http://127.0.0.1:${PORT} -> ${STORAGE_ROOT}`);
});
