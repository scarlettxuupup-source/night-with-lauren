# A Night with Lauren: Interactive Social Sipper Journey

Companion website for the ADV 307 final presentation (Absolut × Ocean Spray RTD Cocktails).

| What | URL |
| --- | --- |
| Participant site (share this / QR code) | https://night-with-lauren-adv307.web.app/ |
| Presenter dashboard (open in another tab and screen-share) | https://night-with-lauren-adv307.web.app/presenter.html |
| QR code image | `QR-code-participant-site.png` (also shown on the presenter dashboard) |
| Backup participant site (GitHub Pages, same live room) | https://scarlettxuupup-source.github.io/night-with-lauren/ (QR: `QR-code-github-pages.png`) |
| Backup presenter dashboard | https://scarlettxuupup-source.github.io/night-with-lauren/presenter.html |

## How it works

- **Static site**: plain HTML/CSS/JS + SVG in `public/`. No build step.
- **Backend**: Firebase Realtime Database + Firebase Anonymous Authentication (project `night-with-lauren-adv307`), one shared room `rooms/adv307-final`.
- **Participation**: after the 21+ confirmation, each browser signs in anonymously. The ID persists across refreshes and tabs, so a person is counted once. Nothing personal is collected.
- **Live data stored**:
  - `participants/{uid}`: when they joined
  - `presence/{uid}/{connection}`: removed automatically on disconnect
  - `results/{uid}`: submitted flavor
  - `votes/{uid}`: activation vote
  - `stats`: aggregate counters
- **Privacy**: other people can read only `stats` (totals) and `presence` (anonymous connection markers). Each participant's own result and vote are readable only by that participant (`database.rules.json`).
- **No double counting**: every counter changes in the same atomic write as the participant's own record, and the security rules reject any counter change that doesn't match that participant's own record changing. Re-submitting the same result changes nothing. Revising a result or vote moves the count from the old option to the new one.
- **Offline / failure**: if Firebase can't be reached, the story and flavor match still work locally (progress saved in `localStorage`), and every live number shows "Live results unavailable" instead of a number.
- **Flavor match** (`public/js/app.js`): five possible choices (group-chat reply, room decor, Spotify playlist, Uber Eats dinner order, creator post to share). At least three are needed to reveal. Each option adds points to the four playful dimensions. Ties go to the dimension that the most recent tied-relevant choice weighted highest. Final flavor is never picked directly.
- **Original slides**: `public/slides/` holds pages 5–21 of `FINAL SLIDE DECK - Absolut Comms Strat.pdf`, shown as a "See original slides" card in each chapter.

## Common tasks

Run these from this folder; they need `firebase login` with the project owner account.

Redeploy after editing files (GitHub Pages redeploys automatically on every push to `main`):

```bash
firebase deploy --only hosting,database --project night-with-lauren-adv307
```

Reset the live room to zero (e.g. after rehearsal, before the real presentation):

```bash
firebase database:remove /rooms/adv307-final --project night-with-lauren-adv307 --force
```

```bash
firebase database:set /rooms/adv307-final/stats backend/seed-stats.json --project night-with-lauren-adv307 --force
```

After a reset, people who already joined will rejoin automatically on their next page load, and their old result/vote are gone, so they'll need to submit again.

Updating the slide images: export the deck to PDF and re-render pages 5–21 into `public/slides/slide-NN-full.jpg` (1800 px wide) and `slide-NN-thumb.jpg` (560 px wide).

## Setting it up from scratch (another Firebase project)

1. Create a Firebase project, add a **Web app**, and copy its config into `public/js/config.js` (`FIREBASE_CONFIG`). The web config is public by design; access is enforced by the rules.
2. **Build → Authentication → Sign-in method → Anonymous → Enable.**
3. **Build → Realtime Database → Create database** (any location, start in locked mode).
4. Update the project id in `.firebaserc` and the `PARTICIPANT_URL` in `config.js`, then deploy rules and hosting (`firebase deploy --only hosting,database`).
5. Seed the counters with the `database:set` command above. The rules require the counters to exist.

No admin credentials or service-account keys are used anywhere in the frontend.

## Test record (Dec 8, 2026, against the live project)

Automated two-device test (two independent anonymous clients), 21/21 passed:
- different anonymous IDs per device; joined +2; device B received live push of A's join
- refresh/re-join doesn't double count; a second tab doesn't add an online person
- submit result counts once; re-submit same result changes nothing; revising moves the count; vote change replaces the old vote
- denied by the security rules: reading another device's result or vote, listing results, inflating counters, setting a counter directly, writing someone else's result, changing a result without moving counters, voting for a non-existent option, wiping stats
- online count drops when a device disconnects

Browser check on https://night-with-lauren-adv307.web.app:
- the 21+ join counts 1
- choices → Cran-Grape reveal → submit → vote
- the presenter dashboard updated live (2 joined / 2 online / 2 completed, 50/50 bars) while a second device was connected
- refresh kept the count at 2
- the vote change showed up immediately
- online dropped 2 → 1 → 0 as devices left
- mobile chapter menu works

The room was reset to zero after testing.
