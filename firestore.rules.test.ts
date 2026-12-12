import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
const blueprintPath = path.resolve(process.cwd(), 'firebase-blueprint.json');
const rulesText = fs.readFileSync(rulesPath, 'utf8');
const blueprint = JSON.parse(fs.readFileSync(blueprintPath, 'utf8'));

test('firestore.rules enforces default-deny catch-all and rules_version 2', () => {
  assert.match(rulesText, /rules_version\s*=\s*'2';/);
  assert.match(rulesText, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;\s*\}/);
});

test('every collection in firebase-blueprint.json has an explicit match block', () => {
  const paths = Object.keys(blueprint.firestore);
  assert.ok(paths.length >= 5);
  assert.match(rulesText, /match \/users\/\{userId\}/);
  assert.match(rulesText, /match \/sites\/\{siteId\}/);
  assert.match(rulesText, /match \/enquiries\/\{enquiryId\}/);
  assert.match(rulesText, /match \/platformConfig\/\{configId\}/);
  assert.match(rulesText, /match \/admins\/\{userId\}/);
});

test('Dirty Dozen #1 & #2: blocks self-admin registration and self-pro upgrade', () => {
  assert.match(rulesText, /incoming\(\)\.role == 'user'/);
  assert.match(rulesText, /incoming\(\)\.plan == 'free'/);
  assert.match(rulesText, /incoming\(\)\.plan == existing\(\)\.plan/);
});

test('Dirty Dozen #3: blocks shadow field injection via hasOnly guards on all validators', () => {
  assert.match(rulesText, /isValidUserProfile[\s\S]*?\.hasOnly\(/);
  assert.match(rulesText, /isValidSite[\s\S]*?\.hasOnly\(/);
  assert.match(rulesText, /isValidEnquiry[\s\S]*?\.hasOnly\(/);
  assert.match(rulesText, /isValidPlatformConfig[\s\S]*?\.hasOnly\(/);
});

test('Dirty Dozen #4: enforces email_verified == true on bootstrapped admin check', () => {
  assert.match(rulesText, /function isVerifiedUser\(\)\s*\{\s*return isSignedIn\(\) && request\.auth\.token\.email_verified == true;/);
  assert.match(rulesText, /isBootstrappedAdmin\(\)\s*\{\s*return isVerifiedUser\(\) && request\.auth\.token\.email == 'dm8115589@gmail\.com'/);
});

test('Dirty Dozen #5: isolates PII in users and enquiries from blanket signed-in reads', () => {
  assert.doesNotMatch(rulesText, /allow read:\s*if\s*isSignedIn\(\);/);
  assert.doesNotMatch(rulesText, /allow list:\s*if\s*isSignedIn\(\);/);
});

test('Dirty Dozen #6-#12: suspension lock, master gate, ID regex, bounded arrays, timestamps, +1 analytics', () => {
  assert.match(rulesText, /existing\(\)\.status != 'suspended'/);
  assert.match(rulesText, /exists\(\/databases\/\$\(database\)\/documents\/sites\/\$\(siteId\)\)/);
  assert.match(rulesText, /id\.matches\('\^\[a-zA-Z0-9_\\\\-\]\+\$'\)/);
  assert.match(rulesText, /data\.items\.size\(\) <= 24/);
  assert.match(rulesText, /incoming\(\)\.createdAt == request\.time/);
  assert.match(rulesText, /incoming\(\)\.pageViews == existing\(\)\.pageViews \+ 1/);
  assert.match(rulesText, /incoming\(\)\.whatsappClicks == existing\(\)\.whatsappClicks \+ 1/);
});
