import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { AdminAuthManager } from './adminAuth';

test('AdminAuthManager supports one-time setup, login verification, token validation, and revocation', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vault-auth-'));
  const authPath = path.join(tmpDir, 'admin-auth.json');
  const prevEnv = process.env.ADMIN_PASSCODE;
  delete process.env.ADMIN_PASSCODE;

  try {
    const manager = new AdminAuthManager(authPath);
    assert.equal(manager.getStatus().configured, false);

    // Reject weak short password
    const badSetup = manager.setupInitialPasscode('123');
    assert.equal(badSetup.ok, false);

    // First-time claim succeeds and persists salted scrypt hash
    const setupRes = manager.setupInitialPasscode('MySecretPass#1');
    assert.equal(setupRes.ok, true);
    assert.equal(manager.getStatus().configured, true);

    const savedRaw = fs.readFileSync(authPath, 'utf8');
    assert.equal(savedRaw.includes('MySecretPass#1'), false);

    // Re-running setup must fail once claimed
    const secondSetup = manager.setupInitialPasscode('AnotherPass#2');
    assert.equal(secondSetup.ok, false);
    if (!secondSetup.ok) assert.equal(secondSetup.status, 403);

    // Valid token verifies and revokes cleanly
    if (setupRes.ok) {
      assert.equal(manager.verifyToken(setupRes.token), true);
      manager.revokeToken(setupRes.token);
      assert.equal(manager.verifyToken(setupRes.token), false);
    }

    // Wrong password rejected; correct password issues fresh valid token
    const badLogin = manager.loginWithPasscode('wrong-pass', 'ip-1');
    assert.equal(badLogin.ok, false);
    const goodLogin = manager.loginWithPasscode('MySecretPass#1', 'ip-1');
    assert.equal(goodLogin.ok, true);
    if (goodLogin.ok) {
      assert.equal(manager.verifyToken(goodLogin.token), true);
    }

    // Rate limiting kicks in after repeated bad attempts
    for (let i = 0; i < 6; i += 1) {
      manager.loginWithPasscode('bad', 'ip-brute');
    }
    const throttled = manager.loginWithPasscode('MySecretPass#1', 'ip-brute');
    assert.equal(throttled.ok, false);
    if (!throttled.ok) assert.equal(throttled.status, 429);
  } finally {
    if (prevEnv !== undefined) {
      process.env.ADMIN_PASSCODE = prevEnv;
    } else {
      delete process.env.ADMIN_PASSCODE;
    }
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
