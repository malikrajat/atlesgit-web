/**
 * Shared copy guard for the AtlasGit website.
 *
 * Terms are assembled from fragments so the rejected names and claims never
 * appear literally in this repository or in the built site. The verifier and
 * test suite use these patterns to reject competitor names, legacy feature
 * naming, retired origin-story boilerplate and unqualified privacy claims in
 * dist/, plus competitor and legacy naming in repository sources.
 */
const t = (...parts) => parts.join('')
const rx = (...parts) => new RegExp(parts.join(''), 'i')
const escape = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

const COMPETITOR_TERMS = [
  t('krak', 'en'),
  t('kara', 'ken'),
  t('axo', 'soft'),
  t('git', 'lens'),
  t('git', ' lens'),
  t('kep', 'ler'),
  t('launch', 'pad'),
  t('code', 'maps'),
  t('code', ' maps'),
  t('source', 'tree'),
  t('source', ' tree'),
  t('github', ' ', 'desktop'),
  t('github', '-', 'desktop'),
]

const LEGACY_FEATURE_TERMS = [
  t('agent ', 'sessions'),
  t('agent ', 'session'),
  t('copi', 'lot'),
  t('graph', '-', 'workspace'),
  t('workspace', '-', 'wip'),
  t('from plan to ', 'main'),
  t('plan to ', 'main'),
  t('code ', 'flow'),
  t('workspaces', ' & repos'),
  t('auto-resolve with ', 'ai'),
]

const LEGACY_NARRATIVE_PATTERNS = [
  rx('not ', 'affiliated'),
  rx('non-', 'affiliation'),
  rx('clean[- ]', 'room'),
  rx('legal[- ]', 'review'),
  rx('reference[- ]', 'derived'),
  rx('reference ', 'material'),
  rx('\\bproven', 'ance\\b'),
  rx('pre-?', 'cleanup'),
  rx('\\bderived ', 'from\\b'),
  rx('reference[- ]', 'archive'),
  rx('legal[- ]', 'archive'),
  rx('legal[- ]', 'hold'),
]

const PRIVACY_PATTERNS = [
  [rx('nothing ', 'leaves ', 'your (?:', 'machine|computer)'), 'unqualified absolute-locality claim'],
  [rx('never ', 'leaves? ', 'your (?:', 'machine|computer)'), 'unqualified absolute-locality claim'],
  [rx('\\bcompletely ', 'private\\b'), 'unqualified absolute-privacy claim'],
  [rx('\\bphones ', 'home\\b'), 'colloquial telemetry wording'],
  [rx('100%\\s+', 'local'), 'unqualified full-locality claim'],
  [rx('100%\\s+on your ', 'machine'), 'unqualified full-locality claim'],
  [rx('when you ', 'trigger them'), 'inaccurate network-trigger wording'],
]

/** @type {Array<[RegExp, string]>} */
export const BANNED_DIST_PATTERNS = [
  ...COMPETITOR_TERMS.map((term) => [new RegExp(escape(term), 'i'), 'competitor or third-party product name']),
  ...LEGACY_FEATURE_TERMS.map((term) => [new RegExp(escape(term), 'i'), 'legacy naming or competitor-style messaging']),
  ...LEGACY_NARRATIVE_PATTERNS.map((pattern) => [pattern, 'legacy narrative or affiliation boilerplate']),
  ...PRIVACY_PATTERNS,
]

/** Patterns that must never appear in the repository's own text sources. */
export const BANNED_REPO_PATTERNS = [
  ...COMPETITOR_TERMS.map((term) => [term, 'competitor or third-party product name']),
  ...LEGACY_FEATURE_TERMS.map((term) => [term, 'legacy naming or competitor-style messaging']),
  [t('v1.', '14'), 'legacy release label'],
  [t('1.', '14 clean'), 'legacy release label'],
  [t('pre-1.', '14'), 'legacy release label'],
  [t('legal', ' review'), 'retired legal wording'],
  [t('clean', '-room'), 'retired origin wording'],
  [t('clean', ' room'), 'retired origin wording'],
  [t('proven', 'ance'), 'origin-story narrative'],
  [t('pre', 'cleanup'), 'legacy archive reference'],
  [t('reference', '-archive'), 'legacy archive reference'],
  [t('legal', '-archive'), 'legacy archive reference'],
  [t('legal', '-hold'), 'legacy archive reference'],
  [t('not ', 'affiliated'), 'affiliation boilerplate'],
]

export function scanText(text, patterns = BANNED_DIST_PATTERNS) {
  const hits = []
  for (const [pattern, label] of patterns) {
    const re = pattern instanceof RegExp ? pattern : new RegExp(escape(pattern), 'i')
    if (re.test(text)) hits.push(label)
  }
  return hits
}
