# UTM links for neurochiro.co

Every link we share goes to `https://www.neurochiro.co`, tagged so Vercel Web Analytics can show where visits came from. Use `src/lib/utm-links.ts` to build them. Do not hand-type them.

## Format

```
https://www.neurochiro.co/<path>?utm_source=<where>&utm_medium=<how>&utm_campaign=<what>&utm_content=<detail>
```

| Param | Meaning | Example |
| --- | --- | --- |
| `utm_source` | Where the link lives | `instagram`, `member_site`, `email` |
| `utm_medium` | How it was delivered | `dm`, `post`, `story`, `bio`, `badge` |
| `utm_campaign` | The job the link does | `city_page`, `weekly_city`, member slug |
| `utm_content` | One detail, usually the city slug | `boise-id` |

Values are lowercase letters, digits, underscore and hyphen only.

## Instagram

City page in a DM reply:

```
https://www.neurochiro.co/chiropractor/boise-id?utm_source=instagram&utm_medium=dm&utm_campaign=city_page&utm_content=boise-id
```

Change `utm_medium` to `post`, `story`, `bio`, `comment` or `reel` for the other places. Keep DMs under 1,000 characters.

```ts
import { instagramCityLink, instagramPageLink } from '@/lib/utm-links'

instagramCityLink('boise-id', 'dm')                      // city page, DM reply
instagramCityLink('boise-id', 'post', 'weekly_city')     // weekly city post
instagramPageLink('/directory', 'bio', 'profile_link')   // any other page
```

City slugs are `<city>-<state>` in lowercase, for example `boise-id`, `st-louis-mo`. Any city with a verified doctor is in the sitemap, so those pages exist. Other slugs may 404.

## Member badge

The "Find me on NeuroChiro" badge in the doctor portal (Network tab, Refer) links to the member's profile:

```
https://www.neurochiro.co/directory/<slug>?utm_source=member_site&utm_medium=badge&utm_campaign=<slug>
```

The text-link version uses `utm_medium=text_link`. Image: `https://www.neurochiro.co/badges/find-me-on-neurochiro-light.png` (also `-dark.png`, and `.svg` versions).

## Reading it in analytics

Vercel Web Analytics, Referrers or UTM Parameters panels. Filter `utm_source=instagram` for Instagram, `utm_source=member_site` for badge visits. Canonical URLs stay clean, so tagged links do not create duplicate pages in search.
