import 'dotenv/config';
import express, { NextFunction, Request, Response } from 'express';
import fs from 'fs';
import http from 'node:http';
import multer from 'multer';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { adminAuth } from './server/adminAuth';
import { inspectApkFile } from './server/apkInspector';
import { verifyFirebaseAdminIdToken } from './server/firebaseTokenVerifier';
import { workspaceStore } from './server/workspaceStore';
import { ApkCategory, deriveAppNameFromApkFile, pickColorForIndex } from './src/utils/catalog';

const PORT = Number(process.env.PORT) || 3000;
const UPLOADS_DIR = path.resolve(process.cwd(), 'uploads', 'apks');
const MEDIA_UPLOADS_DIR = path.resolve(process.cwd(), 'uploads', 'media');
const ALLOWED_MEDIA_EXTS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif']);
const ALLOWED_MEDIA_MIMES = new Set(['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/gif']);

fs.mkdirSync(UPLOADS_DIR, { recursive: true });
fs.mkdirSync(MEDIA_UPLOADS_DIR, { recursive: true });

function sanitizeFileKey(rawName: string): string {
  const base = path.basename(rawName, path.extname(rawName))
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  const stamp = Date.now();
  return `${stamp}-${base || 'package'}.apk`;
}

function sanitizeMediaKey(rawName: string): string {
  const ext = path.extname(rawName).toLowerCase();
  const safeExt = ALLOWED_MEDIA_EXTS.has(ext) ? ext : '.png';
  const base = path.basename(rawName, path.extname(rawName))
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  const stamp = Date.now();
  const rand = Math.floor(Math.random() * 1000);
  return `${stamp}-${rand}-${base || 'shot'}${safeExt}`;
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, UPLOADS_DIR);
  },
  filename: (_req, file, cb) => {
    cb(null, sanitizeFileKey(file.originalname || 'app.apk'));
  },
});

const mediaStorage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, MEDIA_UPLOADS_DIR);
  },
  filename: (_req, file, cb) => {
    cb(null, sanitizeMediaKey(file.originalname || 'screenshot.png'));
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: 200 * 1024 * 1024, // 200 MB max per APK
  },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (ext !== '.apk') {
      cb(new Error('Only .apk package files are supported.'));
      return;
    }
    cb(null, true);
  },
});

const mediaUpload = multer({
  storage: mediaStorage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB max per screenshot
  },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const mime = (file.mimetype || '').toLowerCase();
    if (!ALLOWED_MEDIA_EXTS.has(ext) || !ALLOWED_MEDIA_MIMES.has(mime)) {
      cb(new Error('Only PNG, JPG, WEBP, or GIF images are allowed.'));
      return;
    }
    cb(null, true);
  },
});

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || typeof header !== 'string') return null;
  if (!header.startsWith('Bearer ')) return null;
  return header.slice(7).trim() || null;
}

function getClientKey(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  return req.ip || 'local';
}

async function isAdminAuthorized(req: Request): Promise<boolean> {
  const token = extractBearerToken(req);
  if (adminAuth.verifyToken(token)) return true;
  const firebaseAdmin = await verifyFirebaseAdminIdToken(token);
  return Boolean(firebaseAdmin);
}

async function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (!(await isAdminAuthorized(req))) {
    res.status(401).json({ error: 'Admin authentication required.' });
    return;
  }
  next();
}

function removeUploadedApkFile(downloadUrl: string) {
  if (!downloadUrl || !downloadUrl.startsWith('/api/apks/download/')) return;
  const rawKey = decodeURIComponent(downloadUrl.slice('/api/apks/download/'.length));
  const safeName = path.basename(rawKey);
  if (!/^[a-zA-Z0-9._-]+$/.test(safeName) || !safeName.endsWith('.apk')) return;
  const targetPath = path.resolve(UPLOADS_DIR, safeName);
  if (targetPath.startsWith(UPLOADS_DIR + path.sep) && fs.existsSync(targetPath)) {
    fs.unlinkSync(targetPath);
  }
}

function isSafeMediaFileKey(fileKey: string): boolean {
  if (!/^[a-zA-Z0-9._-]+$/.test(fileKey)) return false;
  const ext = path.extname(fileKey).toLowerCase();
  return ALLOWED_MEDIA_EXTS.has(ext);
}

