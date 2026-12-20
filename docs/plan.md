# Clautverse backend plan

**In one line:** a single Nuxt project that serves the Clautverse API, built to the designer's Ecosystem PRD.

Updated 2026-12-03. The old 25-file plan set is in git history at commit `6aec313` (`docs/mvp/`).

## Sources, in order of authority

1. `docs/specs/ecosystem-prd.md` is the designer's PRD. **It wins every conflict, except where the owner has decided otherwise in the table below** (decision 4).
2. `docs/specs/meeting-backend-prd.md` is derived from the meeting notes. Use it for launch context only (for example, Reality TV first).
3. `docs/specs/devin-guide-prompt.md` is history. It explains why the code had a TV catalog and claims.

## Decisions (2026-11-21, owner)

| # | Topic | Decision |
|---|---|---|
| 1 | Categories | Keep. Reality TV is the only active category at launch. This is a data setting, not code. |
| 2 | Shows and seasons | **Remove.** The PRD doesn't mention them. Each Star has a category, an optional country, and a "known for" line (e.g. "Housemate, Season 2 · 2025") to tell same-name Stars apart. |
| 3 | Country | Keep the table, for the Star application only. Remove it from fan onboarding. |
| 4 | Identity claims | **Keep** (owner, changed 2026-12-03; was "Remove"). A real Star can claim the Star profile made for them: they send evidence links, an admin verifies, and they then own the profile. This overrides the PRD's "no separate claim flow". |
| 5 | Established Star type | Later. Not needed for the pilot. |
| 6 | Originals | Keep as built: the first 100 members get a number, retired forever when they leave. Ask the designer what "Originals" means on the Star side. |
| 7 | Lanes | 6 lanes. A second lane unlocks at Supporter tier. Lane changes stay an open question. |
| 8 | XP and tiers | XP per fandom. Tiers at 0 / 100 / 500 / 2,000 / 5,000. Leaving a fandom clears its XP. |
| 9 | Follow Rising Stars | Build it. |
| 10 | Star subscription plans | Deferred for the pilot. Confirm with the designer. |
| 11 | XP Boost and badge skins | Phase 3, not now. |
| 12 | Watch parties | Keep as built: an external link plus RSVP. |
| 13 | Analytics | A small event log for the pilot (PRD §13.7). |
| 14 | Onboarding follows the Figma (owner, 2026-12-19) | **Reverses decisions 2 and 3.** Fan onboarding is Interest, Country, Show, Season, then Fave, with Skip on optional steps, then the Welcome Aboard modal. Shows and seasons come back (the old design is at commit `6aec313`, removed in `a336d66`); country returns to fan onboarding. **Confirmed (owner, 2026-12-19):** only the interest is required; country, show, season and Fave are optional, and Skip on any of them clears that step (skipping the show also skips the season). The Welcome Aboard modal appears when onboarding finishes. Shows and seasons are created fresh (fictional demo data), with `show.network` and `show.imageUrl`. |
| 14a | Onboarding refinements (owner, 2026-12-19) | Interests are multi-select and can be unpicked; the first pick is the primary one that the country, show, season and Star steps follow. Each step carries one short line on what it does (and what Skip does), and on desktop a live preview shows the picks and the communities they unlock. |
| 15 | Guests can browse (owner, 2026-12-19) | Explore and community pages are open to guests (view and search). Joining and every other action need an account; the API enforces it, the "Unlock More" modal is only the friendly half. |
| 16 | Fan posts and review (owner, 2026-12-19) | Fans post in communities they joined (PRD §6.7). The server checks each post with our own word list (no outside service); clean posts publish, flagged posts are held for the Star/admin. A community setting (`fanPostApproval`, default `auto`) can also require approval for every fan post. A community has no admins of its own: its owner Star (or whoever runs their account) and super admins manage it. Images will always be held for review until an image check exists. |
| 17 | Five lanes (owner, 2026-12-19) | **Replaces the six-lane list of decision 7.** The Join Community screen has five lanes: Solo Stan, Fandom Builder, Community Fan, Fact Checker, Shipper (`shared/utils/lanes.ts`). Migration 0015 maps old codes (rider, fandom_builder, analyst, mutual) and clears the rest (builder, creator), whose members pick again. "Change your lane later in settings" is on the design; whether it keeps the Supporter-tier rule is open. |
| 18 | Moderators (owner, 2026-12-19) | **Adds to decision 16.** A community still has no admin of its own, but the Star or an admin can appoint up to 10 members as moderators. Moderators review held fan posts, create missions and review completions, create watch parties and see the member list. They cannot change settings or appoint moderators. Demo moderators are seeded. |
| 19 | Missions carry an optional target (owner, 2026-12-19, adjustable) | `mission.targetCount` drives "Target: N" and the progress bar (approved completions over the target). No target, no bar. Missions are created by the Star, a moderator or an admin. |
| 20 | Live watch is an external link; fans may add one (owner, 2026-12-19, adjustable) | We never host the stream (a match, a TV show); the app lists the link, RSVPs and counts. Fans in a community may submit a live watch (https link, 3 a day, 2 waiting per community), and it is held for the Star or a moderator to approve (same pattern as fan posts). Built (LW-01..04, the "+" on Home > Live Watch). |
| 21 | Tiers and community profile (adjustable) | Inside each community a fan has a tier from the XP earned by its missions: Lurker 0, Supporter 100, Soldier 500, General 1500, Superfan 5000 (`shared/utils/tiers.ts`; the thresholds are a first proposal). Badges are the tier pictures; joining earns Lurker. The community profile and XP Earned screens read `GET /api/communities/:id/me`. |
| 23 | Missions complete themselves when the app can see the action (owner question, 2026-12-20) | A mission has a kind: `self` (the fan reports it, with proof or owner review), `post` (finishes when the fan publishes a post in the community) or `reply` (finishes when the fan replies to a chosen post). Go takes the fan to the place (post box open, or the conversation under the post); the app completes the mission and grants the XP, so nothing is taken on trust. A self-reported mission with no proof and no review still grants XP at once after a confirmation: use a reviewed or proof mission when the XP matters. |
| 22 | Bookmarks, feedback, More pages | Fans can bookmark readable posts (Saved page). More has Manage Profile, Login and Security (change password), Notification (alerts per community), Privacy, Terms (drafts until the final text), Help, Send Feedback (stored for admins), Become a Rising Star, Delete Account (30-day grace). |

