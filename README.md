# Instagram Unfollow Non-Followers

A lightweight browser console script that unfollows Instagram accounts that don't follow you back — no third-party app, no OAuth, no extensions required.

---

## How It Works

The script runs entirely in your browser using Instagram's own internal API (the same one the web app uses). It:

1. Reads your user ID from the `ds_user_id` session cookie
2. Fetches your full **following** and **followers** lists (handles pagination automatically)
3. Diffs the two lists to find accounts you follow that don't follow you back
4. Prints a preview table in the console for you to review
5. Asks for confirmation before doing anything destructive
6. Unfollows each account one by one with randomized delays to stay under Instagram's rate limits

---

## Usage

1. Log into [instagram.com](https://instagram.com) in Chrome or Firefox
2. Open DevTools → **Console** tab (`F12` / `Cmd+Option+J`)
3. Copy the entire contents of `instagram_unfollow.js` and paste it into the console
4. Press `Enter`
5. Wait for the preview table to print, then confirm the dialog to proceed

---

## Configuration

At the top of the script you can tune four constants:

```js
const DELAY_BETWEEN_UNFOLLOWS_MS = 3000;  // base wait between each unfollow
const DELAY_JITTER_MS            = 1500;  // random ± added to the base delay
const DELAY_BETWEEN_PAGES_MS     = 1200;  // wait between pagination API calls
const IG_APP_ID                  = '936619743392459'; // Instagram web app ID
```

If you're unfollowing a large number of accounts, increase `DELAY_BETWEEN_UNFOLLOWS_MS` to reduce the chance of a temporary action block.

---

## Safety & Limitations

- **No credentials are stored or transmitted** — the script uses your existing browser session only.
- **No third-party service** is involved at any point.
- Instagram's Terms of Service technically prohibit automated actions. This script is semi-manual (you run it yourself, review the list, and confirm) but use it at your own discretion.
- Unfollowing too many accounts in a short window can trigger Instagram's rate limiter and result in a temporary action block. The built-in delays mitigate this — don't lower them aggressively.
- The script does not unfollow accounts you have whitelisted or muted — it only operates on the raw following/follower diff.

---

## Troubleshooting

| Error | Cause | Fix |
|-------|-------|-----|
| `Could not find ds_user_id cookie` | Not logged in | Log into instagram.com and retry |
| `CSRF token missing` | Session cookie expired | Refresh instagram.com and retry |
| `Failed to fetch following: HTTP 401` | Session expired | Log out, log back in, retry |
| `Failed to fetch following: HTTP 429` | Rate limited | Wait 10–15 minutes, then retry |
| Script unfollows everyone | ID type mismatch (old version) | Make sure you're using the latest version of the script |

---

## Requirements

- A modern browser (Chrome, Firefox, Edge)
- Logged into instagram.com in the same browser tab