function removeUnusedMediaFiles(candidateUrls: string[]) {
  if (candidateUrls.length === 0) return;
  const activeRefs = workspaceStore.getReferencedMediaUrls();
  for (const mediaUrl of candidateUrls) {
    if (!mediaUrl || !mediaUrl.startsWith('/api/media/') || activeRefs.has(mediaUrl)) continue;
    const rawKey = decodeURIComponent(mediaUrl.slice('/api/media/'.length));
    const safeName = path.basename(rawKey);
    if (!isSafeMediaFileKey(safeName)) continue;
    const targetPath = path.resolve(MEDIA_UPLOADS_DIR, safeName);
    if (targetPath.startsWith(MEDIA_UPLOADS_DIR + path.sep) && fs.existsSync(targetPath)) {
      fs.unlinkSync(targetPath);
    }
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '4mb' }));

  const sseClients = new Set<Response>();
  const broadcastWorkspaceUpdate = () => {
    const payload = `event: update\ndata: ${JSON.stringify({ updatedAt: Date.now() })}\n\n`;
    for (const client of sseClients) {
      try {
        client.write(payload);
      } catch {
        sseClients.delete(client);
      }
    }
  };

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // Public workspace state (published items + folders + site theme/config; never any secrets)
  app.get('/api/workspace', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json(workspaceStore.getPublicWorkspace());
  });

  // Real-time SSE stream so changes by Admin immediately update all connected visitors
  app.get('/api/workspace/stream', (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();
    res.write(`event: connected\ndata: ${JSON.stringify({ ok: true })}\n\n`);
    sseClients.add(res);

    const heartbeat = setInterval(() => {
      try {
        res.write(': ping\n\n');
      } catch {
        clearInterval(heartbeat);
        sseClients.delete(res);
      }
    }, 25000);

    req.on('close', () => {
      clearInterval(heartbeat);
      sseClients.delete(res);
    });
  });

  // Admin auth status & flows (server-only verification; zero secret exposure)
  app.get('/api/admin/status', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const status = adminAuth.getStatus();
    const token = extractBearerToken(req);
    const authenticated = adminAuth.verifyToken(token);
    res.json({
      configured: status.configured,
      managedByEnv: status.managedByEnv,
      authenticated,
    });
  });

  app.post('/api/admin/setup', (req, res) => {
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const result = adminAuth.setupInitialPasscode(password);
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.json({
      token: result.token,
      workspace: workspaceStore.getAdminWorkspace(),
    });
  });

  app.post('/api/admin/login', (req, res) => {
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const result = adminAuth.loginWithPasscode(password, getClientKey(req));
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.json({
      token: result.token,
      workspace: workspaceStore.getAdminWorkspace(),
    });
  });

  app.post('/api/admin/logout', (req, res) => {
    adminAuth.revokeToken(extractBearerToken(req));
    res.json({ ok: true });
  });

  app.post('/api/admin/change-password', requireAdmin, (req, res) => {
    const currentPassword = typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
    const nextPassword = typeof req.body?.nextPassword === 'string' ? req.body.nextPassword : '';
    const result = adminAuth.changePasscode(currentPassword, nextPassword);
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.json({ token: result.token });
  });

  // Admin full workspace read (includes unpublished drafts)
  app.get('/api/admin/workspace', requireAdmin, (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json(workspaceStore.getAdminWorkspace());
  });

  app.put('/api/admin/config', requireAdmin, (req, res) => {
    const updated = workspaceStore.updateConfig(req.body || {});
    broadcastWorkspaceUpdate();
    res.json(updated);
  });

  app.post('/api/admin/folders', requireAdmin, (req, res) => {
    const created = workspaceStore.upsertFolder(req.body || {});
    if (!created) {
      res.status(400).json({ error: 'Valid folder name is required.' });
      return;
    }
    broadcastWorkspaceUpdate();
    res.json(created);
  });

  app.put('/api/admin/folders/:id', requireAdmin, (req, res) => {
    const updated = workspaceStore.upsertFolder({ ...(req.body || {}), id: req.params.id });
    if (!updated) {
      res.status(400).json({ error: 'Invalid folder fields.' });
      return;
    }
    broadcastWorkspaceUpdate();
    res.json(updated);
  });

  app.delete('/api/admin/folders/:id', requireAdmin, (req, res) => {
    const deleted = workspaceStore.deleteFolder(req.params.id);
    if (!deleted) {
      res.status(404).json({ error: 'Folder not found.' });
      return;
    }
    broadcastWorkspaceUpdate();
    res.json({ deleted: true });
  });

  app.post('/api/admin/apks', requireAdmin, (req, res) => {
    const created = workspaceStore.upsertApk(req.body || {});
    if (!created) {
      res.status(400).json({ error: 'Valid APK name, summary, and safe download URL are required.' });
      return;
    }
    broadcastWorkspaceUpdate();
    res.json(created);
  });

  app.put('/api/admin/apks/:id', requireAdmin, (req, res) => {
    const updated = workspaceStore.upsertApk({ ...(req.body || {}), id: req.params.id });
    if (!updated) {
      res.status(400).json({ error: 'Invalid APK fields.' });
      return;
    }
    broadcastWorkspaceUpdate();
    res.json(updated);
  });

  app.delete('/api/admin/apks/:id', requireAdmin, (req, res) => {
    const removed = workspaceStore.deleteApk(req.params.id);
    if (!removed) {
      res.status(404).json({ error: 'APK not found.' });
      return;
    }
    removeUploadedApkFile(removed.downloadUrl);
    removeUnusedMediaFiles(removed.screenshots || []);
    broadcastWorkspaceUpdate();
    res.json({ deleted: true });
  });

  app.post('/api/admin/prompts', requireAdmin, (req, res) => {
    const created = workspaceStore.upsertPrompt(req.body || {});
    if (!created) {
      res.status(400).json({ error: 'Prompt title, summary, and text are required.' });
      return;
    }
    broadcastWorkspaceUpdate();
    res.json(created);
  });

  app.put('/api/admin/prompts/:id', requireAdmin, (req, res) => {
    const updated = workspaceStore.upsertPrompt({ ...(req.body || {}), id: req.params.id });
    if (!updated) {
      res.status(400).json({ error: 'Invalid prompt fields.' });
      return;
    }
    broadcastWorkspaceUpdate();
    res.json(updated);
  });

  app.delete('/api/admin/prompts/:id', requireAdmin, (req, res) => {
    const removed = workspaceStore.deletePrompt(req.params.id);
    if (!removed) {
      res.status(404).json({ error: 'Prompt not found.' });
      return;
    }
    removeUnusedMediaFiles(removed.screenshots || []);
    broadcastWorkspaceUpdate();
    res.json({ deleted: true });
  });

  app.post('/api/apks/:id/download', (req, res) => {
    const updated = workspaceStore.incrementApkDownload(req.params.id);
    if (!updated) {
      res.status(404).json({ error: 'APK not found.' });
      return;
    }
    broadcastWorkspaceUpdate();
    res.json({ downloadsCount: updated.downloadsCount });
  });

  app.post('/api/apks/:id/like', (req, res) => {
    const delta: 1 | -1 = req.body?.delta === -1 ? -1 : 1;
    const updated = workspaceStore.adjustApkLikes(req.params.id, delta);
    if (!updated) {
      res.status(404).json({ error: 'APK not found.' });
      return;
    }
    broadcastWorkspaceUpdate();
    res.json({ likesCount: updated.likesCount });
  });

  app.post('/api/prompts/:id/copy', (req, res) => {
    const updated = workspaceStore.incrementPromptCopy(req.params.id);
    if (!updated) {
      res.status(404).json({ error: 'Prompt not found.' });
      return;
    }
    broadcastWorkspaceUpdate();
    res.json({ copiesCount: updated.copiesCount });
  });

  app.post('/api/prompts/:id/like', (req, res) => {
    const delta: 1 | -1 = req.body?.delta === -1 ? -1 : 1;
    const updated = workspaceStore.adjustPromptLikes(req.params.id, delta);
    if (!updated) {
      res.status(404).json({ error: 'Prompt not found.' });
      return;
    }
    broadcastWorkspaceUpdate();
    res.json({ likesCount: updated.likesCount });
  });

  app.post('/api/requests', (req, res) => {
    const created = workspaceStore.addRequest(req.body || {});
    if (!created) {
      res.status(400).json({ error: 'Valid request title and details are required.' });
      return;
    }
    broadcastWorkspaceUpdate();
    res.json({ ok: true, id: created.id });
  });

  app.put('/api/admin/requests/:id', requireAdmin, (req, res) => {
    const status = req.body?.status === 'done' ? 'done' : 'pending';
    const updated = workspaceStore.updateRequestStatus(req.params.id, status);
    if (!updated) {
      res.status(404).json({ error: 'Request not found.' });
      return;
    }
    broadcastWorkspaceUpdate();
    res.json(updated);
  });

  app.delete('/api/admin/requests/:id', requireAdmin, (req, res) => {
    const deleted = workspaceStore.deleteRequest(req.params.id);
    if (!deleted) {
      res.status(404).json({ error: 'Request not found.' });
      return;
    }
    broadcastWorkspaceUpdate();
    res.json({ deleted: true });
  });

  app.post('/api/admin/clear', requireAdmin, (req, res) => {
    const target = req.body?.target;
    if (
      target !== 'apks' &&
      target !== 'prompts' &&
      target !== 'folders' &&
      target !== 'requests' &&
      target !== 'all'
    ) {
      res.status(400).json({ error: 'Invalid clear target.' });
      return;
    }
    const { deletedApks, deletedPrompts } = workspaceStore.clearTarget(target);
    const mediaCandidates: string[] = [];
    for (const apk of deletedApks) {
      removeUploadedApkFile(apk.downloadUrl);
      mediaCandidates.push(...(apk.screenshots || []));
    }
    for (const prompt of deletedPrompts) {
      mediaCandidates.push(...(prompt.screenshots || []));
    }
    removeUnusedMediaFiles(mediaCandidates);
    broadcastWorkspaceUpdate();
    res.json({ cleared: target });
  });

  // Admin screenshot / preview image upload & cleanup
  app.post('/api/admin/media/upload', requireAdmin, (req, res) => {
    mediaUpload.single('image')(req, res, (err) => {
      if (err) {
        res.status(400).json({ error: err.message || 'Image upload failed.' });
        return;
      }
      if (!req.file) {
        res.status(400).json({ error: 'No image file provided.' });
        return;
      }
      const url = `/api/media/${encodeURIComponent(req.file.filename)}`;
      res.json({
        fileKey: req.file.filename,
        url,
      });
    });
  });

  app.get('/api/media/:fileKey', (req, res) => {
    const fileKey = req.params.fileKey;
    if (!isSafeMediaFileKey(fileKey)) {
      res.status(400).json({ error: 'Invalid media file key.' });
      return;
    }
    const targetPath = path.resolve(MEDIA_UPLOADS_DIR, path.basename(fileKey));
    if (!targetPath.startsWith(MEDIA_UPLOADS_DIR + path.sep) || !fs.existsSync(targetPath)) {
      res.status(404).json({ error: 'Media file not found.' });
      return;
    }
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.sendFile(targetPath);
  });

  app.delete('/api/admin/media/:fileKey', requireAdmin, (req, res) => {
    const fileKey = req.params.fileKey;
    if (!isSafeMediaFileKey(fileKey)) {
      res.status(400).json({ error: 'Invalid media file key.' });
      return;
    }
    const targetPath = path.resolve(MEDIA_UPLOADS_DIR, path.basename(fileKey));
    if (targetPath.startsWith(MEDIA_UPLOADS_DIR + path.sep) && fs.existsSync(targetPath)) {
      fs.unlinkSync(targetPath);
    }
    res.json({ deleted: true });
  });

  // APK Upload (allowed for admins always, or for visitors when allowPublicApkUpload is enabled)
  app.post('/api/apks/upload', async (req, res) => {
    const isAdmin = await isAdminAuthorized(req);
    if (!isAdmin && !workspaceStore.getConfig().allowPublicApkUpload) {
      res.status(403).json({ error: 'Public APK upload is disabled by Admin.' });
      return;
    }

    upload.single('file')(req, res, (err) => {
      if (err) {
        res.status(400).json({ error: err.message || 'APK upload failed.' });
        return;
      }
      if (!req.file) {
        res.status(400).json({ error: 'No .apk file was provided.' });
        return;
      }

      const sizeMb = Number((req.file.size / (1024 * 1024)).toFixed(2));
      const safeSizeMb = sizeMb > 0 ? sizeMb : 0.01;
      const inspection = inspectApkFile(req.file.path);
      const downloadUrl = `/api/apks/download/${encodeURIComponent(req.file.filename)}`;

      let savedApk = null;
      if (req.body?.saveToWorkspace === 'true') {
        const appName = deriveAppNameFromApkFile(req.file.originalname);
        const existingCount = workspaceStore.getAdminWorkspace().apks.length;
        const customInside =
          typeof req.body?.whatsInsideText === 'string'
            ? req.body.whatsInsideText
                .split('\n')
                .map((l: string) => l.trim())
                .filter(Boolean)
            : [];
        const inspectedItems =
          inspection.isValidZipArchive && inspection.whatsInsideSummary.length > 0
            ? inspection.whatsInsideSummary
            : [];
        const combinedInside = Array.from(new Set([...inspectedItems, ...customInside])).slice(0, 12);
        const slug = appName.toLowerCase().replace(/[^a-z0-9]+/g, '');

        savedApk = workspaceStore.upsertApk({
          id: `apk-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          name: appName,
          packageName: `app.zinxart.${slug || 'build'}`,
          version: typeof req.body?.version === 'string' ? req.body.version : '1.0.0',
          sizeMb: safeSizeMb,
          minAndroid: typeof req.body?.minAndroid === 'string' ? req.body.minAndroid : 'Android 10+',
          category: (req.body?.category as Exclude<ApkCategory, 'All'>) || 'Utilities',
          folderId: typeof req.body?.folderId === 'string' ? req.body.folderId : '',
          colorTheme: pickColorForIndex(existingCount),
          summary:
            (typeof req.body?.summary === 'string' && req.body.summary.trim()) ||
            `Uploaded Android build (${req.file.originalname}) ready to install.`,
          changelog: `Uploaded ${req.file.originalname} (${safeSizeMb} MB).`,
          whatsInside:
            combinedInside.length > 0
              ? combinedInside
              : ['Direct APK package download', 'Verified file size & build details'],
          downloadUrl,
          fileName: req.file.originalname,
          downloadsCount: 0,
          likesCount: 0,
          isPublished: true,
          sortOrder: existingCount + 1,
          updatedAtLabel: 'Just now',
        });

        if (savedApk) {
          broadcastWorkspaceUpdate();
        }
      }

      res.json({
        fileKey: req.file.filename,
        originalName: req.file.originalname,
        sizeMb: safeSizeMb,
        downloadUrl,
        inspection,
        apk: savedApk,
      });
    });
  });

  app.get('/api/apks/download/:fileKey', (req, res) => {
    const fileKey = req.params.fileKey;
    if (!/^[a-zA-Z0-9._-]+$/.test(fileKey) || !fileKey.endsWith('.apk')) {
      res.status(400).json({ error: 'Invalid file key.' });
      return;
    }
    const targetPath = path.resolve(UPLOADS_DIR, path.basename(fileKey));
    if (!targetPath.startsWith(UPLOADS_DIR + path.sep) || !fs.existsSync(targetPath)) {
      res.status(404).json({ error: 'APK file not found.' });
      return;
    }
    res.download(targetPath, path.basename(fileKey));
  });

  app.delete('/api/apks/file/:fileKey', requireAdmin, (req, res) => {
    const fileKey = req.params.fileKey;
    if (!/^[a-zA-Z0-9._-]+$/.test(fileKey) || !fileKey.endsWith('.apk')) {
      res.status(400).json({ error: 'Invalid file key.' });
      return;
    }
    const targetPath = path.resolve(UPLOADS_DIR, path.basename(fileKey));
    if (targetPath.startsWith(UPLOADS_DIR + path.sep) && fs.existsSync(targetPath)) {
      fs.unlinkSync(targetPath);
    }
    res.json({ deleted: true });
  });

  const httpServer = http.createServer(app);

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
      },
      appType: 'spa',
    });
    // Vite 8 still emits /@vite/client WebSocket connect logic even with hmr:false & ws:false.
    // Keep all Vite client exports (updateStyle/removeStyle/createHotContext) while skipping the socket.
    app.get('/@vite/client', async (_req, res, next) => {
      try {
        const result = await vite.transformRequest('/@vite/client');
        if (!result?.code) {
          next();
          return;
        }
        const patched = result.code
          .replace('await wsTransport.connect(handlers);', 'return;')
          .replace('await wsTransport.disconnect();', 'return;')
          .replace('wsTransport.send(data);', 'return;');
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        res.setHeader('Cache-Control', 'no-cache');
        res.send(patched);
      } catch (err) {
        next(err);
      }
    });
    app.use(vite.middlewares);
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
