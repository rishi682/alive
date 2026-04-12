const MODELS = [
  'llama-3.3-70b-versatile',
  'llama3-70b-8192',
  'llama3-8b-8192',
  'mixtral-8x7b-32768',
]

const STOP_WORDS = new Set([
  'a', 'an', 'and', 'are', 'as', 'at', 'be', 'been', 'being', 'but', 'by',
  'can', 'could', 'did', 'do', 'does', 'for', 'from', 'had', 'has', 'have',
  'how', 'if', 'in', 'into', 'is', 'it', 'its', 'may', 'might', 'not', 'of',
  'on', 'or', 'that', 'the', 'their', 'there', 'these', 'this', 'those', 'to',
  'was', 'were', 'what', 'when', 'where', 'which', 'while', 'who', 'why',
  'will', 'with', 'would', 'you', 'your',
])

const CANONICAL_TOKENS = {
  ai: 'artificial_intelligence',
  ml: 'machine_learning',
  llm: 'language_model',
  models: 'model',
  transformers: 'transformer',
  genes: 'gene',
  biological: 'biology',
  physically: 'physics',
  factual: 'fact',
  facts: 'fact',
  uncertain: 'uncertainty',
  unsure: 'uncertainty',
  maybe: 'uncertainty',
  probably: 'uncertainty',
  likely: 'uncertainty',
  estimate: 'estimate',
  estimated: 'estimate',
  speculative: 'speculative',
  speculation: 'speculative',
  reasoning: 'reasoning',
  assumptions: 'assumption',
  assumed: 'assumption',
  verify: 'verification',
  verified: 'verification',
  evidence: 'evidence',
  confidence: 'confidence',
  debate: 'debate',
  critic: 'critique',
  critique: 'critique',
  flaws: 'flaw',
  issues: 'issue',
}

const UNCERTAINTY_REGEX = /\b(may|might|could|possibly|uncertain|uncertainty|unclear|unknown|estimate|estimated|approximate|likely|probably|suggests?)\b/i
const NEGATION_REGEX = /\b(no|not|never|cannot|can't|won't|isn't|aren't|without|fails?|false)\b/i
const NUMERIC_REGEX = /\b\d+(\.\d+)?(%| percent|x| times| years?| days?| hours?)?\b/gi

export const MEMORY_STORE = [
  { id: 1, query: 'How does quantum computing work?', topic: 'Physics', conf: 91, time: '2h ago', verified: true },
  { id: 2, query: 'Explain transformer architecture', topic: 'AI/ML', conf: 87, time: '5h ago', verified: true },
  { id: 3, query: 'What is dark matter?', topic: 'Cosmology', conf: 74, time: '1d ago', verified: false },
  { id: 4, query: 'How does CRISPR gene editing work?', topic: 'Biology', conf: 89, time: '2d ago', verified: true },
]

const failureMemory = {
  clusters: [],
  nextId: 1,
}

const REFRAME_PROMPT = `You are ALIVE's question reframing layer.

Reinterpret the user's query before reasoning. Preserve intent, remove ambiguity, and identify what the system should and should not claim.

OUTPUT STRICT JSON:
{
  "reframed_question": "clear restatement of the question",
  "intent": "what the user is really asking for",
  "scope": "what a good answer must cover",
  "ambiguities": ["ambiguity 1", "ambiguity 2"],
  "answer_style": "factual|conceptual|comparative|procedural|undecidable"
}`

const MULTI_GEN_PROMPT = `You are ALIVE's multi-generation stage.

Produce 3 genuinely different candidate answers. Each answer must expose assumptions, evidence quality, and uncertainty.

Difficulty:
- LOW: simple factual, clear ground truth
- MEDIUM: multi-step or partially ambiguous
- HIGH: abstract, cross-domain, speculative, or undecidable

Type:
- factual
- conceptual
- reasoning
- undecidable

OUTPUT STRICT JSON:
{
  "type": "factual|conceptual|reasoning|undecidable",
  "difficulty": "LOW|MEDIUM|HIGH",
  "difficulty_reason": "one sentence",
  "complexity_flag": true,
  "answers": [
    {
      "text": "answer",
      "confidence": 0,
      "reasoning_summary": "one sentence",
      "assumptions": ["a1"],
      "evidence_strength": "weak|moderate|strong",
      "reasoning_type": "factual|conceptual|speculative"
    }
  ]
}`

