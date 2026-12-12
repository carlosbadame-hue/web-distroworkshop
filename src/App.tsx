import React, { useEffect, useState } from 'react';
import {
  Disc,
  Layers,
  Palette,
  Upload,
  Server,
  Play,
  Save,
  Cpu,
  Globe,
  CheckCircle2,
  FolderOpen,
  Terminal,
} from 'lucide-react';

type Lang = 'en' | 'es' | 'pt' | 'it' | 'fr' | 'de';
type TabId = 'distro' | 'engine' | 'branding' | 'files' | 'system' | 'gelixslide' | 'build';
type ThemeId = 'glx-default' | 'microdium' | 'emerald' | 'amber' | 'rose';

interface DistroOption {
  id: string;
  family: string;
  desc: string;
  legacy?: boolean;
}

interface ThemePalette {
  label: string;
  header: string;
  badge: string;
  accentText: string;
  primaryBtn: string;
  selectedCard: string;
  activeTab: string;
}

interface UploadedAssetItem {
  filename: string;
  path: string;
  size: number;
  kind: string;
  bootTarget?: string;
  scope?: string;
}

const THEMES: Record<ThemeId, ThemePalette> = {
  'glx-default': {
    label: 'Cyan · Indigo · Amethyst',
    header: 'from-slate-950 via-indigo-950/50 to-purple-950/40',
    badge: 'bg-purple-500/20 text-purple-300 border-purple-400/30',
    accentText: 'text-cyan-300',
    primaryBtn: 'from-cyan-500 via-indigo-500 to-purple-600',
    selectedCard: 'border-cyan-400 bg-gradient-to-br from-cyan-950/40 via-indigo-950/50 to-purple-950/40',
    activeTab: 'border-cyan-400 text-cyan-300 bg-indigo-950/30',
  },
  microdium: {
    label: 'Microdium Core',
    header: 'from-slate-950 via-sky-950/55 to-indigo-950/45',
    badge: 'bg-sky-500/20 text-sky-300 border-sky-400/30',
    accentText: 'text-sky-300',
    primaryBtn: 'from-sky-500 via-blue-600 to-indigo-600',
    selectedCard: 'border-sky-400 bg-gradient-to-br from-sky-950/45 via-blue-950/45 to-indigo-950/40',
    activeTab: 'border-sky-400 text-sky-300 bg-sky-950/30',
  },
  emerald: {
    label: 'Emerald & Teal',
    header: 'from-slate-950 via-teal-950/45 to-emerald-950/35',
    badge: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/30',
    accentText: 'text-emerald-300',
    primaryBtn: 'from-teal-500 via-emerald-500 to-cyan-600',
    selectedCard: 'border-emerald-400 bg-gradient-to-br from-teal-950/40 to-emerald-950/40',
    activeTab: 'border-emerald-400 text-emerald-300 bg-emerald-950/30',
  },
  amber: {
    label: 'Amber & Copper',
    header: 'from-slate-950 via-amber-950/40 to-orange-950/30',
    badge: 'bg-amber-500/20 text-amber-300 border-amber-400/30',
    accentText: 'text-amber-300',
    primaryBtn: 'from-amber-500 via-orange-500 to-yellow-600',
    selectedCard: 'border-amber-400 bg-gradient-to-br from-amber-950/40 to-orange-950/35',
    activeTab: 'border-amber-400 text-amber-300 bg-amber-950/30',
  },
  rose: {
    label: 'Rose & Violet',
    header: 'from-slate-950 via-rose-950/40 to-purple-950/40',
    badge: 'bg-rose-500/20 text-rose-300 border-rose-400/30',
    accentText: 'text-rose-300',
    primaryBtn: 'from-rose-500 via-pink-500 to-purple-600',
    selectedCard: 'border-rose-400 bg-gradient-to-br from-rose-950/40 to-purple-950/40',
    activeTab: 'border-rose-400 text-rose-300 bg-rose-950/30',
  },
};

const TRANSLATIONS: Record<Lang, Record<string, string>> = {
  en: {
    subtitle: 'Sovereign Appliance & OS Image Studio',
    tab_distro: 'Distro & Base',
    tab_engine: 'Engine & Profiles',
    tab_branding: 'Branding & Boot',
    tab_files: 'Files & Plies',
    tab_system: 'System & Presets',
    tab_gelixslide: 'GelixSlide',
    tab_build: 'Build & VM',
    save_project: 'Save Local JSON',
    build_iso: 'Build Local ISO',
    launch_vm: 'Test in QEMU/KVM',
    local_first_note: 'Local-first build: creates real ISO on disk first. External backup remains optional.',
  },
  es: {
    subtitle: 'Estudio Soberano de Appliances e Imágenes de SO',
    tab_distro: 'Distribución y Base',
    tab_engine: 'Motor y Perfiles',
    tab_branding: 'Branding y Arranque',
    tab_files: 'Archivos y Capas',
    tab_system: 'Sistema y Presets',
    tab_gelixslide: 'GelixSlide',
    tab_build: 'Compilar y VM',
    save_project: 'Guardar JSON Local',
    build_iso: 'Generar ISO Local',
    launch_vm: 'Probar en QEMU/KVM',
    local_first_note: 'Compilación local-first: genera la ISO real en disco primero. El respaldo externo es opcional.',
  },
  pt: {
    subtitle: 'Estúdio Soberano de Appliances e Imagens de SO',
    tab_distro: 'Distribuição e Base',
    tab_engine: 'Motor e Perfis',
    tab_branding: 'Marca e Boot',
    tab_files: 'Arquivos e Camadas',
    tab_system: 'Sistema e Presets',
    tab_gelixslide: 'GelixSlide',
    tab_build: 'Compilar e VM',
    save_project: 'Salvar JSON Local',
    build_iso: 'Gerar ISO Local',
    launch_vm: 'Testar no QEMU/KVM',
    local_first_note: 'Compilação local-first: gera a ISO real em disco primeiro. Backup externo opcional.',
  },
  it: {
    subtitle: 'Studio Sovrano per Appliance e Immagini SO',
    tab_distro: 'Distribuzione e Base',
    tab_engine: 'Motore e Profili',
    tab_branding: 'Branding e Avvio',
    tab_files: 'File e Strati',
    tab_system: 'Sistema e Preset',
    tab_gelixslide: 'GelixSlide',
    tab_build: 'Compila e VM',
    save_project: 'Salva JSON Locale',
    build_iso: 'Crea ISO Locale',
    launch_vm: 'Prova su QEMU/KVM',
    local_first_note: 'Build local-first: genera prima la ISO reale su disco. Backup esterno opzionale.',
  },
  fr: {
    subtitle: 'Studio Souverain d’Appliances et d’Images OS',
    tab_distro: 'Distribution & Base',
    tab_engine: 'Moteur & Profils',
    tab_branding: 'Image & Démarrage',
    tab_files: 'Fichiers & Couches',
    tab_system: 'Système & Préréglages',
    tab_gelixslide: 'GelixSlide',
    tab_build: 'Compiler & VM',
    save_project: 'Enregistrer JSON Local',
    build_iso: 'Générer ISO Locale',
    launch_vm: 'Tester dans QEMU/KVM',
    local_first_note: 'Build local-first : génère d’abord l’ISO réelle sur disque. Sauvegarde externe optionnelle.',
  },
  de: {
    subtitle: 'Souveränes Appliance- & OS-Image-Studio',
    tab_distro: 'Distribution & Basis',
    tab_engine: 'Engine & Profile',
    tab_branding: 'Branding & Boot',
    tab_files: 'Dateien & Schichten',
    tab_system: 'System & Vorlagen',
    tab_gelixslide: 'GelixSlide',
    tab_build: 'Erstellen & VM',
    save_project: 'Lokales JSON speichern',
    build_iso: 'Lokale ISO erstellen',
    launch_vm: 'In QEMU/KVM testen',
    local_first_note: 'Local-First-Build: Erstellt zuerst die echte ISO auf der Festplatte. Externes Backup optional.',
  },
};

