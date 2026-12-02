import 'server-only'

import { gateway, generateText, Output, stepCountIs } from 'ai'
import { z } from 'zod'
import { cleanCopy } from './claims.ts'
import { emptyFacts, type SiteFacts } from './facts.ts'
import { PROFILE_BUILD_MODEL } from './write.ts'

const factsSchema = z.object({
  schoolName: z.string(),
  graduationYear: z.number().int().nullable(),
  practicingSinceYear: z.number().int().nullable(),
  yearsInPractice: z.number().int().nullable(),
  postDoctoralTraining: z.array(z.string()).max(10),
  education: z.array(z.object({ degree: z.string(), school: z.string() })).max(6),
  languages: z.array(z.string()).max(6),
  highlights: z.array(z.string()).max(8),
  amenities: z.array(z.string()).max(10),
  parkingInfo: z.string(),
  acceptsWalkins: z.boolean().nullable(),
  freeConsultation: z.boolean().nullable(),
  team: z.array(z.object({
    name: z.string(),
    credentials: z.string(),
    role: z.string(),
    relationship: z.enum(['owner', 'associate', 'staff', 'unknown']),
    bio: z.string(),
  })).max(6),
})

const FACT_RULES = [
  'You read the public pages of one chiropractic practice and return facts for a directory listing.',
  'Use only what the pages say. If a fact is not stated, return an empty string, an empty list or null. Never guess or infer.',
  'schoolName is the chiropractic school of the doctor named in the doctor hint. graduationYear and practicingSinceYear only when the pages state them.',
  'yearsInPractice only when the pages say a number of years in practice or of experience.',
  'postDoctoralTraining lists certifications, diplomates and advanced technique training the pages name for that doctor.',
  'highlights are 3 to 8 short factual lines (under 120 characters) about how this practice works, such as techniques, scans, who they serve, what a visit includes.',
  'amenities are physical or service features named on the pages, such as a kids play area, on site x-ray, or a nursing room.',
  'team lists every doctor the pages name. relationship is "owner" only when the pages say owner, co-owner, founder, co-founder or partner. Otherwise "associate" for another doctor, or "staff".',
  'bio for a team member is two or three third person sentences using only the pages. Say "patients". Do not claim to cure, heal or treat any disease, do not promise results, do not mention medication, and do not use em or en dashes.',
  'Never mention AlignLife.',
].join('\n')

/** Reads the extra profile facts. Returns empty facts when the model is unavailable. */
export async function readSiteFacts(input: {
  dossier: string
  doctorHint: string
  timeoutMs: number
}): Promise<SiteFacts> {
  if (input.dossier.trim().length < 80 || input.timeoutMs < 3000) return emptyFacts()
  try {
    const result = await generateText({
      model: PROFILE_BUILD_MODEL,
      instructions: FACT_RULES,
      prompt: `Doctor hint: ${input.doctorHint}\n\nPAGES\n${input.dossier.slice(0, 14000)}`,
      output: Output.object({ schema: factsSchema }),
      temperature: 0,
      maxOutputTokens: 2600,
      maxRetries: 1,
      abortSignal: AbortSignal.timeout(Math.min(input.timeoutMs, 25_000)),
    })
    const out = result.output
    return {
      ...out,
      team: out.team.map((member) => ({ ...member, bio: cleanCopy(member.bio).text })),
    }
  } catch {
    return emptyFacts()
  }
}

const URL_PATTERN = /https?:\/\/[^\s<>"')\]]+/gi

/** Web search through the AI Gateway. Returns candidate page URLs, best first. Throws when search is unavailable. */
export async function searchWebForUrls(query: string, timeoutMs: number): Promise<string[]> {
  const result = await generateText({
    model: PROFILE_BUILD_MODEL,
    tools: { perplexity_search: gateway.tools.perplexitySearch({ maxResults: 6 }) },
    stopWhen: stepCountIs(3),
    prompt: `Search the web for the official website of this chiropractic practice: ${query}. Reply with only the website URLs you found, one per line. Do not add any other text.`,
    temperature: 0,
    maxOutputTokens: 400,
    maxRetries: 0,
    abortSignal: AbortSignal.timeout(Math.min(Math.max(timeoutMs, 3000), 20_000)),
  })
  const urls: string[] = []
  const sources = (result as unknown as { sources?: { url?: string }[] }).sources || []
  for (const source of sources) if (typeof source?.url === 'string') urls.push(source.url)
  for (const match of (result.text || '').match(URL_PATTERN) || []) urls.push(match.replace(/[.,;]+$/, ''))
  return [...new Set(urls)].slice(0, 8)
}