const ALPHA_PROMPT = `You are Agent Alpha, the strongest defender of the current answer.

Defend the answer using precise reasoning, specific support points, and explicit acknowledgement of what makes it robust.

OUTPUT STRICT JSON:
{
  "alpha": "2-3 sentences",
  "score": 1,
  "key_support_points": ["p1", "p2"]
}`

const BETA_PROMPT = `You are Agent Beta, the adversarial skeptic.

You must find concrete flaws. No generic criticism. Focus on assumptions, factual overreach, missing edge cases, or reasoning breaks.

OUTPUT STRICT JSON:
{
  "beta": "2-3 sentences",
  "score": -1,
  "issues": [
    {
      "id": "ISSUE-1",
      "category": "factual_conflict|assumption_conflict|reasoning_gap|uncertainty_overlap",
      "severity": "low|medium|high",
      "flaw": "specific flaw",
      "targeted_claim": "which claim is affected",
      "required_fix": "what must change"
    }
  ],
  "challenged_assumptions": ["a1"]
}`

const GAMMA_PROMPT = `You are Agent Gamma, the neutral judge.

Evaluate Alpha and Beta. Say what looks stable, what remains contested, and how severe the unresolved disagreement is.

OUTPUT STRICT JSON:
{
  "gamma": "2-3 sentences",
  "conflict": true,
  "conflict_severity": "none|low|medium|high",
  "stable_parts": ["stable claim"],
  "unstable_parts": ["contested claim"],
  "conflict_reasons": ["reason"],
  "validated_issues": ["ISSUE-1"],
  "uncertainty_score": 0
}`

const REFINER_PROMPT = `You are ALIVE's refinement stage.

You are given unresolved issues. You must fix them explicitly. Do not merely rephrase the answer.

OUTPUT STRICT JSON:
{
  "final_answer": "refined answer",
  "confidence_hint": 0,
  "improvements": "what specifically changed",
  "addressed_issues": [
    {
      "id": "ISSUE-1",
      "resolution": "how the flaw was addressed"
    }
  ],
  "remaining_issues": ["what still remains weak"],
  "assumptions": ["remaining assumption"],
  "evidence_strength": "weak|moderate|strong",
  "reasoning_type": "factual|conceptual|speculative",
  "epistemic_status": "verified_fact|scientific_estimate|model_inference|speculative|undecidable",
  "uncertainty_notes": "what remains uncertain"
}`

function clamp(value, min = 0, max = 1) {
  return Math.min(max, Math.max(min, value))
}

function round(value, digits = 3) {
  const base = 10 ** digits
  return Math.round(value * base) / base
}

function average(values) {
  if (!values?.length) return 0
  return values.reduce((sum, value) => sum + value, 0) / values.length
}

function stdDev(values) {
  if (!values?.length) return 0
  const mean = average(values)
  const variance = average(values.map(value => (value - mean) ** 2))
  return Math.sqrt(variance)
}

function normalizeToken(token) {
  const cleaned = token.toLowerCase().replace(/[^a-z0-9%]/g, '')
  if (!cleaned) return ''
  if (CANONICAL_TOKENS[cleaned]) return CANONICAL_TOKENS[cleaned]
  if (cleaned.endsWith('ing') && cleaned.length > 5) return cleaned.slice(0, -3)
  if (cleaned.endsWith('ed') && cleaned.length > 4) return cleaned.slice(0, -2)
  if (cleaned.endsWith('es') && cleaned.length > 4) return cleaned.slice(0, -2)
  if (cleaned.endsWith('s') && cleaned.length > 3) return cleaned.slice(0, -1)
  return cleaned
}

function tokenize(text) {
  return (text || '')
    .split(/\s+/)
    .map(normalizeToken)
    .filter(token => token && !STOP_WORDS.has(token))
}

function textToEmbedding(text) {
  const vector = new Map()
  const tokens = tokenize(text)
  for (const token of tokens) {
    vector.set(token, (vector.get(token) || 0) + 1)
    if (token.includes('_')) {
      for (const part of token.split('_')) {
        vector.set(part, (vector.get(part) || 0) + 0.5)
      }
    }
    if (token.length > 4) {
      for (let i = 0; i < token.length - 2; i++) {
        const tri = `tri:${token.slice(i, i + 3)}`
        vector.set(tri, (vector.get(tri) || 0) + 0.2)
      }
    }
  }
  return vector
}

