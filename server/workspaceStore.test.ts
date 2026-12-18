import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { WorkspaceStore } from './workspaceStore';

test('WorkspaceStore starts empty, persists CRUD across reloads, cascades folder deletes, and clears collections', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vault-store-'));
  const storePath = path.join(tmpDir, 'workspace.json');

  try {
    const store = new WorkspaceStore(storePath);
    const initial = store.getPublicWorkspace();
    assert.equal(initial.apks.length, 0);
    assert.equal(initial.prompts.length, 0);
    assert.equal(initial.folders.length, 0);

    const folder = store.upsertFolder({
      id: 'f-1',
      name: 'Core Prompts',
      scope: 'prompt',
      colorTheme: 'emerald',
      description: 'Production templates',
      sortOrder: 1,
    });
    assert.ok(folder);

    const draftPrompt = store.upsertPrompt({
      id: 'p-draft',
      title: 'Internal Draft',
      category: 'Coding',
      folderId: 'f-1',
      modelTarget: 'Claude',
      colorTheme: 'cobalt',
      summary: 'Draft only',
      promptText: 'Secret prompt text',
      isPublished: false,
      sortOrder: 1,
    });
    assert.ok(draftPrompt);

    const pubPrompt = store.upsertPrompt({
      id: 'p-pub',
      title: 'Published Prompt',
      category: 'Design',
      folderId: 'f-1',
      modelTarget: 'GPT',
      colorTheme: 'violet',
      summary: 'Live prompt',
      promptText: 'Public prompt body',
      isPublished: true,
      sortOrder: 2,
    });
    assert.ok(pubPrompt);

    // Public hides drafts, Admin sees all
    assert.equal(store.getPublicWorkspace().prompts.length, 1);
    assert.equal(store.getAdminWorkspace().prompts.length, 2);

    // Premium items mask secret body/url publicly while keeping screenshots & guides intact for Preview
    const premPrompt = store.upsertPrompt({
      id: 'p-prem',
      title: 'VIP Prompt',
      category: 'Coding',
      folderId: '',
      modelTarget: 'GPT-5',
      colorTheme: 'amber',
      summary: 'VIP only',
      promptText: 'SECRET_VIP_TEXT',
      screenshots: ['/api/media/shot-1.png', 'javascript:alert(1)'],
      guideText: 'Step 1: Open app\nStep 2: Paste prompt',
      tutorialUrl: 'https://youtube.com/watch?v=demo123',
      isPinned: true,
      isPublished: true,
      isPremium: true,
      sortOrder: 3,
    });
    assert.ok(premPrompt);
    assert.deepEqual(premPrompt.screenshots, ['/api/media/shot-1.png']);
    assert.equal(premPrompt.isPinned, true);
    assert.equal(premPrompt.tutorialUrl, 'https://youtube.com/watch?v=demo123');

    const pubPrem = store.getPublicWorkspace().prompts.find((p) => p.id === 'p-prem');
    assert.equal(pubPrem?.isPremium, true);
    assert.notEqual(pubPrem?.promptText, 'SECRET_VIP_TEXT');
    assert.deepEqual(pubPrem?.screenshots, ['/api/media/shot-1.png']);
    assert.equal(pubPrem?.guideText, 'Step 1: Open app\nStep 2: Paste prompt');
    const adminPrem = store.getAdminWorkspace().prompts.find((p) => p.id === 'p-prem');
    assert.equal(adminPrem?.promptText, 'SECRET_VIP_TEXT');

    // Social links & WhatsApp support config sanitization
    const updatedCfg = store.updateConfig({
      telegramUrl: 'https://t.me/zinxart_official',
      youtubeUrl: 'javascript:alert(1)',
      facebookUrl: 'https://facebook.com/zinxart',
      whatsappSupportEnabled: false,
    });
    assert.equal(updatedCfg.telegramUrl, 'https://t.me/zinxart_official');
    assert.equal(updatedCfg.youtubeUrl, '');
    assert.equal(updatedCfg.facebookUrl, 'https://facebook.com/zinxart');
    assert.equal(updatedCfg.whatsappSupportEnabled, false);

    // Unsafe javascript: downloadUrl rejected
    const badApk = store.upsertApk({
      id: 'apk-bad',
      name: 'Unsafe',
      summary: 'Bad link',
      downloadUrl: 'javascript:alert(1)',
    });
    assert.equal(badApk, null);

    // Folder deletion clears folderId references cleanly
    assert.equal(store.deleteFolder('f-1'), true);
    assert.equal(store.getAdminWorkspace().prompts.find((p) => p.id === 'p-pub')?.folderId, '');

    // Reload from disk preserves persisted state
    const reloaded = new WorkspaceStore(storePath);
    assert.equal(reloaded.getAdminWorkspace().prompts.length, 3);

    // Live copy/like counters update and persist
    const updatedCopies = reloaded.incrementPromptCopy('p-pub');
    assert.equal(updatedCopies?.copiesCount, 1);
    const likedPrompt = reloaded.adjustPromptLikes('p-pub', 1);
    assert.equal(likedPrompt?.likesCount, 1);
    const unlikedPrompt = reloaded.adjustPromptLikes('p-pub', -1);
    assert.equal(unlikedPrompt?.likesCount, 0);
    assert.equal(reloaded.adjustPromptLikes('p-pub', -1)?.likesCount, 0);

    // Requests stay private from getPublicWorkspace() and appear in getAdminWorkspace()
    const req = reloaded.addRequest({
      kind: 'prompt',
      title: 'Need Logo Prompt',
      details: '3D neon cyber style',
      contact: '01700000000',
    });
    assert.ok(req);
    assert.equal(reloaded.getPublicWorkspace().requests.length, 0);
    assert.equal(reloaded.getAdminWorkspace().requests.length, 1);
    assert.equal(reloaded.updateRequestStatus(req.id, 'done')?.status, 'done');
    assert.equal(reloaded.deleteRequest(req.id), true);
    assert.equal(reloaded.getAdminWorkspace().requests.length, 0);

    reloaded.clearTarget('all');
    assert.equal(reloaded.getAdminWorkspace().prompts.length, 0);
    assert.equal(reloaded.getAdminWorkspace().apks.length, 0);
    assert.equal(reloaded.getAdminWorkspace().folders.length, 0);
    assert.equal(reloaded.getAdminWorkspace().requests.length, 0);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