Earlier rulings still stand. Lane codes (changed by decision 17): `solo_stan`, `fandom_builder`, `community_fan`, `fact_checker`, `shipper`. Rejoining needs a fresh lane. A duplicate join ignores the lane. Reinstating clears the block but keeps the removal count. Request bodies are capped at 64 KB (`PAYLOAD_TOO_LARGE`).

## What the repo keeps

- `server/` is the API, and `tests/` holds the unit and end-to-end tests.
- `openapi/clautverse.yaml` is the API contract.
- The API Explorer lives at `/docs`. It's interactive and reads the contract. The home page is at `/`.

## Task list (in order)

| # | Task | Status |
|---|---|---|
| 1 | Safety baseline: lane join, blocks, removal rules, reinstate | Done, `6aec313` (e2e 71/71) |
| 2 | Remove the guide app and the guide pages. Keep the API Explorer. | Done |
| 2b | API Explorer shows sample data for every parameter, header and body field | Done |
| 2c | Small fixes (owner yes, 2026-11-22): remove the two contract-only badge routes (`PATCH /api/admin/badges`, `POST /api/admin/badges/{id}`); renumber member-reinstate to ADM-19; add a "Raw" free-text switch to Explorer cards; optional `countryId` on Star applications, copied to the Star on accept | To do |
| 3 | ~~Remove identity claims~~ Keep identity claims (decision 4). Already built and tested; nothing to remove. | Done (kept) |
| 4 | Remove shows and seasons. Onboarding becomes categories plus favourite Stars. Stars get a category. (Decisions 2, 3) | Done |
| 5 | Seed fictional pilot data (no real people or brands) | Done (2026-11-28) |
| 6 | 64 KB request-body cap | To do, security review |
| 7 | Follow Rising Stars | To do |
| 8 | XP per fandom, plus tiers | To do, security review |
| 9 | Second lane at Supporter | To do |
| 10 | Pilot analytics event log | To do |
| 11 | Guest Explore and community home (shell, banners, cover/verified on cards, anonymous rate limits) | Done (2026-12-19) |
| 12 | Onboarding rebuild per decision 14 (country, shows, seasons, skip rules, Welcome Aboard modal) | Done (2026-12-19) |
| 13 | Join with a lane picker, image uploads (storage choice open), Saved, and a Star-side screen to review held posts and switch the setting | To do, needs design answers |
| 14 | Fan posts: automatic check, review queue, community setting (API, tests, composer) | Done (2026-12-19) |

## How we work

- **Main session (Opus 5.5)** builds, runs the checks, commits, and explains each change.
- **Reviewer (fresh Opus 5.5)** checks security work (auth, XP, admin, input limits) and big changes.
- **Explorer (Sonnet 5.5)** handles searches across many files. **Haiku 5.5** handles renames and doc upkeep.
- Every change: the tests pass before it's committed, and this file's task table is updated in the same commit.
- No task may remove something that is already done and working, unless the owner decides so and it is recorded in the decisions table.