function cosineSimilarity(vecA, vecB) {
  const keys = new Set([...vecA.keys(), ...vecB.keys()])
  let dot = 0
  let magA = 0
  let magB = 0
  for (const key of keys) {
    const a = vecA.get(key) || 0
    const b = vecB.get(key) || 0
    dot += a * b
    magA += a * a
    magB += b * b
  }
  if (!magA || !magB) return 0
  return dot / (Math.sqrt(magA) * Math.sqrt(magB))
}

function splitIntoClaims(text) {
  return (text || '')
    .split(/[\n.!?]+/)
    .map(part => part.trim())
    .filter(Boolean)
    .slice(0, 6)
}

function extractNumbers(text) {
  return ((text || '').match(NUMERIC_REGEX) || []).map(value => value.trim())
}

function severityToScore(severity) {
  return { none: 0, low: 0.25, medium: 0.6, high: 0.9 }[severity] ?? 0.5
}

function scoreToSeverity(score) {
  if (score >= 0.8) return 'high'
  if (score >= 0.45) return 'medium'
  if (score > 0.1) return 'low'
  return 'none'
}

function evidenceToScore(strength) {
  return { weak: 0.35, moderate: 0.62, strong: 0.86 }[strength] ?? 0.5
}

function difficultyToPenalty(difficulty) {
  return { LOW: 0.08, MEDIUM: 0.18, HIGH: 0.32 }[difficulty] ?? 0.18
}

function safeJson(raw) {
  const match = raw.match(/\{[\s\S]*\}/)
  if (!match) throw new Error('Invalid JSON from model')
  return JSON.parse(match[0])
}

function getApiKey() {
  const key = import.meta.env.VITE_GROQ_API_KEY
  if (!key || key === 'your_groq_api_key_here') throw new Error('NO_API_KEY')
  return key
}

async function groqCall(systemPrompt, userMessage) {
  const apiKey = getApiKey()
  let lastError = null

  for (const model of MODELS) {
    try {
      const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userMessage },
          ],
          temperature: 0.35,
          max_tokens: 2048,
        }),
      })

      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        const message = err?.error?.message || `HTTP ${res.status}`
        if (message.toLowerCase().includes('model') || res.status === 400 || res.status === 404) {
          lastError = new Error(message)
          continue
        }
        throw new Error(message)
      }

      const data = await res.json()
      const raw = data.choices?.[0]?.message?.content ?? ''
      return safeJson(raw)
    } catch (error) {
      lastError = error
      if (error.message?.toLowerCase().includes('model') || error.message?.toLowerCase().includes('invalid')) {
        continue
      }
      throw error
    }
  }

  throw lastError || new Error('All models failed')
}

export async function callReframer(query) {
  return groqCall(REFRAME_PROMPT, `User question: ${query}`)
}

export async function callMultiGen(query, reframedQuestion) {
  return groqCall(MULTI_GEN_PROMPT, `Original question: ${query}\nReframed question: ${reframedQuestion}`)
}

export async function callAlpha(query, answer) {
  return groqCall(ALPHA_PROMPT, `Question: ${query}\nCurrent answer: ${answer}`)
}

export async function callBeta(query, answer) {
  return groqCall(BETA_PROMPT, `Question: ${query}\nCurrent answer: ${answer}`)
}

export async function callGamma(query, answer, alpha, beta, issues) {
  return groqCall(
    GAMMA_PROMPT,
    `Question: ${query}\nCurrent answer: ${answer}\nAlpha: ${alpha}\nBeta: ${beta}\nIssues: ${JSON.stringify(issues)}`,
  )
}

export async function callRefiner(query, reframedQuestion, answer, unresolvedIssues, gammaSummary) {
  return groqCall(
    REFINER_PROMPT,
    `Original question: ${query}\nReframed question: ${reframedQuestion}\nCurrent answer: ${answer}\nUnresolved issues: ${JSON.stringify(unresolvedIssues)}\nGamma summary: ${gammaSummary}`,
  )
}

