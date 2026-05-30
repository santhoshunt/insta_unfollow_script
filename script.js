/**
 * Instagram Unfollow Non-Followers
 * ---------------------------------
 * HOW TO USE:
 *   1. Log into instagram.com in your browser
 *   2. Open DevTools → Console (F12)
 *   3. Paste this entire script and press Enter
 *   4. Review the preview list, then confirm to proceed
 *
 * ⚠️  WARNING: Instagram may throttle or temporarily restrict accounts
 *     that unfollow too many people quickly. The delays below help, but
 *     use at your own risk. This does NOT use any third-party service.
 */

(async function () {

  // ── Config ───────────────────────────────────────────────────────────────
  const DELAY_BETWEEN_UNFOLLOWS_MS = 3000;   // wait between each unfollow
  const DELAY_JITTER_MS            = 1500;   // random extra delay (±)
  const DELAY_BETWEEN_PAGES_MS     = 1200;   // wait between pagination calls
  const IG_APP_ID                  = '936619743392459'; // Instagram web app ID
  // ─────────────────────────────────────────────────────────────────────────

  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const jitter = () => (Math.random() - 0.5) * 2 * DELAY_JITTER_MS;

  // Read CSRF token from cookies (required for POST requests)
  const getCsrf = () =>
    document.cookie.split('; ')
      .find(r => r.startsWith('csrftoken='))
      ?.split('=')[1];

  const headers = { 'x-ig-app-id': IG_APP_ID };

  // ── Step 1: Get your user ID from cookie (no API call needed) ───────────
  const getUserId = () => {
    // Instagram stores your user ID in the ds_user_id cookie
    const match = document.cookie.match(/ds_user_id=(\d+)/);
    if (!match) throw new Error('Could not find ds_user_id cookie. Make sure you are logged in.');
    return match[1];
  };

  // ── Step 2: Paginate through following / followers ────────────────────────
  const fetchList = async (userId, type) => {
    const list = [];
    let nextMaxId = null;

    console.log(`  Fetching ${type}...`);
    do {
      const qs = `count=200${nextMaxId ? `&max_id=${nextMaxId}` : ''}`;
      const res = await fetch(`/api/v1/friendships/${userId}/${type}/?${qs}`, { headers });
      if (!res.ok) throw new Error(`Failed to fetch ${type}: HTTP ${res.status}`);
      const data = await res.json();

      list.push(...(data.users ?? []));
      nextMaxId = data.next_max_id || null;  // || guards against empty string too

      console.log(`  → fetched ${list.length} ${type} so far...`);
      if (nextMaxId) await sleep(DELAY_BETWEEN_PAGES_MS);
    } while (nextMaxId);

    return list;
  };

  // ── Step 3: Unfollow a single user ────────────────────────────────────────
  const unfollow = async (userId) => {
    const csrf = getCsrf();
    if (!csrf) throw new Error('CSRF token missing — try refreshing instagram.com and re-running.');

    const res = await fetch(`/api/v1/friendships/destroy/${userId}/`, {
      method: 'POST',
      headers: {
        ...headers,
        'x-csrftoken': csrf,
        'content-type': 'application/x-www-form-urlencoded',
      },
      body: `user_id=${userId}`,
    });
    if (!res.ok) throw new Error(`Unfollow failed: HTTP ${res.status}`);
    return res.json();
  };

  // ── Main ──────────────────────────────────────────────────────────────────
  try {
    console.log('🔍 Reading your account from cookies...');
    const myId = getUserId();
    console.log(`✅ User ID: ${myId}`);

    // Sequential — not Promise.all — to avoid hitting rate limits with
    // two concurrent paginated streams of API calls.
    const following = await fetchList(myId, 'following');
    const followers = await fetchList(myId, 'followers');

    console.log(`\n📊 Following: ${following.length} | Followers: ${followers.length}`);

    // Normalize to String — Instagram API returns pk as number OR string
    // depending on the endpoint; strict Set equality would break the diff.
    const followerSet = new Set(followers.map(u => String(u.pk ?? u.id)));
    const toUnfollow  = following.filter(u => !followerSet.has(String(u.pk ?? u.id)));

    console.log(`\n🚫 Non-followers (${toUnfollow.length}):`);
    console.table(toUnfollow.map(u => ({ username: u.username, fullName: u.full_name })));

    if (toUnfollow.length === 0) {
      console.log('✅ Everyone you follow follows you back. Nothing to do!');
      return;
    }

    const go = confirm(
      `Unfollow ${toUnfollow.length} account(s) who don't follow you back?\n\nCheck the console for the full list first.`
    );
    if (!go) { console.log('❌ Cancelled.'); return; }

    console.log('\n⏳ Starting unfollow process...\n');
    let success = 0, failed = 0;

    for (const user of toUnfollow) {
      try {
        await unfollow(String(user.pk ?? user.id));
        success++;
        console.log(`[${success + failed}/${toUnfollow.length}] ✅ Unfollowed @${user.username}`);
      } catch (err) {
        failed++;
        console.warn(`[${success + failed}/${toUnfollow.length}] ⚠️  Failed @${user.username}: ${err.message}`);
      }

      // Rate-limit delay between each action
      const delay = DELAY_BETWEEN_UNFOLLOWS_MS + jitter();
      await sleep(Math.max(500, delay));
    }

    console.log(`\n🎉 Done! Unfollowed: ${success} | Failed: ${failed}`);

  } catch (err) {
    console.error('❌ Script error:', err.message);
  }

})();