const DISTROS: DistroOption[] = [
  { id: 'openSUSE', family: 'SUSE / RPM', desc: 'openSUSE Tumbleweed / Leap appliance base' },
  { id: 'Debian', family: 'DEB / APT', desc: 'Debian Stable / Testing live-build & debootstrap' },
  { id: 'Ubuntu', family: 'DEB / Casper', desc: 'Ubuntu 24.04 LTS Desktop / Server Studio base' },
  { id: 'RedHat', family: 'RHEL / RPM', desc: 'Enterprise Linux compatible RPM tree' },
  { id: 'Fedora', family: 'RPM / DNF', desc: 'Fedora Workstation / Spin builder tree' },
  { id: 'Slackware', family: 'TGZ / TXZ', desc: 'Classic Slackware rootfs & initrd layout' },
  { id: 'Wifislax', family: 'Slackware / NetKernel', desc: 'Live network/forensic base with extra network drivers (/home/adam/Downloads/wifislax-4-12-final.iso)' },
  { id: 'Ylmf OS', family: 'DEB / Classic XP', desc: 'Classic desktop base ISO (/home/adam/Downloads/Ylmf_OS_3.0.iso)', legacy: true },
  { id: 'Solaris', family: 'illumos / SVR4', desc: 'OpenIndiana / illumos appliance profile' },
  { id: 'Arch', family: 'ARCH / Pacman', desc: 'Arch rolling release minimal & sovereign base' },
  { id: 'Gentoo', family: 'GENTOO / Portage', desc: 'Source-built custom appliance & rootfs tree' },
  { id: 'Linux Mint', family: 'DEB / Mint', desc: 'Desktop-oriented Debian/Ubuntu appliance base' },
  { id: 'BackTrack', family: 'DEB / Live Audit', desc: 'Classic live security appliance base', legacy: true },
  { id: 'Damn Small', family: 'DEB / Micro Live', desc: 'Compact classic live desktop base', legacy: true },
  { id: 'Sabayon', family: 'GENTOO / Entropy', desc: 'Gentoo-derived binary/source appliance base', legacy: true },
  { id: 'Dreamlinux', family: 'DEB / Live Studio', desc: 'Classic modular live desktop heritage base', legacy: true },
  { id: 'Mandriva', family: 'RPM / URPMI', desc: 'Classic RPM desktop & appliance lineage', legacy: true },
  { id: 'Unix', family: 'UNIX / Classic', desc: 'Classic UNIX / heritage workstation profile', legacy: true },
  { id: 'gNewSense', family: 'DEB / Libre GNU', desc: 'Free-software GNU/Linux heritage base', legacy: true },
  { id: 'Custom', family: 'Sovereign RootFS', desc: 'Custom local rootfs or hybrid base ISO' },
];

const ENGINES = [
  { id: 'kiwi', name: 'SUSE Studio / KIWI', badge: 'XML / Appliance Native', desc: 'Classic SUSE Studio workflow adapted for modern hybrid ISOs and VM images.' },
  { id: 'uck-remastersys', name: 'UCK / Remastersys', badge: 'Debian / Ubuntu', desc: 'Extracts or builds squashfs rootfs, live-boot/casper, and custom desktop layers.' },
  { id: 'revisor-rpm', name: 'Revisor / RPM', badge: 'Fedora / RedHat', desc: 'Builds RPM package trees, kickstart presets, and El Torito bootable images.' },
  { id: 'suse-studio-bridge', name: 'SUSE Studio Unified Bridge', badge: 'Cross-Distro', desc: 'Applies a unified SUSE Studio recipe on top of any chosen Linux or illumos base.' },
];

const PRESETS = [
  { id: 'studio-desktop', name: 'Amethyst Studio Desktop', pkgs: 'xorg, wayland, firefox, pipewire, networkmanager' },
  { id: 'sovereign-server', name: 'Sovereign Edge Server', pkgs: 'openssh-server, systemd, curl, jq, nftables' },
  { id: 'dev-workstation', name: 'Developer Workstation', pkgs: 'git, build-essential, nodejs, rustc, qemu-utils' },
  { id: 'minimal-rescue', name: 'Minimal Live Rescue', pkgs: 'bash, xorriso, squashfs-tools, parted, rsync' },
];

const API_BASE = 'http://127.0.0.1:3010';
const THEME_STORAGE_KEY = 'distro_workshop_theme';