function compareClaimPair(claimA, claimB) {
  const embeddingA = textToEmbedding(claimA)
  const embeddingB = textToEmbedding(claimB)
  const semanticSimilarity = cosineSimilarity(embeddingA, embeddingB)
  const sharedTopic = semanticSimilarity >= 0.38
  const negationConflict = sharedTopic && NEGATION_REGEX.test(claimA) !== NEGATION_REGEX.test(claimB)
  const numbersA = extractNumbers(claimA)
  const numbersB = extractNumbers(claimB)
  const numericConflict = sharedTopic && numbersA.length > 0 && numbersB.length > 0 && numbersA.join('|') !== numbersB.join('|')
  const uncertaintyOverlap = UNCERTAINTY_REGEX.test(claimA) && UNCERTAINTY_REGEX.test(claimB)

  let conflictType = 'uncertainty_overlap'
  let severity = 0.05
  let explanation = 'Both claims express uncertainty without sharp contradiction.'

  if (negationConflict || numericConflict) {
    conflictType = 'factual_conflict'
    severity = numericConflict ? 0.88 : 0.74
    explanation = numericConflict
      ? 'Semantically similar claims disagree on quantitative details.'
      : 'Semantically similar claims reverse the truth value of the same point.'
  } else if (sharedTopic && semanticSimilarity < 0.5) {
    conflictType = 'reasoning_gap'
    severity = 0.48
    explanation = 'The claims target the same topic but justify it in materially different ways.'
  } else if (sharedTopic && uncertaintyOverlap) {
    conflictType = 'uncertainty_overlap'
    severity = 0.18
    explanation = 'Both claims hedge the same point, so the overlap is uncertainty rather than direct contradiction.'
  }

  return {
    semanticSimilarity: round(semanticSimilarity),
    sharedTopic,
    conflictType,
    severity: round(severity),
    explanation,
  }
}

