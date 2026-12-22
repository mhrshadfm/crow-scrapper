/**
 * Tests for hidden like counts (v1.3.1): a reel whose creator hid the likes is "unknown",
 * so it is left out of AV LIKE / ER instead of being averaged in as 0.
 * Run: node tests/v1.3.1-hidden-likes.test.js
 */
const assert = require('node:assert/strict');
const Core = require('../src/core.js');

const reel = (i, likes, extra = {}) => ({
  code: `HIDE${i}abcde`,
  play_count: 60000,
  like_count: likes,
  comment_count: 100,
  media_type: 2,
  product_type: 'clips',
  taken_at: 1700000000 - i * 86400,
  ...extra
});
const scrape = (posts, followers = 100000) =>
  Core.calculateProfileMetrics({ username: 'creator', followers, posts, dataSource: 'api' });

console.log('1. How a hidden like count is recognized...');
const hiddenOf = (post) => Core.normalizePost(post).likesHidden;
assert.equal(hiddenOf({ code: 'A', like_count: -1 }), true, '-1');
assert.equal(hiddenOf({ code: 'A', like_count: '-1' }), true, '"-1" as text');
assert.equal(hiddenOf({ code: 'A', like_count: null }), true, 'null');
assert.equal(hiddenOf({ node: { shortcode: 'A', edge_media_preview_like: { count: -1 } } }), true, 'GraphQL -1');
assert.equal(hiddenOf({ media: { code: 'A', like_count: 0, like_and_view_counts_disabled: true } }), true, 'flag + 0');
assert.equal(hiddenOf({ code: 'A', like_count: 0 }), false, 'a real 0 stays 0');
assert.equal(hiddenOf({ code: 'A', like_count: 500, like_and_view_counts_disabled: true }), false, 'a known count wins');
assert.equal(hiddenOf({ code: 'A', like_count: 500 }), false);
assert.equal(
  Core.normalizePost(Core.normalizePost({ code: 'A', like_count: -1 })).likesHidden, true,
  'the signal survives normalizing twice (merged lists are normalized again)'
);

console.log('2. Some likes hidden: averaged over the others...');
const allKnown = scrape([0, 1, 2, 3, 4, 5].map((i) => reel(i, 3000)));
const mixed = scrape([3000, -1, 3000, -1, 3000, -1].map((likes, i) => reel(i, likes)));
assert.equal(mixed.avgLikes, 3000, 'was 1500 before the fix');
assert.equal(mixed.avgComments, 100, 'comments still use all six reels');
assert.equal(mixed.avgViews, allKnown.avgViews);
assert.equal(mixed.erFormatted, '3.10%', 'was 1.60% before the fix');
assert.equal(mixed.er, allKnown.er);
assert.equal(mixed.likesPerComment, 30);
assert.equal(mixed.postsAnalyzed, 6);
assert.deepEqual(mixed.reels.map((r) => r.likesHidden), [false, true, false, true, false, true]);
const mixedQuality = Core.assessProfileQuality(mixed);
assert.equal(mixedQuality.level, 'warn');
assert.deepEqual(mixedQuality.issues, ['Likes are hidden on 3 of 6 reels — AV LIKE and ER use the other 3.']);

console.log('3. A real 0 still counts, and nothing changes without hidden likes...');
const withZero = scrape([3000, 0, 3000, 0, 3000, 0].map((likes, i) => reel(i, likes)));
assert.equal(withZero.avgLikes, 1500);
assert.deepEqual(Core.assessProfileQuality(withZero).issues, []);
assert.deepEqual(Core.assessProfileQuality(allKnown), { level: 'ok', issues: [] });

console.log('4. All likes hidden: flagged...');
const allHidden = scrape([0, 1, 2, 3, 4, 5].map((i) => reel(i, -1)));
assert.equal(allHidden.avgLikes, 0);
assert.equal(allHidden.erFormatted, '0.10%');
assert.deepEqual(Core.assessProfileQuality(allHidden), {
  level: 'warn',
  issues: ['Likes are hidden on every reel — AV LIKE is unknown and ER counts comments only.']
});

console.log('5. Likes per comment with few comments and hidden likes...');
const fewComments = scrape(
  [10, 10, 10, -1, -1, -1].map((likes, i) => reel(i, likes, { comment_count: i < 2 ? 1 : 0 })), 1000
);
assert.equal(fewComments.avgComments, 0);
assert.equal(fewComments.likesPerComment, 30, '10 likes per reel / (2 comments / 6 reels)');

console.log('6. Editing...');
const untouched = Core.recalculateProfileMetrics(mixed, { reels: mixed.reels });
assert.equal(untouched.avgLikes, 3000, 'saving without changes keeps hidden reels out');
assert.equal(untouched.reels[1].likesHidden, true);
const typed = Core.recalculateProfileMetrics(mixed, {
  reels: mixed.reels.map((r, i) => (i === 1 ? { ...r, likes: 7000 } : r))
});
assert.equal(typed.reels[1].likesHidden, false, 'a typed count replaces "hidden"');
assert.equal(typed.avgLikes, 4000, '(3000 * 3 + 7000) / 4');
const unticked = Core.recalculateProfileMetrics(mixed, {
  reels: mixed.reels.map((r) => ({ ...r, excluded: r.likesHidden }))
});
assert.equal(unticked.avgLikes, 3000);
assert.deepEqual(Core.assessProfileQuality(unticked).issues, [], 'no note once the hidden reels are unticked');
const typedAverage = Core.recalculateProfileMetrics(allHidden, { reels: allHidden.reels, avgLikes: 2500 });
assert.equal(typedAverage.avgLikes, 2500);
assert.deepEqual(Core.assessProfileQuality(typedAverage).issues, []);

console.log('7. Rows saved by older versions (no likesHidden) keep their numbers...');
const oldReels = mixed.reels.map(({ likesHidden, ...rest }) => rest);
assert.equal(Core.computeReelAverages(oldReels).avgLikes, 1500);

console.log('\nAll hidden-likes tests passed.');