function normalizeScope(raw: string): string {
  return (
    String(raw || 'default')
      .toLowerCase()
      .replace(/[^a-z0-9._-]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'default'
  );
}

export default function App() {
  const [lang, setLang] = useState<Lang>('en');
  const [theme, setTheme] = useState<ThemeId>(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY) as ThemeId | null;
      return saved && saved in THEMES ? saved : 'glx-default';
    } catch {
      return 'glx-default';
    }
  });
  const [activeTab, setActiveTab] = useState<TabId>('distro');

  const [projectName, setProjectName] = useState('');
  const [distro, setDistro] = useState('openSUSE');
  const [srcIso, setSrcIso] = useState('');
  const [profile, setProfile] = useState('suse-studio-bridge');
  const [mode, setMode] = useState<'hybrid' | 'data'>('hybrid');
  const [label, setLabel] = useState('MICROWARE_STUDIO');
  const [outputName, setOutputName] = useState('');
  const [preset, setPreset] = useState('studio-desktop');
  const [hostname, setHostname] = useState('distroworkshop-node');
  const [username, setUsername] = useState('adam');
  const [customPackages, setCustomPackages] = useState('xorriso, squashfs-tools, nano, curl');
  const [grubTheme, setGrubTheme] = useState('GLX Amethyst Full');
  const [optionalBackup, setOptionalBackup] = useState(false);

  const activeScope = normalizeScope(projectName || distro || 'default');

  const [uploadedAssets, setUploadedAssets] = useState<UploadedAssetItem[]>([]);
  const [logs, setLogs] = useState<string>('Ready on local engine http://127.0.0.1:3010');
  const [builtIsoPath, setBuiltIsoPath] = useState<string>('');
  const [detectedBases, setDetectedBases] = useState<
    Array<{ name: string; path: string; kind: string; source: string; sizeBytes?: number; hasBoot?: boolean; hasSquashfs?: boolean }>
  >([]);

  const refreshBases = () => {
    fetch(`${API_BASE}/api/bases`)
      .then((r) => r.json())
      .then((d) => {
        if (d?.ok && Array.isArray(d.bases)) {
          setDetectedBases(d.bases);
          setLogs((prev) => `${prev}\n[BASES] Detected ${d.bases.length} base(s).`);
        }
      })
      .catch((err) => setLogs((prev) => `${prev}\n[BASES ERROR] ${String(err)}`));
  };

  useEffect(() => {
    fetch(`${API_BASE}/api/bases`)
      .then((r) => r.json())
      .then((d) => {
        if (d?.ok && Array.isArray(d.bases)) setDetectedBases(d.bases);
      })
      .catch(() => {});
  }, []);

  const [hostTools, setHostTools] = useState<Record<string, boolean>>({});

  useEffect(() => {
    fetch(`${API_BASE}/api/capabilities`)
      .then((r) => r.json())
      .then((d) => {
        if (d?.ok && d.tools && typeof d.tools === 'object') setHostTools(d.tools);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    setUploadedAssets([]);
    fetch(`${API_BASE}/api/uploads?scope=${encodeURIComponent(activeScope)}`)
      .then((r) => r.json())
      .then((d) => {
        if (d?.ok && Array.isArray(d.files)) {
          setUploadedAssets(
            d.files.map((f: any) => ({
              filename: f.filename || f.file,
              path: f.path,
              size: f.size || 0,
              kind: f.kind || 'asset',
              bootTarget: f.bootTarget || '',
              scope: f.scope || activeScope,
            }))
          );
        }
      })
      .catch(() => {});
  }, [activeScope]);

  const scopedAssets = uploadedAssets.filter((a) => !a.scope || a.scope === activeScope);

  const [pliesList, setPliesList] = useState<Array<{ name: string; path: string; kind: string; size: number }>>([]);
  const [newPlyName, setNewPlyName] = useState('glx-overlay');
  const [newPlyNote, setNewPlyNote] = useState('');

  const refreshPlies = () => {
    fetch(`${API_BASE}/api/plies`)
      .then((r) => r.json())
      .then((d) => {
        const items = Array.isArray(d?.plies) ? d.plies : Array.isArray(d?.files) ? d.files : null;
        if (d?.ok && items) {
          setPliesList(
            items.map((p: any) => ({
              name: p.name || p.filename || p.file || 'ply',
              path: p.path || '',
              kind: p.kind || 'ply',
              size: p.size || 0,
            }))
          );
          setLogs((prev) => `${prev}\n[PLIES] Loaded ${items.length} layer(s).`);
        }
      })
      .catch((err) => setLogs((prev) => `${prev}\n[PLIES ERROR] ${String(err)}`));
  };

  useEffect(() => {
    refreshPlies();
  }, []);

  const handleCreatePly = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/plies`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newPlyName, note: newPlyNote }),
      });
      const data = await res.json();
      if (data?.ok) {
        setNewPlyNote('');
        refreshPlies();
        setLogs((prev) => `${prev}\n[PLY] Created layer: ${data.path}`);
      }
    } catch (err) {
      setLogs((prev) => `${prev}\n[PLY ERROR] ${String(err)}`);
    }
  };

  const [savedProjectPath, setSavedProjectPath] = useState<string>('');
  const [savingSystem, setSavingSystem] = useState<boolean>(false);

  const handleSaveSystemPreset = async () => {
    setSavingSystem(true);
    try {
      const res = await fetch(`${API_BASE}/api/projects/save`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: projectName,
          slug: activeScope,
          distro,
          srcIso,
          profile,
          mode,
          label,
          outputName,
          preset,
          hostname,
          username,
          customPackages,
          grubTheme,
        }),
      });
      const data = await res.json();
      if (data?.ok) {
        const outPath = `workspace/projects/${data.project?.slug || 'appliance'}.json`;
        setSavedProjectPath(outPath);
        setLogs((prev) => `${prev}\n[SYSTEM SAVED] ${outPath}`);
      } else {
        setLogs((prev) => `${prev}\n[SYSTEM SAVE ERROR] ${data?.error || 'unknown'}`);
      }
    } catch (err) {
      setLogs((prev) => `${prev}\n[SYSTEM SAVE ERROR] ${String(err)}`);
    } finally {
      setSavingSystem(false);
    }
  };

  const [busy, setBusy] = useState(false);
  const [buildChannel, setBuildChannel] = useState<'recipe' | 'github-actions' | 'self-hosted'>('self-hosted');
  const [agentTokenPlain, setAgentTokenPlain] = useState<string>('');
  const [agentQueueJobs, setAgentQueueJobs] = useState<Array<{ id: string; status: string; mode: string; distroName: string; result?: { isoPath?: string; sha256?: string } | null }>>([]);

  const buildRecipePayload = () => ({
    projectName: projectName || 'DreamSuse OS',
    distro,
    srcIso,
    profile,
    mode,
    label,
    outputName,
    preset,
    hostname,
    username,
    customPackages,
    grubTheme,
  });

  const downloadTextFile = (filename: string, content: string, mime = 'text/plain;charset=utf-8') => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleExportRecipeFile = () => {
    const recipe = buildRecipePayload();
    const safeName = (recipe.projectName || 'distro-recipe').toLowerCase().replace(/[^a-z0-9._-]+/g, '-');
    downloadTextFile(`${safeName}-recipe.json`, JSON.stringify(recipe, null, 2), 'application/json;charset=utf-8');
    setLogs((prev) => `${prev}\n[Recipe] Exportada receta ${safeName}-recipe.json`);
  };

  const handleDownloadGithubWorkflow = () => {
    const recipe = buildRecipePayload();
    const yml = [
      'name: Build Distro ISO',
      'on:',
      '  workflow_dispatch:',
      'jobs:',
      '  build-iso:',
      '    runs-on: ubuntu-24.04',
      '    steps:',
      '      - uses: actions/checkout@v4',
      '      - name: Recipe summary',
      '        run: |',
      `          echo "Project: ${recipe.projectName}"`,
      `          echo "Base: ${recipe.distro} | Engine: ${recipe.profile}"`,
      `          echo "Packages: ${recipe.customPackages}"`,
    ].join('\n');
    downloadTextFile('distro-workshop-build.yml', yml, 'text/yaml;charset=utf-8');
    setLogs((prev) => `${prev}\n[GitHub Actions] Descargado workflow distro-workshop-build.yml`);
  };

  const handleGenerateAgentToken = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/agent/tokens`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ label: `${hostname || 'admb'}-agent` }),
      });
      const data = await res.json();
      if (!data?.ok || !data?.token) {
        setLogs((prev) => `${prev}\n[Agent Token] Error: ${data?.error || 'no generado'}`);
        return;
      }
      setAgentTokenPlain(data.token);
      setLogs((prev) => `${prev}\n[Agent Token] Generado (hash SHA-256 guardado): ${data.token}`);
    } catch (err) {
      setLogs((prev) => `${prev}\n[Agent Token] Error de red: ${String((err as Error)?.message || err)}`);
    }
  };

  const handleDownloadAgentScript = () => {
    const tokenVal = agentTokenPlain || 'PEGA_AQUI_TU_TOKEN_DW';
    const scriptContent = [
      '#!/usr/bin/env bash',
      'set -euo pipefail',
      `API_URL="${API_BASE}"`,
      `AGENT_TOKEN="${tokenVal}"`,
      'OUT_DIR="/media/adam/MICROWARE_1TB1/microware-build/worksob-out"',
      'mkdir -p "$OUT_DIR"',
      'echo "Conectando agente a $API_URL..."',
      'CLAIM="$(curl -sS -X POST "$API_URL/api/agent/jobs/claim" -H "Authorization: Bearer $AGENT_TOKEN" -H "Content-Type: application/json" -d "{\"hostname\":\"${hostname:-admb}\"}")"',
      'echo "Respuesta claim: $CLAIM"',
    ].join('\n');
    downloadTextFile('distroworkshop-agent.sh', scriptContent, 'text/x-sh;charset=utf-8');
    setLogs((prev) => `${prev}\n[Agent Script] Descargado distroworkshop-agent.sh`);
  };

  const handleEnqueueSelfHostedJob = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/agent/jobs`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'self-hosted',
          distroName: projectName || 'DreamSuse OS',
          baseDistro: distro,
          engine: profile,
          recipe: buildRecipePayload(),
        }),
      });
      const data = await res.json();
      if (data?.ok && data?.job) {
        setAgentQueueJobs((prev) => [data.job, ...prev]);
        setLogs((prev) => `${prev}\n[Queue] Trabajo encolado: ${data.job.id} (${data.job.status})`);
      }
    } catch (err) {
      setLogs((prev) => `${prev}\n[Queue] Error al encolar: ${String((err as Error)?.message || err)}`);
    }
  };

  const refreshQueueJobs = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/agent/jobs`);
      const data = await res.json();
      if (data?.ok && Array.isArray(data.jobs)) {
        setAgentQueueJobs(data.jobs);
      }
    } catch {
      // ignora error transitorio de red
    }
  };

  useEffect(() => {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage errors in restricted contexts
    }
  }, [theme]);

  const t = TRANSLATIONS[lang];
  const pal = THEMES[theme];

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, kind: string, bootTarget = '') => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const res = await fetch(`${API_BASE}/api/uploads`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            filename: file.name,
            contentBase64: reader.result,
            scope: activeScope,
            slug: activeScope,
            bootTarget,
            kind,
          }),
        });
        const data = await res.json();
        if (data.ok) {
          const item: UploadedAssetItem = {
            filename: data.filename,
            path: data.path,
            size: data.size,
            kind,
            bootTarget: data.bootTarget || bootTarget,
            scope: data.scope || activeScope,
          };
          setUploadedAssets((prev) => [...prev, item]);
          setLogs(
            `Uploaded [${kind}] (${item.scope}): ${data.path}${item.bootTarget ? ` -> ${item.bootTarget}` : ''} (${data.size} bytes)`
          );
        } else {
          setLogs(`Upload error: ${data.error}`);
        }
      } catch (err: any) {
        setLogs(`API unreachable (${API_BASE}): ${err.message}`);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSaveProject = async () => {
    setBusy(true);
    try {
      const res = await fetch(`${API_BASE}/api/projects/save`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: projectName,
          slug: activeScope,
          theme,
          distro,
          srcIso,
          profile,
          mode,
          label,
          outputName,
          preset,
          hostname,
          username,
          customPackages,
          grubTheme,
          optionalBackup,
          uploadedAssets: scopedAssets,
        }),
      });
      const data = await res.json();
      setLogs(data.ok ? `Saved local checkpoint: ${data.project.slug}.json` : `Save error: ${data.error}`);
    } catch (err: any) {
      setLogs(`Server offline on port 3010: ${err.message}`);
    } finally {
      setBusy(false);
    }
  };

  const [kernelSourceType, setKernelSourceType] = useState<'base-actual' | 'local-iso' | 'url'>('base-actual');
  const [kernelSourceValue, setKernelSourceValue] = useState('');
  const [kernelTargetDir, setKernelTargetDir] = useState('casper');
  const [editFilePath, setEditFilePath] = useState('isolinux/isolinux.cfg');
  const [editFileContent, setEditFileContent] = useState(
    'DEFAULT live\nPROMPT 0\nTIMEOUT 50\n\nLABEL live\n  MENU LABEL Sistema personalizado\n  LINUX /casper/vmlinuz\n  INITRD /casper/initrd.img\n  APPEND boot=casper quiet splash\n'
  );
  const [textEdits, setTextEdits] = useState<Array<{ path: string; content: string }>>([]);
  const [replaceTargetFolder, setReplaceTargetFolder] = useState('casper');
  const [replaceSourceFolder, setReplaceSourceFolder] = useState('');
  const [folderReplacements, setFolderReplacements] = useState<Array<{ targetFolder: string; sourceFolder: string }>>([]);
  const [imageTargetPath, setImageTargetPath] = useState('isolinux/splash.png');
  const [images, setImages] = useState<Array<{ targetPath: string; uploadName: string; dataUrl: string }>>([]);

  const handleOverrideImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      setImages((prev) => [
        ...prev.filter((item) => item.targetPath !== imageTargetPath),
        { targetPath: imageTargetPath, uploadName: file.name, dataUrl },
      ]);
    };
    reader.readAsDataURL(file);
  };

  const resetProductionDraft = () => {
    setProjectName('');
    setSrcIso('');
    setOutputName('');
    setKernelSourceType('base-actual');
    setKernelSourceValue('');
    setKernelTargetDir('casper');
    setTextEdits([]);
    setFolderReplacements([]);
    setReplaceSourceFolder('');
    setImages([]);
  };

  const handleBuildIso = async () => {
    setBusy(true);
    setLogs(`Building [${distro}] (${activeScope}) with engine [${profile}]...`);
    try {
      const bootGraphics = scopedAssets
        .filter((a) => a.bootTarget || a.kind === 'logo' || a.kind === 'boot-splash' || a.kind === 'wallpaper' || a.kind === 'boot-bg')
        .map((a) => ({
          sourcePath: a.path,
          targetPath:
            a.bootTarget ||
            (a.kind === 'wallpaper' || a.kind === 'boot-bg' ? 'isolinux/back.jpg' : 'isolinux/splash.png'),
        }));

      const res = await fetch(`${API_BASE}/api/iso/build`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          slug: activeScope,
          name: projectName || activeScope,
          distro,
          srcIso,
          profile,
          mode,
          label,
          outputName,
          uploadedAssets: scopedAssets,
          bootGraphics,
        }),
      });
      const data = await res.json();
      if (data.ok) {
        setBuiltIsoPath(data.outIso);
        resetProductionDraft();
        setLogs(`ISO built successfully at:\n${data.outIso}\n\n${data.stdout || ''}`);
      } else {
        setLogs(`Build failed (exit ${data.exitCode}):\n${data.stderr || data.error || ''}`);
      }
    } catch (err: any) {
      setLogs(`Build request failed: ${err.message}`);
    } finally {
      setBusy(false);
    }
  };

  const handleLaunchVm = async () => {
    const target = builtIsoPath || `/media/adam/MICROWARE_1TB1/microware-build/out/${outputName}`;
    try {
      const res = await fetch(`${API_BASE}/api/vm/qemu`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isoPath: target, memoryMb: 2048 }),
      });
      const data = await res.json();
      setLogs(data.ok ? `QEMU/KVM launched (PID ${data.pid}) with ${data.isoPath}` : `VM Error: ${data.error}`);
    } catch (err: any) {
      setLogs(`VM launch failed: ${err.message}`);
    }
  };

  const tabs: Array<{ id: TabId; label: string; icon: React.ReactNode }> = [
    { id: 'distro', label: t.tab_distro, icon: <Disc className="w-4 h-4" /> },
    { id: 'engine', label: t.tab_engine, icon: <Cpu className="w-4 h-4" /> },
    { id: 'branding', label: t.tab_branding, icon: <Palette className="w-4 h-4" /> },
    { id: 'files', label: t.tab_files, icon: <Layers className="w-4 h-4" /> },
    { id: 'system', label: t.tab_system, icon: <Server className="w-4 h-4" /> },
    { id: 'gelixslide', label: t.tab_gelixslide, icon: <Terminal className="w-4 h-4" /> },
    { id: 'build', label: t.tab_build, icon: <Play className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      <header className={`border-b border-indigo-500/30 bg-gradient-to-r ${pal.header} px-6 py-4 flex flex-wrap items-center justify-between gap-4`}>
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${pal.primaryBtn} flex items-center justify-center shadow-lg shadow-indigo-500/30 font-bold text-slate-950`}>
            MW
          </div>
          <div>
            <h1 className={`text-xl font-bold bg-gradient-to-r ${pal.primaryBtn} bg-clip-text text-transparent`}>
              DistroWorkshop
            </h1>
            <p className="text-xs text-slate-400">{t.subtitle}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5 bg-slate-900/90 border border-indigo-500/30 rounded-lg px-2.5 py-1.5">
            <Palette className={`w-4 h-4 ${pal.accentText}`} />
            <select
              aria-label="Color Palette"
              value={theme}
              onChange={(e) => setTheme(e.target.value as ThemeId)}
              className="bg-transparent text-xs font-medium text-slate-200 focus:outline-none"
            >
              {(Object.keys(THEMES) as ThemeId[]).map((key) => (
                <option key={key} value={key} className="bg-slate-900">
                  {THEMES[key].label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5 bg-slate-900/90 border border-indigo-500/30 rounded-lg px-2.5 py-1.5">
            <Globe className={`w-4 h-4 ${pal.accentText}`} />
            <select
              aria-label="Language"
              value={lang}
              onChange={(e) => setLang(e.target.value as Lang)}
              className="bg-transparent text-xs font-medium text-slate-200 focus:outline-none uppercase"
            >
              <option value="en" className="bg-slate-900">EN</option>
              <option value="es" className="bg-slate-900">ES</option>
              <option value="pt" className="bg-slate-900">PT</option>
              <option value="it" className="bg-slate-900">IT</option>
              <option value="fr" className="bg-slate-900">FR</option>
              <option value="de" className="bg-slate-900">DE</option>
            </select>
          </div>

          <button
            onClick={handleSaveProject}
            disabled={busy}
            className="flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold bg-indigo-600/30 hover:bg-indigo-600/50 border border-indigo-400/40 text-cyan-200 transition"
          >
            <Save className={`w-4 h-4 ${pal.accentText}`} />
            {t.save_project}
          </button>
        </div>
      </header>

      <nav className="border-b border-slate-800 bg-slate-900/60 px-6 flex gap-2 overflow-x-auto">
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition whitespace-nowrap ${
                active ? pal.activeTab : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              {tab.icon}
              {tab.label}
            </button>
          );
        })}
      </nav>

      <main className="flex-1 max-w-6xl w-full mx-auto p-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {activeTab === 'distro' && (
            <section className="bg-slate-900/80 border border-indigo-500/25 rounded-2xl p-6 space-y-5">
              <div className="flex items-center justify-between">
                <h2 className={`text-lg font-semibold ${pal.accentText}`}>Base Distribution & Source ISO</h2>
                <span className={`text-xs px-2.5 py-1 rounded-full border ${pal.badge}`}>Selected: {distro}</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {DISTROS.map((d) => (
                  <button
                    key={d.id}
                    onClick={() => setDistro(d.id)}
                    className={`text-left p-4 rounded-xl border transition ${
                      distro === d.id ? pal.selectedCard : 'border-slate-800 bg-slate-950/60 hover:border-indigo-500/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-slate-100">{d.id}</span>
                      <span className="text-[11px] text-indigo-300">{d.family}</span>
                    </div>
                    <p className="text-xs text-slate-400 mt-1">{d.desc}</p>
                    {d.legacy && (
                      <span className={`inline-block mt-1.5 text-[10px] px-2 py-0.5 rounded border ${pal.badge}`}>
                        Legacy / Heritage
                      </span>
                    )}
                  </button>
                ))}
              </div>

              <div className="space-y-2 pt-2">
                <label className="block text-xs font-medium text-slate-300">
                  Local Base ISO Path (`--src-iso` for real bootable rootfs/kernel)
                </label>
                <div className="flex items-center gap-2">
                  <FolderOpen className={`w-4 h-4 ${pal.accentText} shrink-0`} />
                  <input
                    type="text"
                    value={srcIso}
                    onChange={(e) => setSrcIso(e.target.value)}
                    placeholder="/home/adam/Downloads/ubuntu-24.04-desktop-amd64.iso"
                    className="w-full bg-slate-950 border border-indigo-500/30 rounded-lg px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-cyan-400"
                  />
                </div>
              </div>

              <div className="space-y-2 pt-1">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-400">Detected local bases & ISOs ({detectedBases.length})</span>
                  <button
                    type="button"
                    onClick={refreshBases}
                    className={`text-xs px-2.5 py-1 rounded border ${pal.badge} hover:opacity-90`}
                  >
                    Refresh Bases
                  </button>
                </div>
                <div className="max-h-44 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-2 pr-1">
                  {detectedBases.map((b) => (
                    <button
                      type="button"
                      key={b.path}
                      onClick={() => setSrcIso(b.path)}
                      className={`text-left px-3 py-2 rounded-lg border text-xs transition ${
                        srcIso === b.path ? pal.selectedCard : 'border-slate-800 bg-slate-950/70 hover:border-indigo-500/40'
                      }`}
                    >
                      <div className="font-medium text-slate-100 truncate">{b.name}</div>
                      <div className="text-[11px] text-slate-400 truncate">
                        {b.source} · {b.kind}
                        {b.hasSquashfs ? ' · squashfs' : b.hasBoot ? ' · boot' : ''}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </section>
          )}

          {activeTab === 'engine' && (
            <section className="bg-slate-900/80 border border-indigo-500/25 rounded-2xl p-6 space-y-5">
              <h2 className={`text-lg font-semibold ${pal.accentText}`}>Builder Engine & Omnibuild Profiles</h2>
              <div className="flex flex-wrap gap-1.5">
                {Object.entries(hostTools).map(([tool, ok]) => (
                  <span
                    key={tool}
                    className={`text-[11px] px-2 py-0.5 rounded border ${
                      ok ? pal.badge : 'border-rose-500/40 bg-rose-950/30 text-rose-300'
                    }`}
                  >
                    {tool}: {ok ? 'OK' : 'missing'}
                  </span>
                ))}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {ENGINES.map((eng) => (
                  <button
                    key={eng.id}
                    onClick={() => setProfile(eng.id)}
                    className={`text-left p-4 rounded-xl border transition ${
                      profile === eng.id ? pal.selectedCard : 'border-slate-800 bg-slate-950/60 hover:border-indigo-500/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-slate-100">{eng.name}</span>
                      <span className={`text-[11px] px-2 py-0.5 rounded border ${pal.badge}`}>{eng.badge}</span>
                    </div>
                    <p className="text-xs text-slate-400 mt-1.5">{eng.desc}</p>
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div>
                  <label className="block text-xs text-slate-300 mb-1">ISO Packaging Mode</label>
                  <select
                    value={mode}
                    onChange={(e) => setMode(e.target.value as 'hybrid' | 'data')}
                    className="w-full bg-slate-950 border border-indigo-500/30 rounded-lg px-3 py-2 text-sm"
                  >
                    <option value="hybrid">Hybrid Bootable ISO (BIOS + UEFI + USB)</option>
                    <option value="data">Data / Layer ISO (PlyMaster Stack)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Output Filename</label>
                  <input
                    type="text"
                    value={outputName}
                    onChange={(e) => setOutputName(e.target.value)}
                    className="w-full bg-slate-950 border border-indigo-500/30 rounded-lg px-3 py-2 text-sm"
                  />
                </div>
              </div>
            </section>
          )}

          {activeTab === 'branding' && (
            <section className="bg-slate-900/80 border border-indigo-500/25 rounded-2xl p-6 space-y-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className={`text-lg font-semibold ${pal.accentText}`}>Appliance Identity, Artwork & Bootloader</h2>
                <span className={`text-[11px] px-2.5 py-0.5 rounded border ${pal.badge}`}>Scope: {activeScope}</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Appliance Name</label>
                  <input
                    type="text"
                    value={projectName}
                    onChange={(e) => setProjectName(e.target.value)}
                    className="w-full bg-slate-950 border border-indigo-500/30 rounded-lg px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">ISO Volume Label</label>
                  <input
                    type="text"
                    value={label}
                    onChange={(e) => setLabel(e.target.value)}
                    className="w-full bg-slate-950 border border-indigo-500/30 rounded-lg px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-300 mb-1">Bootloader Theme Preset</label>
                <select
                  value={grubTheme}
                  onChange={(e) => setGrubTheme(e.target.value)}
                  className="w-full bg-slate-950 border border-indigo-500/30 rounded-lg px-3 py-2 text-sm"
                >
                  <option value="GLX Amethyst Full">GLX Amethyst Full (Cyan / Indigo / Amethyst)</option>
                  <option value="DistroWorkshop Minimal">DistroWorkshop Minimal</option>
                  <option value="Classic SUSE Studio Dark">Classic SUSE Studio Dark</option>
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="border border-dashed border-cyan-500/40 rounded-xl p-4 flex flex-col items-center justify-center gap-2 cursor-pointer hover:bg-cyan-950/20">
                  <Upload className={`w-5 h-5 ${pal.accentText}`} />
                  <span className="text-xs font-medium text-slate-200">Upload Boot / Brand Logo (PNG/SVG)</span>
                  <span className="text-[11px] text-cyan-300/80">Logo + isolinux/splash.png</span>
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => handleFileUpload(e, 'logo', 'isolinux/splash.png')} />
                </label>

                <label className="border border-dashed border-purple-500/40 rounded-xl p-4 flex flex-col items-center justify-center gap-2 cursor-pointer hover:bg-purple-950/20">
                  <Upload className="w-5 h-5 text-purple-400" />
                  <span className="text-xs font-medium text-slate-200">Upload Desktop Wallpaper</span>
                  <span className="text-[11px] text-purple-300/80">Wallpaper + isolinux/back.jpg</span>
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => handleFileUpload(e, 'wallpaper', 'isolinux/back.jpg')} />
                </label>

                <label className="border border-dashed border-indigo-400/50 rounded-xl p-4 flex flex-col items-center justify-center gap-2 cursor-pointer hover:bg-indigo-950/25">
                  <Upload className="w-5 h-5 text-indigo-300" />
                  <span className="text-xs font-medium text-slate-200">Upload Boot Splash (splash.png)</span>
                  <span className="text-[11px] text-indigo-300/80">isolinux/splash.png</span>
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => handleFileUpload(e, 'boot-splash', 'isolinux/splash.png')} />
                </label>

                <label className="border border-dashed border-fuchsia-400/50 rounded-xl p-4 flex flex-col items-center justify-center gap-2 cursor-pointer hover:bg-fuchsia-950/25">
                  <Upload className="w-5 h-5 text-fuchsia-300" />
                  <span className="text-xs font-medium text-slate-200">Upload Boot Background (back.jpg)</span>
                  <span className="text-[11px] text-fuchsia-300/80">isolinux/back.jpg</span>
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => handleFileUpload(e, 'boot-bg', 'isolinux/back.jpg')} />
                </label>
              </div>

              {scopedAssets.length > 0 && (
                <div className="space-y-2 pt-2">
                  <div className="text-xs text-slate-400">
                    Uploaded workspace assets ({scopedAssets.length}) · {activeScope}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {scopedAssets.map((a) => (
                      <div
                        key={a.path || a.filename}
                        className="px-3 py-2 rounded-lg border border-slate-800 bg-slate-950/70 text-xs flex items-center justify-between gap-2"
                      >
                        <span className="text-slate-100 truncate">{a.filename}</span>
                        <span className="text-[11px] text-cyan-300 shrink-0">
                          {a.bootTarget ? `${a.kind} -> ${a.bootTarget}` : a.kind} · {Math.max(1, Math.round((a.size || 0) / 1024))} KB
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>
          )}

          {activeTab === 'files' && (
            <section className="bg-slate-900/80 border border-indigo-500/25 rounded-2xl p-6 space-y-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className={`text-lg font-semibold ${pal.accentText}`}>Overlay Files, Scripts & PlyMaster Layers</h2>
                <span className={`text-[11px] px-2.5 py-0.5 rounded border ${pal.badge}`}>Scope: {activeScope}</span>
              </div>
              <p className="text-xs text-slate-400">
                Upload custom scripts, `.env` configs, or archives to inject into the appliance and record in `/manifest/PLY_STACK.TXT`.
              </p>

              <label className="border border-dashed border-indigo-400/50 rounded-xl p-6 flex flex-col items-center justify-center gap-2 cursor-pointer hover:bg-indigo-950/30">
                <Upload className="w-6 h-6 text-indigo-300" />
                <span className="text-sm font-medium text-slate-200">Select File or Script to Upload to Workspace</span>
                <input type="file" className="hidden" onChange={(e) => handleFileUpload(e, 'overlay-file')} />
              </label>

              <div className="space-y-2">
                {scopedAssets.length === 0 ? (
                  <p className="text-xs text-slate-500">No files uploaded yet for {activeScope}.</p>
                ) : (
                  scopedAssets.map((item, idx) => (
                    <div
                      key={`${item.filename}-${idx}`}
                      className="flex items-center justify-between bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs"
                    >
                      <span className={`${pal.accentText} font-medium`}>{item.filename}</span>
                      <span className="text-slate-400">{item.kind} · {item.size} B</span>
                    </div>
                  ))
                )}
              </div>

              <div className="border-t border-slate-800 pt-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-300">Workspace Plies ({pliesList.length})</span>
                  <button type="button" onClick={refreshPlies} className={`text-xs px-2.5 py-1 rounded border ${pal.badge}`}>
                    Refresh Plies
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input
                    type="text"
                    value={newPlyName}
                    onChange={(e) => setNewPlyName(e.target.value)}
                    placeholder="layer-name"
                    className="bg-slate-950 border border-indigo-500/30 rounded-lg px-3 py-2 text-xs text-slate-100"
                  />
                  <input
                    type="text"
                    value={newPlyNote}
                    onChange={(e) => setNewPlyNote(e.target.value)}
                    placeholder="Optional README / overlay note"
                    className="bg-slate-950 border border-indigo-500/30 rounded-lg px-3 py-2 text-xs text-slate-100"
                  />
                  <button
                    type="button"
                    onClick={handleCreatePly}
                    className={`px-3 py-2 rounded-lg text-xs font-medium border ${pal.badge} hover:opacity-90`}
                  >
                    Create Ply Layer
                  </button>
                </div>
                {pliesList.length > 0 && (
                  <div className="space-y-1.5">
                    {pliesList.map((ply) => (
                      <div
                        key={ply.path || ply.name}
                        className="flex items-center justify-between bg-slate-950/80 border border-slate-800 rounded-lg px-3 py-2 text-xs"
                      >
                        <span className="text-slate-100 font-medium">{ply.name}</span>
                        <span className="text-slate-400">{ply.kind}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          )}

          {activeTab === 'system' && (
            <section className="bg-slate-900/80 border border-indigo-500/25 rounded-2xl p-6 space-y-5">
              <h2 className={`text-lg font-semibold ${pal.accentText}`}>Appliance Presets, Packages & Network</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {PRESETS.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => {
                      setPreset(p.id);
                      setCustomPackages(p.pkgs);
                    }}
                    className={`text-left p-3.5 rounded-xl border transition ${
                      preset === p.id ? pal.selectedCard : 'border-slate-800 bg-slate-950/60 hover:border-indigo-500/40'
                    }`}
                  >
                    <div className="font-semibold text-sm text-slate-100">{p.name}</div>
                    <div className="text-xs text-slate-400 mt-1">{p.pkgs}</div>
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Default Hostname</label>
                  <input
                    type="text"
                    value={hostname}
                    onChange={(e) => setHostname(e.target.value)}
                    className="w-full bg-slate-950 border border-indigo-500/30 rounded-lg px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Primary Local User</label>
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full bg-slate-950 border border-indigo-500/30 rounded-lg px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-300 mb-1">Extra Packages / Tools</label>
                <textarea
                  rows={3}
                  value={customPackages}
                  onChange={(e) => setCustomPackages(e.target.value)}
                  className="w-full bg-slate-950 border border-indigo-500/30 rounded-lg px-3 py-2 text-sm"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  disabled={savingSystem}
                  onClick={handleSaveSystemPreset}
                  className={`px-4 py-2 rounded-lg text-xs font-semibold border ${pal.badge} hover:opacity-90 disabled:opacity-50`}
                >
                  {savingSystem ? 'Saving...' : 'Save System & Presets'}
                </button>
                {savedProjectPath && <span className="text-xs text-cyan-300 truncate">Saved: {savedProjectPath}</span>}
              </div>
            </section>
          )}

          {activeTab === 'gelixslide' && (
            <section className="bg-slate-900/80 border border-indigo-500/25 rounded-2xl p-6 space-y-4">
              <h2 className={`text-lg font-semibold ${pal.accentText}`}>
                GelixSlide · Particionado, Glx-grubMaster y Glx-plymaster
              </h2>
              <p className="text-sm text-slate-300">
                Aplicación independiente en <code className="text-cyan-300">/home/adam/Workspace-Soberano/gelixslide/bin/gelixslide</code>{' '}
                con flujo de discos estilo Debian/Ubuntu/Linux Mint y recuperación de arranque.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
                {(
                  [
                    { action: 'partition', title: 'Particionado (Debian/Ubuntu/Mint)' },
                    { action: 'grubmaster', title: 'Glx-grubMaster' },
                    { action: 'plymaster', title: 'Glx-plymaster' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.action}
                    type="button"
                    onClick={async () => {
                      try {
                        const res = await fetch(`${API_BASE}/api/gelixslide`, {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ action: item.action }),
                        });
                        const data = await res.json();
                        setLogs((prev) => `${prev}\n$ ${data.cmd || item.action}\n${data.output || data.error || ''}`);
                      } catch (err) {
                        setLogs((prev) => `${prev}\n[GELIXSLIDE ERROR] ${String(err)}`);
                      }
                    }}
                    className="text-left p-4 rounded-xl border border-cyan-500/30 bg-slate-950/80 hover:border-cyan-400"
                  >
                    <div className="font-semibold text-cyan-300">{item.title}</div>
                    <div className="text-xs text-slate-400 mt-1">
                      /home/adam/Workspace-Soberano/gelixslide/bin/gelixslide {item.action}
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}

          {activeTab === 'build' && (
            <section className="bg-slate-900/80 border border-indigo-500/25 rounded-2xl p-6 space-y-5">
              <h2 className={`text-lg font-semibold ${pal.accentText}`}>Build Local Appliance & Test in QEMU</h2>
              <p className="text-xs text-slate-300 bg-indigo-950/50 border border-indigo-500/30 rounded-lg p-3">
                {t.local_first_note}
              </p>

              <div className="space-y-3 rounded-xl border border-cyan-500/30 bg-slate-950/70 p-4 text-xs">
                <div className="font-semibold text-cyan-300">Build Channels (Receta / GitHub Actions / Mi Servidor)</div>
                <div className="grid gap-2 sm:grid-cols-3">
                  <button
                    type="button"
                    onClick={() => setBuildChannel('recipe')}
                    className={`px-3 py-2 rounded-lg border text-left font-medium transition ${buildChannel === 'recipe' ? 'border-cyan-400 bg-cyan-950/60 text-cyan-200' : 'border-slate-700 bg-slate-900 text-slate-300'}`}
                  >
                    1. Exportar receta
                  </button>
                  <button
                    type="button"
                    onClick={() => setBuildChannel('github-actions')}
                    className={`px-3 py-2 rounded-lg border text-left font-medium transition ${buildChannel === 'github-actions' ? 'border-cyan-400 bg-cyan-950/60 text-cyan-200' : 'border-slate-700 bg-slate-900 text-slate-300'}`}
                  >
                    2. GitHub Actions
                  </button>
                  <button
                    type="button"
                    onClick={() => { setBuildChannel('self-hosted'); void refreshQueueJobs(); }}
                    className={`px-3 py-2 rounded-lg border text-left font-medium transition ${buildChannel === 'self-hosted' ? 'border-cyan-400 bg-cyan-950/60 text-cyan-200' : 'border-slate-700 bg-slate-900 text-slate-300'}`}
                  >
                    3. Mi servidor
                  </button>
                </div>

                {buildChannel === 'recipe' && (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={handleExportRecipeFile}
                      className="px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-medium"
                    >
                      Descargar receta (.json)
                    </button>
                    <span className="text-slate-400">Exporta configuracion, paquetes y perfil sin dependencia cloud.</span>
                  </div>
                )}

                {buildChannel === 'github-actions' && (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={handleDownloadGithubWorkflow}
                      className="px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-medium"
                    >
                      Descargar workflow (.yml)
                    </button>
                    <span className="text-slate-400">Colocalo en .github/workflows/ dentro de tu repositorio.</span>
                  </div>
                )}

                {buildChannel === 'self-hosted' && (
                  <div className="space-y-2.5 pt-1">
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={handleGenerateAgentToken}
                        className="px-3.5 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-slate-950 font-semibold"
                      >
                        Generar token agente (SHA-256)
                      </button>
                      <button
                        type="button"
                        onClick={handleDownloadAgentScript}
                        className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-cyan-500/40 text-cyan-200 font-medium"
                      >
                        Descargar script agente (.sh)
                      </button>
                      <button
                        type="button"
                        onClick={handleEnqueueSelfHostedJob}
                        className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold"
                      >
                        Encolar build en servidor
                      </button>
                      <button
                        type="button"
                        onClick={() => void refreshQueueJobs()}
                        className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300"
                      >
                        Actualizar cola
                      </button>
                    </div>
                    {agentTokenPlain && (
                      <div className="rounded bg-slate-900 border border-amber-500/40 p-2 font-mono text-[11px] text-amber-200 break-all">
                        Token (copialo ahora, solo se guarda su hash SHA-256): {agentTokenPlain}
                      </div>
                    )}
                    {agentQueueJobs.length > 0 && (
                      <div className="space-y-1 max-h-36 overflow-y-auto rounded bg-slate-900/90 border border-slate-800 p-2 font-mono text-[11px]">
                        {agentQueueJobs.map((j) => (
                          <div key={j.id} className="flex justify-between gap-2 text-slate-300">
                            <span>{j.id} · {j.distroName}</span>
                            <span className="text-cyan-300">{j.status}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <label className="flex items-center gap-2.5 text-xs text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={optionalBackup}
                  onChange={(e) => setOptionalBackup(e.target.checked)}
                  className="rounded border-indigo-500"
                />
                Enable optional external backup after local ISO creation (never mandatory)
              </label>

              <div className="space-y-3 rounded border border-slate-700/70 bg-slate-900/50 p-3 text-xs">
                <div className="font-semibold text-cyan-300">Kernel, textos, carpetas e imagenes</div>

                <div className="grid gap-2 sm:grid-cols-3">
                  <select
                    value={kernelSourceType}
                    onChange={(e) => setKernelSourceType(e.target.value as 'base-actual' | 'local-iso' | 'url')}
                    className="rounded border border-slate-700 bg-slate-950 px-2 py-1 text-slate-100"
                  >
                    <option value="base-actual">Kernel: base actual</option>
                    <option value="local-iso">Kernel: ISO local</option>
                    <option value="url">Kernel: URL</option>
                  </select>
                  <input
                    type="text"
                    value={kernelSourceValue}
                    onChange={(e) => setKernelSourceValue(e.target.value)}
                    placeholder="/ruta/a/imagen.iso o https://..."
                    className="rounded border border-slate-700 bg-slate-950 px-2 py-1 text-slate-100"
                  />
                  <input
                    type="text"
                    value={kernelTargetDir}
                    onChange={(e) => setKernelTargetDir(e.target.value)}
                    placeholder="Carpeta destino (ej. casper)"
                    className="rounded border border-slate-700 bg-slate-950 px-2 py-1 text-slate-100"
                  />
                </div>

                <div className="space-y-1">
                  <input
                    type="text"
                    value={editFilePath}
                    onChange={(e) => setEditFilePath(e.target.value)}
                    placeholder="Ruta archivo texto (ej. isolinux/isolinux.cfg o BLUEPRINT.TXT)"
                    className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 text-slate-100"
                  />
                  <textarea
                    rows={4}
                    value={editFileContent}
                    onChange={(e) => setEditFileContent(e.target.value)}
                    className="w-full rounded border border-slate-700 bg-slate-950 p-2 font-mono text-[11px] text-slate-100"
                  />
                </div>

                <div className="grid gap-2 sm:grid-cols-2">
                  <input
                    type="text"
                    value={replaceTargetFolder}
                    onChange={(e) => setReplaceTargetFolder(e.target.value)}
                    placeholder="Carpeta a reemplazar en ISO (ej. casper)"
                    className="rounded border border-slate-700 bg-slate-950 px-2 py-1 text-slate-100"
                  />
                  <input
                    type="text"
                    value={replaceSourceFolder}
                    onChange={(e) => setReplaceSourceFolder(e.target.value)}
                    placeholder="Carpeta origen local (ej. /tmp/mi-casper)"
                    className="rounded border border-slate-700 bg-slate-950 px-2 py-1 text-slate-100"
                  />
                </div>

                <div className="grid gap-2 sm:grid-cols-2">
                  <input
                    type="text"
                    value={imageTargetPath}
                    onChange={(e) => setImageTargetPath(e.target.value)}
                    placeholder="Destino imagen en ISO (ej. isolinux/splash.png)"
                    className="rounded border border-slate-700 bg-slate-950 px-2 py-1 text-slate-100"
                  />
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleOverrideImageChange}
                    className="text-[11px] text-slate-300"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-3 pt-2">
                <button
                  onClick={handleBuildIso}
                  disabled={busy}
                  className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-sm bg-gradient-to-r ${pal.primaryBtn} text-white shadow-lg shadow-indigo-500/30 hover:opacity-95 transition`}
                >
                  <Disc className="w-4 h-4" />
                  {busy ? 'Building...' : t.build_iso}
                </button>

                <button
                  onClick={handleLaunchVm}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-sm bg-slate-800 hover:bg-slate-700 border border-cyan-400/40 text-cyan-200 transition"
                >
                  <Play className={`w-4 h-4 ${pal.accentText}`} />
                  {t.launch_vm}
                </button>
              </div>
            </section>
          )}
        </div>

        <aside className="space-y-6">
          <div className="bg-slate-900/80 border border-purple-500/25 rounded-2xl p-5 space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-purple-300">
              <CheckCircle2 className={`w-4 h-4 ${pal.accentText}`} />
              Appliance Blueprint
            </div>
            <dl className="space-y-2 text-xs">
              <div className="flex justify-between">
                <dt className="text-slate-400">Name:</dt>
                <dd className="text-slate-100 font-medium">{projectName}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-400">Palette:</dt>
                <dd className="text-slate-200">{THEMES[theme].label}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-400">Distribution:</dt>
                <dd className={`${pal.accentText} font-medium`}>{distro}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-400">Engine:</dt>
                <dd className="text-indigo-300 font-medium">{profile}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-400">Preset:</dt>
                <dd className="text-slate-200">{preset}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-400">Boot Theme:</dt>
                <dd className="text-purple-300">{grubTheme}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-400">Uploaded Assets:</dt>
                <dd className="text-slate-200">{scopedAssets.length}</dd>
              </div>
            </dl>
          </div>

          <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-2">
            <div className={`flex items-center gap-2 text-xs font-semibold ${pal.accentText}`}>
              <Terminal className="w-4 h-4" />
              Engine Console Output
            </div>
            <pre className="text-[11px] text-slate-300 whitespace-pre-wrap break-all font-mono max-h-64 overflow-y-auto">
              {logs}
            </pre>
          </div>
        </aside>
      </main>
    </div>
  );
}