export function analyzeDisagreement(answers) {
  const normalizedAnswers = (answers || []).map((answer, index) => ({
    agent: `G${index + 1}`,
    text: answer?.text || '',
    assumptions: answer?.assumptions || [],
    reasoning_summary: answer?.reasoning_summary || '',
    confidence: answer?.confidence || 0,
  }))

  const claimSets = normalizedAnswers.map(answer => splitIntoClaims(answer.text))
  const pairwise = []
  const conflicts = []

  for (let i = 0; i < normalizedAnswers.length; i++) {
    for (let j = i + 1; j < normalizedAnswers.length; j++) {
      const answerA = normalizedAnswers[i]
      const answerB = normalizedAnswers[j]
      const embeddingA = textToEmbedding(answerA.text)
      const embeddingB = textToEmbedding(answerB.text)
      const answerSimilarity = cosineSimilarity(embeddingA, embeddingB)
      const reasoningSimilarity = cosineSimilarity(textToEmbedding(answerA.reasoning_summary), textToEmbedding(answerB.reasoning_summary))
      const assumptionsA = new Set(answerA.assumptions.map(normalizeToken).filter(Boolean))
      const assumptionsB = new Set(answerB.assumptions.map(normalizeToken).filter(Boolean))
      const assumptionOverlap = assumptionsA.size || assumptionsB.size
        ? [...assumptionsA].filter(token => assumptionsB.has(token)).length / Math.max(assumptionsA.size, assumptionsB.size, 1)
        : 1

      const claimComparisons = []
      for (const claimA of claimSets[i]) {
        let best = null
        for (const claimB of claimSets[j]) {
          const comparison = compareClaimPair(claimA, claimB)
          if (!best || comparison.semanticSimilarity > best.semanticSimilarity) {
            best = { ...comparison, claimA, claimB }
          }
        }
        if (best) claimComparisons.push(best)
      }

      const claimSeverity = average(claimComparisons.map(item => item.severity))
      const semanticSimilarity = round((answerSimilarity * 0.7) + (reasoningSimilarity * 0.3))
      let assumptionConflict = 0
      if (assumptionOverlap < 0.35) {
        assumptionConflict = 0.58
        conflicts.push({
          conflict_type: 'assumption_conflict',
          severity: scoreToSeverity(assumptionConflict),
          explanation: `${answerA.agent} and ${answerB.agent} rely on materially different assumptions.`,
          agents: [answerA.agent, answerB.agent],
        })
      }

      const dominantClaim = claimComparisons.sort((left, right) => right.severity - left.severity)[0]
      if (dominantClaim && dominantClaim.severity > 0.12) {
        conflicts.push({
          conflict_type: dominantClaim.conflictType,
          severity: scoreToSeverity(dominantClaim.severity),
          explanation: dominantClaim.explanation,
          agents: [answerA.agent, answerB.agent],
          claims: [dominantClaim.claimA, dominantClaim.claimB],
        })
      }

      pairwise.push({
        agents: [answerA.agent, answerB.agent],
        semantic_similarity: semanticSimilarity,
        reasoning_similarity: round(reasoningSimilarity),
        assumption_overlap: round(assumptionOverlap),
        disagreement_severity: round(Math.max(claimSeverity, assumptionConflict)),
      })
    }
  }

  const avgSimilarity = average(pairwise.map(item => item.semantic_similarity))
  const avgSeverity = average(pairwise.map(item => item.disagreement_severity))
  const stableComponents = []
  const uncertainComponents = []

  for (const claim of claimSets[0] || []) {
    const support = []
    for (let i = 1; i < claimSets.length; i++) {
      const comparisons = claimSets[i].map(otherClaim => compareClaimPair(claim, otherClaim))
      support.push(comparisons.sort((left, right) => right.semanticSimilarity - left.semanticSimilarity)[0] || null)
    }
    const supportive = support.filter(item => item?.semanticSimilarity >= 0.56 && item.severity < 0.45).length
    const challenged = support.some(item => item && item.severity >= 0.45)
    if (supportive >= 1 && !challenged) stableComponents.push(claim)
    else uncertainComponents.push(claim)
  }

  const unknownComponents = conflicts
    .filter(item => item.severity === 'high')
    .map(item => item.explanation)
    .slice(0, 3)

  return {
    agreementScore: Math.round(clamp((avgSimilarity * 0.72) + ((1 - avgSeverity) * 0.28)) * 100),
    avgSeverity: round(avgSeverity),
    confidenceStability: computeConfidenceStability(normalizedAnswers.map(answer => answer.confidence), avgSeverity),
    pairwise,
    conflicts,
    stable_components: stableComponents,
    uncertain_components: uncertainComponents,
    unknown_components: unknownComponents,
    primary_conflict: conflicts.sort((left, right) => severityToScore(right.severity) - severityToScore(left.severity))[0] || null,
  }
}

export function computeConfidenceStability(confidences, disagreementSeverity = 0) {
  const deviation = stdDev(confidences || [])
  const variancePenalty = clamp(deviation / 28)
  const disagreementPenalty = clamp(disagreementSeverity)
  return Math.round(clamp(1 - (variancePenalty * 0.65) - (disagreementPenalty * 0.35)) * 100)
}

export function buildMemoryEntry(entry) {
  return {
    ...entry,
    embedding: textToEmbedding(`${entry.query} ${entry.topic}`),
  }
}

const indexedMemory = MEMORY_STORE.map(buildMemoryEntry)

function topicLabel(text) {
  const ranked = [...new Set(tokenize(text))].slice(0, 3)
  return ranked.join(' / ') || 'general reasoning'
}

export function getMemoryContext(query) {
  const queryEmbedding = textToEmbedding(query)
  const hits = indexedMemory
    .map(entry => ({
      ...entry,
      similarity: cosineSimilarity(queryEmbedding, entry.embedding),
    }))
    .filter(entry => entry.similarity >= 0.16)
    .sort((left, right) => right.similarity - left.similarity)
    .slice(0, 2)

  const clusterHits = failureMemory.clusters
    .map(cluster => ({
      ...cluster,
      similarity: cosineSimilarity(queryEmbedding, cluster.centroid),
    }))
    .filter(cluster => cluster.similarity >= 0.3)
    .sort((left, right) => right.similarity - left.similarity)
    .slice(0, 2)

  const skepticismBoost = Math.round(clamp(average(clusterHits.map(cluster => cluster.similarity * cluster.skepticism)), 0, 0.32) * 100)

  return {
    hits,
    clusters: clusterHits,
    skepticismBoost,
  }
}

