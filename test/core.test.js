import test from 'node:test';
import assert from 'node:assert/strict';
import { assignCandidates, buildDirections, buildImagePrompt } from '../public/core.js';

test('builds three directions with product context', () => {
  const directions = buildDirections({ productName: '静心', productDesc: '帮助自由职业者专注', audience: '远程工作者', personality: '平静可靠', subject: '', backgroundId: 'mist' });
  assert.equal(directions.length, 3);
  assert.match(directions[0].rationale, /静心/);
  assert.equal(directions[0].colors.length, 2);
  assert.equal(directions[0].background.name, '雾蓝');
});

test('assigns six candidates across selected directions', () => {
  const directions = buildDirections({ productName: '小站', productDesc: '帮助团队协作', audience: '团队', personality: '聪明灵动', subject: '' });
  assert.deepEqual(assignCandidates(directions).map((candidate) => candidate.id), ['A1', 'A2', 'B1', 'B2', 'C1', 'C2']);
  directions[1].selected = false;
  directions[2].selected = false;
  assert.equal(assignCandidates(directions).length, 6);
  assert.ok(assignCandidates(directions).every((candidate) => candidate.id.startsWith('A')));
});

test('prompt includes the core image constraints', () => {
  const direction = buildDirections({ productName: '小站', productDesc: '帮助团队协作', audience: '团队', personality: '温暖亲和', subject: '小熊' })[0];
  const prompt = buildImagePrompt(direction, 0, '更饱满的脸颊');
  assert.match(prompt, /exactly two purposeful character color families/);
  assert.match(prompt, /lower-left corner/);
  assert.match(prompt, /solid/);
  assert.doesNotMatch(prompt, /logo|brand mark|app icon/i);
});
