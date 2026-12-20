// Seeds fictional demo data for local dev and demos. No real people or brands.
// Idempotent: every row has a fixed id or natural key, and re-runs skip rows that already exist.
// Usage: node --env-file=.env scripts/seed.mjs
// Every demo account signs in with password DEMO_PASSWORD below; emails end in @demo.clautverse.test.
import { createHash } from 'node:crypto'
import postgres from 'postgres'
import { hashPassword } from 'better-auth/crypto'

const DEMO_PASSWORD = 'DemoPass123!'
const DOMAIN = 'demo.clautverse.test'

// Same name in, same UUID out, so re-runs hit the same rows.
const id = (name) => {
  const h = createHash('md5').update(`clautverse-demo:${name}`).digest('hex')
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}`
}
const DAY = 86_400_000
const ago = (days) => new Date(Date.now() - days * DAY)
const ahead = (days) => new Date(Date.now() + days * DAY)

const sql = postgres(process.env.NUXT_DATABASE_URL, { prepare: false, max: 1 })
const passwordHash = await hashPassword(DEMO_PASSWORD)

// ---------- Accounts ----------
// [username, display name, roles, status, onboarding]
const USERS = [
  ['demo_admin', 'Demo Admin', 'fan,super_admin', 'active', 'completed'],
  ['ada_official', 'Ada', 'fan,talent', 'active', 'completed'],
  ['bisi_official', 'Bisi', 'fan,talent', 'active', 'completed'],
  ['chidi_official', 'Chidi', 'fan,talent', 'active', 'completed'],
  ['kemi_official', 'Kemi', 'fan,talent', 'active', 'completed'],
  ['tunde', 'Tunde', 'fan', 'active', 'completed'],
  ['zara', 'Zara', 'fan', 'active', 'completed'],
  ['femi', 'Femi', 'fan', 'active', 'completed'],
  ['ngozi', 'Ngozi', 'fan', 'active', 'completed'],
  ['kwame', 'Kwame', 'fan', 'active', 'completed'],
  ['amara', 'Amara', 'fan', 'active', 'completed'],
  ['sipho', 'Sipho', 'fan', 'active', 'completed'],
  ['lola', 'Lola', 'fan', 'active', 'completed'],
  ['dayo', 'Dayo', 'fan', 'active', 'completed'],
  ['efua', 'Efua', 'fan', 'active', 'completed'],
  ['thabo', 'Thabo', 'fan', 'active', 'in_progress'],
  ['yemi', 'Yemi', 'fan', 'active', 'not_started'],
  ['spam_bot_99', 'Free Followers', 'fan', 'suspended', 'completed'],
]
const uid = (username) => `demo_${username}`

// Only Reality TV is open at launch; the rest show as "coming soon" in onboarding.
const CATEGORIES = [
  ['reality-tv', 'Reality TV', true, 0], ['sports', 'Sports', false, 1], ['music', 'Music', false, 2],
  ['content-creators', 'Content Creators', false, 3], ['influencers', 'Influencers', false, 4],
  ['movies', 'Movies', false, 5], ['tv-shows', 'TV Shows', false, 6], ['tech', 'Tech', false, 7],
]
const COUNTRIES = [
  ['NG', 'Nigeria'], ['GH', 'Ghana'], ['ZA', 'South Africa'], ['KE', 'Kenya'],
  // The onboarding "Where's your show from?" list. Countries without a show yet show an empty state.
  ['US', 'USA'], ['GB', 'United Kingdom'], ['NL', 'Netherlands'], ['AU', 'Australia'], ['AR', 'Argentina'], ['KR', 'South Korea'], ['NZ', 'New Zealand'],
]

// [slug, name, country, knownFor, bio, owner username or null]
const STARS = [
  ['ada', 'Ada', 'NG', 'Housemate, Season 10 · 2025', 'Season 10 finalist. Known for late-night kitchen talks and the best jollof in the house.', 'ada_official'],
  ['bisi', 'Bisi', 'NG', 'Housemate, Season 10 · 2025', 'Fashion student turned fan favourite. Never lost a head-of-house challenge.', 'bisi_official'],
  ['chidi', 'Chidi', 'NG', 'Housemate, Season 10 · 2025', 'The house comedian. Now hosting a weekly recap podcast.', 'chidi_official'],
  ['kemi', 'Kemi', 'GH', 'Housemate, Season 11 · 2026', 'Rising Star from Accra. Joined Clautverse through a Star application.', 'kemi_official'],
  ['jabu', 'Jabu', 'ZA', 'Housemate, Season 9 · 2024', 'Season 9 wildcard entry.', null],
  ['ada-s7', 'Ada', 'KE', 'Housemate, Season 7 · 2022', 'Same name, different Ada: shows why "known for" matters.', null],
  // Fictional US contestants so the onboarding "Pick your Fave" grid has enough faces. No owner, so no community.
  ['mara-quinn', 'Mara Quinn', 'US', 'Contestant, Season 7 · 2025', 'Fictional demo Star.', null],
  ['dex-holloway', 'Dex Holloway', 'US', 'Contestant, Season 7 · 2025', 'Fictional demo Star.', null],
  ['nia-castell', 'Nia Castell', 'US', 'Contestant, Season 7 · 2025', 'Fictional demo Star.', null],
  ['leo-varga', 'Leo Varga', 'US', 'Contestant, Season 7 · 2025', 'Fictional demo Star.', null],
  ['sora-baines', 'Sora Baines', 'US', 'Contestant, Season 7 · 2025', 'Fictional demo Star.', null],
  ['eli-moreau', 'Eli Moreau', 'US', 'Contestant, Season 7 · 2025', 'Fictional demo Star.', null],
  ['tess-okoro', 'Tess Okoro', 'US', 'Contestant, Season 7 · 2025', 'Fictional demo Star.', null],
  ['rafe-lindqvist', 'Rafe Lindqvist', 'US', 'Contestant, Season 7 · 2025', 'Fictional demo Star.', null],
]

// Fictional shows for onboarding: [slug, name, network, country, seasons, year of the latest season]
const SHOWS = [
  ['sunset-villa', 'Sunset Villa', 'StreamBox', 'US', 7, 2025],
  ['tower-rivals', 'Tower Rivals', 'NorthCast', 'US', 5, 2025],
  ['the-matchmaker', 'The Matchmaker', 'Lumen', 'US', 12, 2025],
  ['dynasty-row', 'Dynasty Row', 'Orbit', 'US', 6, 2025],
  ['pearl-coast-rules', 'Pearl Coast Rules', 'Bravura', 'US', 9, 2025],
  ['castaway-cove', 'Castaway Cove', 'NorthCast', 'US', 8, 2025],
  ['shoreline-singles', 'Shoreline Singles', 'Beacon One', 'GB', 8, 2025],
  ['house-of-eight', 'House of Eight', 'Zuri TV', 'NG', 10, 2025],
  ['lantern-matchmaker', 'Lantern Matchmaker', 'Lantern', 'NG', 4, 2025],
  ['cape-villa', 'Cape Villa', 'Protea One', 'ZA', 9, 2024],
  ['accra-tower', 'Accra Tower', 'Gold Coast TV', 'GH', 11, 2026],
]
// Which Stars appeared in which season: [show slug, season number, star slugs]
const APPEARANCES = [
  ['house-of-eight', 10, ['ada', 'bisi', 'chidi']],
  ['house-of-eight', 7, ['ada-s7']],
  ['cape-villa', 9, ['jabu']],
  ['accra-tower', 11, ['kemi']],
  ['sunset-villa', 7, ['mara-quinn', 'dex-holloway', 'nia-castell', 'leo-varga', 'sora-baines', 'eli-moreau', 'tess-okoro', 'rafe-lindqvist']],
  ['tower-rivals', 5, ['mara-quinn', 'leo-varga', 'tess-okoro']],
]

// [community key, owner star slug, name, description, status]
const COMMUNITIES = [
  ['ada', 'ada', "Ada's Kitchen", 'Recipes, voice notes and behind-the-scenes from Ada.', 'active'],
  ['bisi', 'bisi', 'House of Bisi', 'Style drops and challenge watch-alongs.', 'active'],
  ['chidi', 'chidi', 'Chidi Cracks Up', 'Podcast drops, jokes and weekly recap parties.', 'active'],
  ['kemi', 'kemi', "Kemi's Corner", 'Accra stories, studio sessions and Season 11 updates.', 'active'],
  ['jabu', 'jabu', 'Jabu Unfiltered', 'Vetoed during the demo story: broke the community rules.', 'vetoed'],
]
const RULES = 'Be kind. No spoilers without a warning. No self-promotion.'

// Members per community in join order (position = Original number). [username, lane, status]
const MEMBERS = {
  ada: [['tunde', 'solo_stan'], ['zara', 'fandom_builder'], ['femi', 'fact_checker'], ['ngozi', 'shipper'], ['kwame', 'community_fan'], ['amara', 'community_fan'],
    ['sipho', 'solo_stan'], ['lola', 'shipper', 'left'], ['dayo', 'solo_stan'], ['spam_bot_99', 'solo_stan', 'removed'], ['bisi_official', 'community_fan']],
  bisi: [['zara', 'shipper'], ['lola', 'fandom_builder'], ['efua', 'solo_stan'], ['ngozi', 'fact_checker'], ['amara', 'community_fan'], ['dayo', 'community_fan']],
  chidi: [['femi', 'solo_stan'], ['kwame', 'shipper'], ['tunde', 'solo_stan'], ['sipho', 'fact_checker'], ['efua', 'community_fan']],
  jabu: [['dayo', 'solo_stan'], ['ngozi', 'fact_checker']],
}

// [key, community, author username, type, audience, status, days ago (negative = future), body, teaser]
const DROPS = [
  ['ada-1', 'ada', 'ada_official', 'text', 'public', 'published', 6, 'Welcome to my kitchen! This is where I share everything the cameras missed.', null],
  ['ada-2', 'ada', 'ada_official', 'voice', 'members', 'published', 4, 'https://cdn.example.com/demo/voice/ada-jollof-story.m4a', 'The real story behind the jollof showdown'],
  ['ada-3', 'ada', 'ada_official', 'image', 'originals_only', 'published', 2, 'https://cdn.example.com/demo/img/ada-recipe-card.jpg', 'Secret recipe card, Originals only'],
  ['ada-4', 'ada', 'ada_official', 'text', 'members', 'published', 0.2, 'Reunion episode tonight. Who is watching with me?', null],
  ['ada-5', 'ada', 'ada_official', 'text', 'members', 'scheduled', -2, 'Big announcement coming Monday!', 'Something big is coming'],
  ['ada-6', 'ada', 'ada_official', 'text', 'members', 'draft', null, 'Draft: thank-you note to the Originals.', null],
  // Fan posts (written by members, published after the automatic check)
  ['ada-f1', 'ada', 'tunde', 'text', 'members', 'published', 1, 'Best reunion episode ever, I am still screaming 😂', null],
  ['ada-f2', 'ada', 'zara', 'text', 'members', 'published', 0.6, 'Made the jollof from the recipe card. My kitchen smells amazing.', null],
  ['bisi-f1', 'bisi', 'lola', 'text', 'members', 'published', 1.5, 'That finale outfit deserved an award.', null],
  ['chidi-f1', 'chidi', 'femi', 'text', 'members', 'published', 0.8, 'Episode 1 of the podcast had me crying with laughter.', null],
  ['ada-7', 'ada', 'ada_official', 'text', 'public', 'removed', 5, 'Removed by moderation during the demo story.', null],
  ['bisi-1', 'bisi', 'bisi_official', 'image', 'public', 'published', 5, 'https://cdn.example.com/demo/img/bisi-lookbook.jpg', 'Season 10 lookbook'],
  ['bisi-2', 'bisi', 'bisi_official', 'text', 'members', 'published', 3, 'Vote: which challenge outfit should I recreate next?', null],
  ['bisi-3', 'bisi', 'bisi_official', 'voice', 'originals_only', 'published', 1, 'https://cdn.example.com/demo/voice/bisi-thanks.m4a', 'A thank-you for my first fans'],
  ['bisi-4', 'bisi', 'bisi_official', 'text', 'members', 'archived', 20, 'Old giveaway post (archived).', null],
  ['chidi-1', 'chidi', 'chidi_official', 'voice', 'public', 'published', 7, 'https://cdn.example.com/demo/voice/chidi-ep1.m4a', 'Recap podcast, episode 1'],
  ['chidi-2', 'chidi', 'chidi_official', 'text', 'members', 'published', 2, 'Tell me your best house moment and I will roast it on the next episode.', null],
  ['chidi-3', 'chidi', 'chidi_official', 'text', 'members', 'scheduled', -1, 'Episode 2 drops tomorrow.', 'Episode 2 is coming'],
]

// [key, drop, author, body, parent reply key or null, status, days ago]
const REPLIES = [
  ['r1', 'ada-1', 'tunde', 'Been waiting for this! Original #1 reporting in.', null, 'active', 5.9],
  ['r2', 'ada-1', 'zara', 'The kitchen talks were the best part of the season.', null, 'active', 5.5],
  ['r3', 'ada-1', 'femi', 'Agreed, Zara!', 'r2', 'active', 5.4],
  ['r4', 'ada-2', 'ngozi', 'I KNEW the rice was not burnt on purpose.', null, 'active', 3.8],
  ['r5', 'ada-4', 'kwame', 'Watching from Accra!', null, 'active', 0.1],
  ['r6', 'ada-4', 'spam_bot_99', 'Get 10k followers FREE at totally-legit.example', null, 'removed', 0.1],
  ['r7', 'bisi-2', 'lola', 'The yellow one from week 3, please!', null, 'active', 2.8],
  ['r8', 'bisi-2', 'efua', 'Week 3 for sure.', 'r7', 'active', 2.7],
  ['r9', 'chidi-2', 'sipho', 'When you fell in the pool during the task. Classic.', null, 'active', 1.9],
  ['r10', 'chidi-2', 'tunde', 'Deleted my own reply.', null, 'deleted', 1.8],
]

// drop key -> usernames who liked it
const LIKES = {
  'ada-1': ['tunde', 'zara', 'femi', 'ngozi', 'kwame', 'amara', 'sipho'],
  'ada-2': ['tunde', 'zara', 'ngozi'],
  'ada-3': ['tunde', 'zara'],
  'ada-4': ['kwame', 'femi'],
  'bisi-1': ['zara', 'lola', 'efua', 'tunde'],
  'bisi-2': ['lola', 'efua'],
  'chidi-1': ['femi', 'kwame', 'tunde', 'sipho', 'efua'],
  'chidi-2': ['sipho'],
}

// [key, community, creator, title, description, xp, deadline days ahead (negative = past), status, review, proof]
const MISSIONS = [
  // kind: 'reply' finishes when the fan replies to that post (the app sees it); 'post' when they post in the community.
  ['m-ada-1', 'ada', 'ada_official', 'Introduce yourself', 'Reply to the welcome post and tell us your favourite moment.', 10, null, 'approved', 'auto', 'none', 'reply', 'ada-1'],
  ['m-ada-4', 'ada', 'ada_official', 'Say hi to the fans', 'Write your first fan post in the community.', 15, null, 'approved', 'auto', 'none', 'post', null],
  ['m-ada-2', 'ada', 'ada_official', 'Cook the jollof', 'Cook the jollof from my recipe card and share a photo link.', 50, 7, 'approved', 'owner', 'link'],
  ['m-ada-3', 'ada', 'ada_official', 'Reunion live-chat', 'Join the reunion watch party.', 20, -1, 'approved', 'auto', 'none'],
  ['m-bisi-1', 'bisi', 'bisi_official', 'Recreate a look', 'Recreate one challenge outfit and describe it.', 40, 10, 'approved', 'owner', 'text'],
  ['m-bisi-2', 'bisi', 'bisi_official', 'Fan-suggested: style poll', 'Waiting for Bisi to approve this mission.', 15, 14, 'pending', 'auto', 'none'],
  ['m-chidi-1', 'chidi', 'chidi_official', 'Share the podcast', 'Share episode 1 and paste the link.', 25, 5, 'approved', 'owner', 'link'],
  ['m-chidi-2', 'chidi', 'chidi_official', 'Old trivia night', 'Closed by Chidi.', 10, null, 'closed', 'auto', 'none'],
]

// [mission, user, status, proof link, proof text, rejection reason, days ago]
const COMPLETIONS = [
  ['m-ada-1', 'tunde', 'approved', null, null, null, 5],
  ['m-ada-1', 'zara', 'approved', null, null, null, 5],
  ['m-ada-1', 'femi', 'approved', null, null, null, 4],
  ['m-ada-2', 'tunde', 'approved', 'https://photos.example.com/tunde-jollof', null, null, 2],
  ['m-ada-2', 'ngozi', 'submitted', 'https://photos.example.com/ngozi-jollof', null, null, 1],
  ['m-ada-2', 'kwame', 'submitted', 'https://photos.example.com/kwame-jollof', null, null, 0.5],
  ['m-ada-2', 'amara', 'rejected', 'https://photos.example.com/not-jollof', null, 'That is fried rice, not jollof!', 1.5],
  ['m-bisi-1', 'zara', 'approved', null, 'Recreated the week 3 yellow dress with thrifted fabric.', null, 2],
  ['m-bisi-1', 'lola', 'submitted', null, 'Did the denim look from the finale.', null, 0.7],
  ['m-chidi-1', 'femi', 'approved', 'https://social.example.com/femi/post/1', null, null, 3],
  ['m-chidi-1', 'sipho', 'submitted', 'https://social.example.com/sipho/post/7', null, null, 0.3],
]

// [key, name, description, community or null, sort]
const BADGES = [
  ['b-pioneer', 'Pilot Pioneer', 'Joined Clautverse during the pilot.', null, 0],
  ['b-mission', 'Mission Starter', 'Completed a first mission.', null, 1],
  ['b-ada-chef', 'Kitchen Crew', "Cooked a dish from Ada's Kitchen.", 'ada', 2],
  ['b-bisi-style', 'Style Icon', 'Recreated a Bisi look.', 'bisi', 3],
]
const AWARDS = [['b-pioneer', ['tunde', 'zara', 'femi', 'ngozi', 'kwame']], ['b-mission', ['tunde', 'zara', 'femi']], ['b-ada-chef', ['tunde']], ['b-bisi-style', ['zara']]]

// [key, community, host, title, description, starts days ahead, hours long, status, rsvp usernames]
const PARTIES = [
  ['p-ada-reunion', 'ada', 'ada_official', 'Reunion watch-along', 'Watch the reunion together; live chat on the stream page.', 0.25, 3, 'scheduled', ['tunde', 'zara', 'femi', 'kwame']],
  ['p-bisi-finale', 'bisi', 'bisi_official', 'Finale rewatch', 'Rewatching the finale outfits, scene by scene.', 3, 2, 'scheduled', ['zara', 'lola', 'efua']],
  ['p-chidi-live', 'chidi', 'chidi_official', 'Podcast recording, live', 'Join while we record episode 2.', -0.02, 2, 'live', ['femi', 'sipho']],
  ['p-ada-past', 'ada', 'ada_official', 'Week 1 recap', 'Our first party.', -6, 2, 'ended', ['tunde', 'ngozi']],
  ['p-chidi-cancel', 'chidi', 'chidi_official', 'Trivia night', 'Cancelled: Chidi was travelling.', 2, 2, 'cancelled', []],
]

await sql.begin(async (tx) => {
  for (const [slug, name, active, sort] of CATEGORIES)
    await tx`insert into category (slug, name, active, sort_order) values (${slug}, ${name}, ${active}, ${sort}) on conflict (slug) do update set sort_order = excluded.sort_order`
  for (const [code, name] of COUNTRIES)
    await tx`insert into country (code, name) values (${code}, ${name}) on conflict (code) do nothing`
  const [{ id: realityTv }] = await tx`select id from category where slug = 'reality-tv'`
  const countryId = Object.fromEntries((await tx`select id, code from country`).map(r => [r.code, r.id]))

  // Accounts: emails verified so they can sign in straight away.
  for (const [username, displayName, roles, status, onboardingStatus] of USERS) {
    const userId = uid(username)
    await tx`insert into "user" (id, name, email, email_verified, username, display_name, date_of_birth, roles, status, onboarding_status, created_at)
      values (${userId}, ${displayName}, ${`${username}@${DOMAIN}`}, true, ${username}, ${displayName}, '1998-05-14', ${roles}, ${status}, ${onboardingStatus}, ${ago(30)})
      on conflict (id) do update set roles = excluded.roles, status = excluded.status`
    await tx`insert into account (id, account_id, provider_id, user_id, password)
      values (${`acct_${userId}`}, ${userId}, 'credential', ${userId}, ${passwordHash}) on conflict (id) do nothing`
  }

  // Stars. Existing rows (from the old seed) only get an owner attached if they have none.
  for (const [slug, name, cc, knownFor, bio, owner] of STARS) {
    await tx`insert into talent (slug, name, category_id, country_id, known_for, bio, links, user_id)
      values (${slug}, ${name}, ${realityTv}, ${countryId[cc]}, ${knownFor}, ${bio}, ${tx.json([{ label: 'Fan page', url: `https://example.com/${slug}` }])}, ${owner ? uid(owner) : null})
      on conflict (slug) do nothing`
    await tx`update talent set bio = ${bio}, user_id = ${owner ? uid(owner) : null} where slug = ${slug} and user_id is null and (bio is null or bio = 'Housemate')`
    // Older local databases carry a real show name here; demo data must stay fictional.
    await tx`update talent set known_for = ${knownFor} where slug = ${slug} and known_for is distinct from ${knownFor}`
  }
  const talentId = Object.fromEntries((await tx`select id, slug from talent`).map(r => [r.slug, r.id]))

  // Shows, their seasons (newest = the year above, one season per year) and who appeared in them.
  for (const [slug, name, network, cc, seasons, lastYear] of SHOWS) {
    await tx`insert into show (slug, name, network, category_id, country_id, image_url)
      values (${slug}, ${name}, ${network}, ${realityTv}, ${countryId[cc]}, ${`https://picsum.photos/seed/${slug}-show/200/200`}) on conflict (slug) do nothing`
    const [{ id: showId }] = await tx`select id from show where slug = ${slug}`
    for (let n = 1; n <= seasons; n++)
      await tx`insert into season (show_id, number, name, year) values (${showId}, ${n}, ${`Season ${n}`}, ${lastYear - (seasons - n)}) on conflict (show_id, number) do nothing`
  }
  for (const [showSlug, number, stars] of APPEARANCES) {
    const [{ id: seasonId }] = await tx`select se.id from season se join show sh on sh.id = se.show_id where sh.slug = ${showSlug} and se.number = ${number}`
    for (const star of stars)
      await tx`insert into season_talent (season_id, talent_id) values (${seasonId}, ${talentId[star]}) on conflict do nothing`
  }

  // Onboarding picks for everyone who has started onboarding.
  for (const [username, , , , ob] of USERS) {
    if (ob === 'not_started') continue
    await tx`insert into onboarding (user_id, category_id, category_ids, talent_ids, completed_at)
      values (${uid(username)}, ${realityTv}, ${[realityTv]}, ${[talentId.ada, talentId.bisi]}, ${ob === 'completed' ? ago(29) : null}) on conflict (user_id) do nothing`
  }

  for (const [key, star, name, description, status] of COMMUNITIES)
    await tx`insert into community (id, owner_talent_id, slug, name, description, rules, status, created_at)
      values (${id(`community:${key}`)}, ${talentId[star]}, ${`${key}-community`}, ${name}, ${description}, ${RULES}, ${status}, ${ago(28)}) on conflict do nothing`

  for (const [key, members] of Object.entries(MEMBERS)) {
    let position = 0
    for (const [username, lane, status = 'active'] of members) {
      position++
      const removed = status === 'removed'
      await tx`insert into membership (id, user_id, community_id, status, lane, original_position, joined_at, left_at, removal_count, blocked_until)
        values (${id(`membership:${key}:${username}`)}, ${uid(username)}, ${id(`community:${key}`)}, ${status}, ${lane}, ${position}, ${ago(27 - position * 0.5)},
          ${status === 'active' ? null : ago(3)}, ${removed ? 1 : 0}, ${removed ? ahead(27) : null}) on conflict do nothing`
    }
    await tx`update community set originals_assigned = greatest(originals_assigned, ${position}) where id = ${id(`community:${key}`)}`
  }

  // Demo moderators: members the Star trusts. They can review fan posts, run missions and create watch parties.
  for (const [key, mods] of Object.entries({ ada: ['zara', 'ngozi'], bisi: ['lola'], chidi: ['kwame'] })) {
    for (const username of mods)
      await tx`insert into community_moderator (community_id, user_id, added_by) values (${id(`community:${key}`)}, ${uid(username)}, ${uid(`${key}_official`)}) on conflict do nothing`
  }

  for (const [key, c, author, type, audience, status, days, body, teaser] of DROPS) {
    const publishAt = days === null ? null : (days >= 0 ? ago(days) : ahead(-days))
    await tx`insert into drop (id, community_id, author_id, type, body, teaser, audience, status, publish_at, created_at)
      values (${id(`drop:${key}`)}, ${id(`community:${c}`)}, ${uid(author)}, ${type}, ${body}, ${teaser}, ${audience}, ${status}, ${publishAt}, ${days === null || days < 0 ? ago(0.5) : ago(days)})
      on conflict (id) do nothing`
  }
  for (const [key, d, author, body, parent, status, days] of REPLIES)
    await tx`insert into reply (id, drop_id, author_id, parent_reply_id, body, status, created_at)
      values (${id(`reply:${key}`)}, ${id(`drop:${d}`)}, ${uid(author)}, ${parent ? id(`reply:${parent}`) : null}, ${body}, ${status}, ${ago(days)}) on conflict (id) do nothing`
  for (const [d, users] of Object.entries(LIKES))
    for (const u of users)
      await tx`insert into drop_reaction (drop_id, user_id) values (${id(`drop:${d}`)}, ${uid(u)}) on conflict do nothing`

  await tx`insert into app_setting (key, value, updated_by) values ('xp_rules', ${tx.json({ missionXpMin: 5, missionXpMax: 100 })}, ${uid('demo_admin')}) on conflict (key) do nothing`

  const xpOf = {}
  for (const [key, c, creator, title, description, xp, deadline, status, review, proof, kind = 'self', target = null] of MISSIONS) {
    xpOf[key] = xp
    await tx`insert into mission (id, community_id, creator_id, title, description, xp_reward, deadline, status, review, proof, kind, target_drop_id, created_at)
      values (${id(`mission:${key}`)}, ${id(`community:${c}`)}, ${uid(creator)}, ${title}, ${description}, ${xp}, ${deadline === null ? null : ahead(deadline)},
        ${status}, ${review}, ${proof}, ${kind}, ${target ? id(`drop:${target}`) : null}, ${ago(10)}) on conflict (id) do update set kind = excluded.kind, target_drop_id = excluded.target_drop_id, description = excluded.description`
  }
  // A target on a few missions, for the progress bar on the card.
  for (const [key, target] of Object.entries({ 'm-ada-2': 1000, 'm-bisi-1': 500, 'm-chidi-1': 200 }))
    await tx`update mission set target_count = ${target} where id = ${id(`mission:${key}`)}`
  // Approved completions earn XP through the ledger, linked both ways like grantXp does.
  for (const [m, u, status, link, text, reason, days] of COMPLETIONS) {
    const cId = id(`completion:${m}:${u}`)
    const xId = status === 'approved' ? id(`xp:${m}:${u}`) : null
    const mission = MISSIONS.find(x => x[0] === m)
    const reviewer = status === 'submitted' || mission[8] === 'auto' ? null : uid(mission[2])
    if (xId)
      await tx`insert into xp_transaction (id, user_id, amount, source_type, source_id, actor_id, created_at)
        values (${xId}, ${uid(u)}, ${xpOf[m]}, 'mission_completion', ${cId}, ${reviewer}, ${ago(days)}) on conflict do nothing`
    await tx`insert into mission_completion (id, mission_id, user_id, status, proof_link, proof_text, rejection_reason, xp_transaction_id, reviewed_by, created_at, reviewed_at)
      values (${cId}, ${id(`mission:${m}`)}, ${uid(u)}, ${status}, ${link}, ${text}, ${reason}, ${xId}, ${reviewer}, ${ago(days)}, ${status === 'submitted' ? null : ago(days - 0.1)})
      on conflict do nothing`
  }
  await tx`insert into xp_transaction (id, user_id, amount, source_type, source_id, actor_id, reason, created_at)
    values (${id('xp:adjust:zara')}, ${uid('zara')}, 30, 'admin_adjustment', ${id('xp:adjust:zara')}, ${uid('demo_admin')}, 'Pilot feedback session bonus', ${ago(1)}) on conflict do nothing`

  for (const [key, name, description, c, sort] of BADGES)
    await tx`insert into badge (id, name, description, icon_url, community_id, sort_order)
      values (${id(`badge:${key}`)}, ${name}, ${description}, ${`https://cdn.example.com/demo/badges/${key}.png`}, ${c ? id(`community:${c}`) : null}, ${sort}) on conflict (id) do nothing`
  for (const [b, users] of AWARDS)
    for (const u of users)
      await tx`insert into badge_award (badge_id, user_id, awarded_by, awarded_at) values (${id(`badge:${b}`)}, ${uid(u)}, ${uid('demo_admin')}, ${ago(2)}) on conflict do nothing`

  for (const [key, c, host, title, description, starts, hours, status, rsvps] of PARTIES) {
    const startsAt = new Date(Date.now() + starts * DAY)
    await tx`insert into watch_party (id, community_id, host_id, title, description, starts_at, ends_at, time_zone, link, status, created_at)
      values (${id(`party:${key}`)}, ${id(`community:${c}`)}, ${uid(host)}, ${title}, ${description}, ${startsAt}, ${new Date(startsAt.getTime() + hours * 3_600_000)},
        'Africa/Lagos', ${`https://stream.example.com/${key}`}, ${status}, ${ago(7)}) on conflict (id) do nothing`
    for (const u of rsvps)
      await tx`insert into watch_party_rsvp (party_id, user_id) values (${id(`party:${key}`)}, ${uid(u)}) on conflict do nothing`
  }

  // Star applications: Kemi's was accepted (she is now a Star), two wait in the admin queue, one was declined.
  const apps = [
    ['app-kemi', 'kemi_official', 'Kemi', 'Season 11 housemate from Accra.', 'accepted', 'Verified with the production team.', talentId.kemi, 12],
    ['app-dayo', 'dayo', 'Dayo D', 'Season 11 runner-up. Want to start a fandom!', 'pending', null, null, 1],
    ['app-efua', 'efua', 'Efua', 'Former Season 8 housemate.', 'pending', null, null, 0.4],
    ['app-lola', 'lola', 'Lola Official', 'I am a big fan of the show.', 'declined', 'We could not match this account to a housemate.', null, 6],
  ]
  for (const [key, u, name, bio, status, reason, tId, days] of apps)
    await tx`insert into talent_application (id, user_id, category_id, display_name, bio, links, status, decision_reason, talent_id, decided_by, submitted_at, decided_at)
      values (${id(key)}, ${uid(u)}, ${realityTv}, ${name}, ${bio}, ${tx.json([{ label: 'Show profile', url: `https://example.com/cast/${u}` }])}, ${status}, ${reason}, ${tId},
        ${status === 'pending' ? null : uid('demo_admin')}, ${ago(days)}, ${status === 'pending' ? null : ago(days - 1)}) on conflict (id) do nothing`

  // Reports: three open in the admin queue, one already actioned.
  const reports = [
    ['rep-1', 'tunde', 'reply', id('reply:r6'), 'spam', 'Spam link in the replies.', 'actioned', 'content_removed', 0.1],
    ['rep-2', 'zara', 'user', uid('spam_bot_99'), 'spam', 'Posting the same link everywhere.', 'open', null, 0.1],
    ['rep-3', 'femi', 'drop', id('drop:bisi-2'), 'other', 'Testing the report flow for the demo.', 'open', null, 0.5],
    ['rep-4', 'ngozi', 'community', id('community:chidi'), 'harassment', 'A member keeps mocking others in replies.', 'open', null, 1],
  ]
  for (const [key, by, type, target, reason, details, status, action, days] of reports)
    await tx`insert into report (id, reporter_id, target_type, target_id, reason, details, status, action, decided_by, created_at, decided_at)
      values (${id(key)}, ${uid(by)}, ${type}, ${target}, ${reason}, ${details}, ${status}, ${action}, ${status === 'open' ? null : uid('demo_admin')}, ${ago(days)}, ${status === 'open' ? null : ago(days / 2)})
      on conflict (id) do nothing`

  await tx`insert into block (id, blocker_id, blocked_id) values (${id('block:tunde:spam')}, ${uid('tunde')}, ${uid('spam_bot_99')}) on conflict do nothing`

  // Tunde's inbox: a mix of read and unread.
  const notes = [
    ['n1', 'tunde', 'drop.published', { dropId: id('drop:ada-4'), communityId: id('community:ada') }, null, 0.2],
    ['n2', 'tunde', 'mission.completion_approved', { missionId: id('mission:m-ada-2') }, null, 2],
    ['n3', 'tunde', 'badge.awarded', { badgeId: id('badge:b-ada-chef') }, null, 2],
    ['n4', 'tunde', 'watch_party.created', { partyId: id('party:p-ada-reunion'), communityId: id('community:ada') }, ago(1), 3],
    ['n5', 'zara', 'reply.replied', { replyId: id('reply:r3'), dropId: id('drop:ada-1') }, null, 5.4],
    ['n6', 'amara', 'mission.completion_rejected', { missionId: id('mission:m-ada-2'), reason: 'That is fried rice, not jollof!' }, null, 1.4],
    ['n7', 'kemi_official', 'talent_application.accepted', { applicationId: id('app-kemi') }, ago(10), 11],
    ['n8', 'lola', 'talent_application.declined', { applicationId: id('app-lola') }, null, 5],
  ]
  for (const [key, u, type, data, readAt, days] of notes)
    await tx`insert into notification (id, user_id, type, data, read_at, created_at) values (${id(key)}, ${uid(u)}, ${type}, ${tx.json(data)}, ${readAt}, ${ago(days)}) on conflict (id) do nothing`

  // Admin audit trail matching the story above.
  const audits = [
    ['a1', 'application.accepted', 'talent_application', id('app-kemi'), {}, 11],
    ['a2', 'application.declined', 'talent_application', id('app-lola'), { reason: 'We could not match this account to a housemate.' }, 5],
    ['a3', 'community.vetoed', 'community', id('community:jabu'), { reason: 'Repeated rule breaks' }, 4],
    ['a4', 'drop.removed', 'drop', id('drop:ada-7'), {}, 4],
    ['a5', 'reply.removed', 'reply', id('reply:r6'), { reportId: id('rep-1') }, 0.05],
    ['a6', 'membership.removed', 'membership', id('membership:ada:spam_bot_99'), {}, 3],
    ['a7', 'user.suspended', 'user', uid('spam_bot_99'), { reason: 'Spam' }, 3],
    ['a8', 'badge.created', 'badge', id('badge:b-pioneer'), {}, 9],
    ['a9', 'xp.adjusted', 'user', uid('zara'), { amount: 30, reason: 'Pilot feedback session bonus' }, 1],
  ]
  for (const [key, action, type, target, meta, days] of audits)
    await tx`insert into admin_audit (id, actor_id, action, target_type, target_id, metadata, created_at)
      values (${id(key)}, ${uid('demo_admin')}, ${action}, ${type}, ${target}, ${tx.json(meta)}, ${ago(days)}) on conflict (id) do nothing`

  // Placeholder pictures (picsum.photos, seeded so every run gets the same ones). Replace with real photos later.
  const pic = (seed, w, h) => `https://picsum.photos/seed/${seed}/${w}/${h}`
  for (const [key] of COMMUNITIES)
    await tx`update community set image_url = ${pic(`${key}-avatar`, 240, 240)}, cover_url = ${pic(`${key}-cover`, 900, 560)} where id = ${id(`community:${key}`)}`
  for (const [slug] of STARS)
    await tx`update talent set image_url = ${pic(`${slug}-star`, 400, 400)} where slug = ${slug} and image_url is null`
  // Explore hero carousel: [key, title, subtitle, community, sort]
  for (const [key, title, subtitle, c, sort] of [
    ['b-ada', "Ada's Kitchen is open", 'Recipes, voice notes and behind-the-scenes', 'ada', 0],
    ['b-bisi', 'House of Bisi: finale lookbook', 'Style drops and challenge watch-alongs', 'bisi', 1],
    ['b-chidi', 'Chidi Cracks Up goes live', 'Weekly podcast recaps and trivia nights', 'chidi', 2],
  ])
    await tx`insert into banner (id, title, subtitle, image_url, community_id, sort_order)
      values (${id(`banner:${key}`)}, ${title}, ${subtitle}, ${pic(`${key}-banner`, 900, 600)}, ${id(`community:${c}`)}, ${sort}) on conflict (id) do nothing`

  // Counters are stored on the rows; recompute them for demo communities so they match the data.
  const demoCommunities = COMMUNITIES.map(([k]) => id(`community:${k}`))
  await tx`update community c set member_count = (select count(*) from membership m where m.community_id = c.id and m.status = 'active') where c.id = any(${demoCommunities})`
  await tx`update drop d set like_count = (select count(*) from drop_reaction r where r.drop_id = d.id),
    reply_count = (select count(*) from reply r where r.drop_id = d.id and r.status = 'active') where d.community_id = any(${demoCommunities})`
  await tx`update watch_party p set rsvp_count = (select count(*) from watch_party_rsvp r where r.party_id = p.id) where p.community_id = any(${demoCommunities})`
})
await sql.end()
console.log(`seeded demo data. Sign in as any demo user, e.g. tunde@${DOMAIN} / ${DEMO_PASSWORD} (admin: demo_admin@${DOMAIN})`)