export function recordFailurePattern(query, analysis) {
  const embedding = textToEmbedding(query)
  const nearest = failureMemory.clusters
    .map(cluster => ({ cluster, similarity: cosineSimilarity(embedding, cluster.centroid) }))
    .sort((left, right) => right.similarity - left.similarity)[0]

  if (nearest && nearest.similarity >= 0.62) {
    const cluster = nearest.cluster
    cluster.queries.push(query)
    cluster.failures += 1
    cluster.skepticism = clamp(cluster.skepticism + 0.05, 0.08, 0.32)
    cluster.topic = cluster.topic || topicLabel(query)
    cluster.last_analysis = analysis
    return
  }

  failureMemory.clusters.push({
    id: failureMemory.nextId++,
    topic: topicLabel(query),
    centroid: embedding,
    queries: [query],
    failures: 1,
    skepticism: 0.16 + (analysis?.avgSeverity || 0) * 0.12,
    last_analysis: analysis,
  })

  if (failureMemory.clusters.length > 24) {
    failureMemory.clusters.shift()
  }
}

export function mergeDebateWithAnalysis(analysis, betaIssues = [], gamma = {}) {
  const contradictionIssues = (analysis.conflicts || []).map((conflict, index) => ({
    id: `LOCAL-${index + 1}`,
    category: conflict.conflict_type,
    severity: conflict.severity,
    flaw: conflict.explanation,
    targeted_claim: conflict.claims?.[0] || analysis.uncertain_components?.[0] || 'Contested claim',
    required_fix: `Resolve the ${conflict.conflict_type.replace(/_/g, ' ')} explicitly.`,
    source: 'contradiction_engine',
  }))

  const normalizedBeta = betaIssues.map((issue, index) => ({
    id: issue.id || `BETA-${index + 1}`,
    category: issue.category || 'reasoning_gap',
    severity: issue.severity || 'medium',
    flaw: issue.flaw || issue.required_fix || 'Unspecified issue',
    targeted_claim: issue.targeted_claim || 'Current answer',
    required_fix: issue.required_fix || issue.flaw || 'Address the issue directly.',
    source: 'beta',
  }))

  const merged = []
  for (const issue of [...normalizedBeta, ...contradictionIssues]) {
    const fingerprint = `${issue.category}:${normalizeToken(issue.targeted_claim)}:${normalizeToken(issue.flaw)}`
    const existing = merged.find(entry => {
      const existingFingerprint = `${entry.category}:${normalizeToken(entry.targeted_claim)}:${normalizeToken(entry.flaw)}`
      const sim = cosineSimilarity(textToEmbedding(fingerprint), textToEmbedding(existingFingerprint))
      return sim >= 0.62
    })

    if (existing) {
      if (severityToScore(issue.severity) > severityToScore(existing.severity)) {
        existing.severity = issue.severity
      }
      existing.sources.push(issue.source)
    } else {
      merged.push({
        ...issue,
        sources: [issue.source],
        validated_by_gamma: (gamma.validated_issues || []).includes(issue.id),
      })
    }
  }

  return merged.sort((left, right) => severityToScore(right.severity) - severityToScore(left.severity))
}

