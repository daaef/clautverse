import { RegExpMatcher, englishDataset, englishRecommendedTransformers } from 'obscenity'

/**
 * Automatic check for fan posts. Runs on our server only (nothing is sent to an outside service).
 * `flagged` means "hold for a human", never "delete": the Star or an admin decides.
 *
 * The engine is one function so a stronger one (a moderation model) can replace it later without touching
 * the callers. Until then it is a word list: the `obscenity` dataset (handles look-alike characters such as
 * "sh1t" and repeated letters) plus the normalisation and phrases below. It cannot read images or judge context.
 */
export interface ScreenResult { flagged: boolean, reasons: string[] }

const matcher = new RegExpMatcher({ ...englishDataset.build(), ...englishRecommendedTransformers })

// Phrases that are harmful together even though each word is fine on its own.
const PHRASES = [/\bkill\s+yourself\b/i, /\bkys\b/i, /\bgo\s+die\b/i, /\bi('| a)?m\s+going\s+to\s+(kill|hurt)\s+you\b/i, /\bhope\s+you\s+die\b/i]

/** "f u c k" and "f.u.c.k" → "fuck": single letters separated by spaces or punctuation are joined. */
export function collapseSpelledOut(text: string): string {
  return text.replace(/\b(?:[a-z0-9][\s._*-]+){2,}[a-z0-9]\b/gi, run => run.replace(/[\s._*-]+/g, ''))
}

export function screenTextSync(text: string): ScreenResult {
  const reasons: string[] = []
  const candidates = [text, collapseSpelledOut(text)]
  if (candidates.some(t => matcher.hasMatch(t))) reasons.push('offensive_language')
  if (candidates.some(t => PHRASES.some(re => re.test(t)))) reasons.push('threat_or_self_harm')
  return { flagged: reasons.length > 0, reasons }
}

export async function screenText(text: string): Promise<ScreenResult> {
  return screenTextSync(text)
}