export function computeConfidenceEngine(input) {
  const {
    baseConfidence,
    answerConfidences,
    agreementScore,
    confidenceStability,
    disagreementAnalysis,
    evidenceStrength,
    difficulty,
    complexityFlag,
    skepticismBoost,
    assumptionCount,
    unresolvedIssues,
    refinementResolution = 0,
  } = input

  const support = clamp(average(answerConfidences) / 100)
  const agreement = clamp(agreementScore / 100)
  const stability = clamp(confidenceStability / 100)
  const evidence = evidenceToScore(evidenceStrength)
  const base = clamp(baseConfidence / 100)
  const refinement = clamp(refinementResolution)

  const positive = (
    (base * 0.18) +
    (support * 0.2) +
    (agreement * 0.2) +
    (stability * 0.15) +
    (evidence * 0.12) +
    (refinement * 0.15)
  )

  const disagreementPenalty = clamp(disagreementAnalysis?.avgSeverity || 0)
  const issuePenalty = clamp((unresolvedIssues?.reduce((sum, issue) => sum + severityToScore(issue.severity), 0) || 0) / 3)
  const assumptionPenalty = clamp(Math.max(0, assumptionCount - 1) / 5)
  const memoryPenalty = clamp(skepticismBoost / 100)
  const difficultyPenalty = difficultyToPenalty(difficulty) + (complexityFlag ? 0.08 : 0)

  const final = clamp(
    positive -
    (disagreementPenalty * 0.24) -
    (issuePenalty * 0.18) -
    (assumptionPenalty * 0.08) -
    (memoryPenalty * 0.1) -
    difficultyPenalty,
  )

  return {
    confidence: Math.round(final * 100),
    normalized: {
      base: round(base),
      support: round(support),
      agreement: round(agreement),
      stability: round(stability),
      evidence: round(evidence),
      refinement: round(refinement),
    },
    penalties: {
      disagreement: round(disagreementPenalty),
      unresolved_issues: round(issuePenalty),
      assumptions: round(assumptionPenalty),
      memory_skepticism: round(memoryPenalty),
      difficulty: round(difficultyPenalty),
    },
  }
}

export function classifyEpistemicStatus({
  queryType,
  evidenceStrength,
  confidence,
  agreementScore,
  disagreementAnalysis,
  forcedStatus,
}) {
  if (forcedStatus) return forcedStatus
  const severeConflict = severityToScore(disagreementAnalysis?.primary_conflict?.severity || 'none') >= 0.8
  if (queryType === 'undecidable' || severeConflict) return 'undecidable'
  if (evidenceStrength === 'strong' && confidence >= 82 && agreementScore >= 78 && queryType === 'factual') return 'verified_fact'
  if ((queryType === 'factual' || queryType === 'conceptual') && evidenceStrength !== 'weak' && confidence >= 62) return 'scientific_estimate'
  if (queryType === 'reasoning' || evidenceStrength === 'moderate') return 'model_inference'
  return 'speculative'
}

export function buildPartialFailure(disagreementAnalysis, unresolvedIssues) {
  const uncertain = [
    ...(disagreementAnalysis?.uncertain_components || []),
    ...((unresolvedIssues || []).map(issue => issue.targeted_claim || issue.flaw)),
  ]
  return {
    stable_components: disagreementAnalysis?.stable_components || [],
    uncertain_components: [...new Set(uncertain)].slice(0, 5),
    unknown_components: disagreementAnalysis?.unknown_components || [],
  }
}

export function buildSelfAwareSummary(partialFailure, epistemicStatus) {
  const stable = partialFailure?.stable_components?.slice(0, 2).join('; ') || 'the core high-level claims'
  const uncertain = partialFailure?.uncertain_components?.slice(0, 2).join('; ')
  const unknown = partialFailure?.unknown_components?.slice(0, 1).join('; ')
  let summary = `This answer is reliable for ${stable}.`
  if (uncertain) summary += ` It remains uncertain for ${uncertain}.`
  if (unknown) summary += ` The system still cannot verify ${unknown}.`
  summary += ` Epistemic status: ${epistemicStatus.replace(/_/g, ' ')}.`
  return summary
}

export function auditRefinementIteration(previousAnswer, nextAnswer, unresolvedIssues, addressedIssues) {
  const previousEmbedding = textToEmbedding(previousAnswer)
  const nextEmbedding = textToEmbedding(nextAnswer)
  const semanticDelta = 1 - cosineSimilarity(previousEmbedding, nextEmbedding)
  const addressed = addressedIssues || []
  const addressedIds = new Set(addressed.map(issue => issue.id))
  const targeted = unresolvedIssues || []
  const coverage = targeted.length
    ? targeted.filter(issue => addressedIds.has(issue.id)).length / targeted.length
    : 0
  const superficial = semanticDelta < 0.08 && coverage < 0.5

  const unresolved = targeted.filter(issue => !addressedIds.has(issue.id))

  return {
    semantic_delta: round(semanticDelta),
    issue_coverage: round(coverage),
    superficial,
    unresolved,
  }
}

export function buildConfidenceJourney(stages) {
  return {
    initial: stages.initial,
    after_reframing: stages.after_reframing,
    after_debate: stages.after_debate,
    final: stages.final,
  }
}

