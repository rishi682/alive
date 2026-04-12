import { useState, useCallback, useEffect } from 'react'
import {
  callAlpha,
  callBeta,
  callGamma,
  callMultiGen,
  callRefiner,
  callReframer,
  analyzeDisagreement,
  auditRefinementIteration,
  buildConfidenceJourney,
  buildPartialFailure,
  buildSelfAwareSummary,
  classifyEpistemicStatus,
  computeConfidenceEngine,
  getMemoryContext,
  mergeDebateWithAnalysis,
  recordFailurePattern,
} from '../lib/aliveEngine'

const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms))

export function useALIVE() {
  const [stage, setStage] = useState('idle')
  const [query, setQuery] = useState('')
  const [result, setResult] = useState(null)
  const [isProcessing, setIsProcessing] = useState(false)
  const [stageLog, setStageLog] = useState([])
  const [debateMessages, setDebateMessages] = useState([])
  const [currentIteration, setCurrentIteration] = useState(0)
  const [confidenceHistory, setConfidenceHistory] = useState([])
  const [memoryHits, setMemoryHits] = useState([])
  const [conflictDetected, setConflictDetected] = useState(false)
  const [consensusReached, setConsensusReached] = useState(false)
  const [failureMode, setFailureMode] = useState(false)
  const [initialAnswer, setInitialAnswer] = useState('')
  const [memoryInfluenced, setMemoryInfluenced] = useState(false)
  const [prevScore, setPrevScore] = useState(null)
  const [apiError, setApiError] = useState(null)
  const [agreementScore, setAgreementScore] = useState(null)
  const [confidenceJourney, setConfidenceJourney] = useState({})
  const [complexityFlag, setComplexityFlag] = useState(false)
  const [disagreementHeatmap, setDisagreementHeatmap] = useState(null)
  const [evidenceLayer, setEvidenceLayer] = useState(null)
  const [difficultyInfo, setDifficultyInfo] = useState(null)
  const [confidenceExplainer, setConfidenceExplainer] = useState(null)

  const latestConf = confidenceHistory[confidenceHistory.length - 1]
  const isLowConf = latestConf !== undefined && latestConf < 75

  useEffect(() => {
    if (isLowConf && isProcessing) document.body.classList.add('low-conf-mode')
    else document.body.classList.remove('low-conf-mode')
    return () => document.body.classList.remove('low-conf-mode')
  }, [isLowConf, isProcessing])

  const log = useCallback((stageName, message) => {
    setStageLog(prev => [...prev, { stage: stageName, message, time: new Date().toLocaleTimeString() }])
  }, [])

  const reset = useCallback(() => {
    setStage('idle')
    setQuery('')
    setResult(null)
    setIsProcessing(false)
    setStageLog([])
    setDebateMessages([])
    setCurrentIteration(0)
    setConfidenceHistory([])
    setMemoryHits([])
    setConflictDetected(false)
    setConsensusReached(false)
    setFailureMode(false)
    setInitialAnswer('')
    setMemoryInfluenced(false)
    setPrevScore(null)
    setApiError(null)
    setAgreementScore(null)
    setConfidenceJourney({})
    setComplexityFlag(false)
    setDisagreementHeatmap(null)
    setEvidenceLayer(null)
    setDifficultyInfo(null)
    setConfidenceExplainer(null)
  }, [])

  const runPipeline = useCallback(async (userQuery) => {
    setIsProcessing(true)
    setStageLog([])
    setDebateMessages([])
    setCurrentIteration(0)
    setConfidenceHistory([])
    setMemoryHits([])
    setResult(null)
    setConflictDetected(false)
    setConsensusReached(false)
    setFailureMode(false)
    setInitialAnswer('')
    setMemoryInfluenced(false)
    setPrevScore(null)
    setApiError(null)
    setAgreementScore(null)
    setConfidenceJourney({})
    setComplexityFlag(false)
    setDisagreementHeatmap(null)
    setEvidenceLayer(null)
    setDifficultyInfo(null)
    setConfidenceExplainer(null)

    setStage('query')
    log('query', `Received: "${userQuery.slice(0, 80)}"`)

    const memoryContext = getMemoryContext(userQuery)
    setMemoryHits(memoryContext.hits)
    setMemoryInfluenced(memoryContext.hits.length > 0 || memoryContext.clusters.length > 0)
    if (memoryContext.skepticismBoost > 0) {
      log('query', `Adaptive skepticism: +${memoryContext.skepticismBoost} from similar failure clusters`)
    }
    await sleep(200)

    let reframedQuestion = userQuery
    let queryType = 'factual'
    let difficulty = 'MEDIUM'
    let baseConfidenceRaw = 50
    let bestAnswer = ''
    let generatedAnswers = []
    let disagreementAnalysis = null
    let confidenceStability = 0
    let assumptions = []
    let evidenceStrength = 'moderate'
    let reasoningType = 'factual'
    let isComplex = false
    let latestConfidenceExplainer = null

    try {
      const reframed = await callReframer(userQuery)
      reframedQuestion = reframed?.reframed_question || userQuery
      log('query', `Reframed: ${reframedQuestion}`)
      await sleep(160)

      setStage('generate')
      log('generate', 'Running multi-generation with semantic disagreement analysis...')

      const multiGen = await callMultiGen(userQuery, reframedQuestion)
      generatedAnswers = multiGen?.answers || []
      queryType = multiGen?.type || 'factual'
      difficulty = multiGen?.difficulty || 'MEDIUM'
      const complex = multiGen?.complexity_flag ?? false
      isComplex = complex
      setComplexityFlag(complex)
      setDifficultyInfo({ difficulty, reason: multiGen?.difficulty_reason || '' })

      const sorted = [...generatedAnswers].sort((left, right) => (right.confidence || 0) - (left.confidence || 0))
      bestAnswer = sorted[0]?.text || ''
      baseConfidenceRaw = Math.round(generatedAnswers.reduce((sum, answer) => sum + (answer.confidence || 0), 0) / Math.max(generatedAnswers.length, 1))
      assumptions = [...new Set(generatedAnswers.flatMap(answer => answer.assumptions || []))]
      evidenceStrength = sorted[0]?.evidence_strength || 'moderate'
      reasoningType = sorted[0]?.reasoning_type || 'factual'
      disagreementAnalysis = analyzeDisagreement(generatedAnswers)
      confidenceStability = disagreementAnalysis.confidenceStability

      setAgreementScore(disagreementAnalysis.agreementScore)
      setInitialAnswer(bestAnswer)
      setDisagreementHeatmap({
        ...disagreementAnalysis,
        conflict_severity: disagreementAnalysis.primary_conflict?.severity || 'none',
      })
      setEvidenceLayer({
        assumptions,
        evidence_strength: evidenceStrength,
        reasoning_type: reasoningType,
        memory_topics: memoryContext.clusters.map(cluster => cluster.topic),
      })
      log(
        'generate',
        `[${difficulty}] ${queryType.toUpperCase()} | Agreement ${disagreementAnalysis.agreementScore}% | Stability ${confidenceStability}%`,
      )
      log('generate', `Top contradictions: ${(disagreementAnalysis.conflicts || []).slice(0, 2).map(item => item.conflict_type).join(', ') || 'none'}`)
      await sleep(220)
    } catch (error) {
      if (error.message === 'NO_API_KEY') {
        setApiError('demo')
        log('generate', 'No API key')
      } else {
        setApiError(error.message)
        log('generate', `API error: ${error.message}`)
      }

      const setupMessage = `ALIVE needs a Groq API key.\n\n1. Go to https://console.groq.com\n2. Create a free API key\n3. Add it to alive-ui/.env as VITE_GROQ_API_KEY=gsk_...\n4. Restart the server`
      setStage('answer')
      setResult({
        status: 'FAILURE',
        reframed_question: userQuery,
        final_answer: setupMessage,
        answer: setupMessage,
        confidence: 0,
        confidence_stability: 0,
        agreement_score: 0,
        difficulty: 'UNKNOWN',
        epistemic_status: 'undecidable',
        confidence_journey: {},
        disagreement_analysis: {},
        evidence_layer: {},
        iterations: [],
        self_reflection: 'The system could not run because the model backend is unavailable.',
        path: 'direct',
        debateTranscript: [],
        failureMode: true,
        queryType: 'undecidable',
      })
      setIsProcessing(false)
      return
    }

    setStage('estimate')
    const preDebateConfidence = computeConfidenceEngine({
      baseConfidence: baseConfidenceRaw,
      answerConfidences: generatedAnswers.map(answer => answer.confidence || 0),
      agreementScore: disagreementAnalysis.agreementScore,
      confidenceStability,
      disagreementAnalysis,
      evidenceStrength,
      difficulty,
      complexityFlag: isComplex,
      skepticismBoost: memoryContext.skepticismBoost,
      assumptionCount: assumptions.length,
      unresolvedIssues: disagreementAnalysis.conflicts || [],
      refinementResolution: 0.25,
    })

    setConfidenceHistory([preDebateConfidence.confidence])
    setConfidenceJourney({
      initial: baseConfidenceRaw,
      after_reframing: preDebateConfidence.confidence,
    })
    latestConfidenceExplainer = {
      normalized: preDebateConfidence.normalized,
      penalties: preDebateConfidence.penalties,
      confidence_stability: confidenceStability,
      agreement_score: disagreementAnalysis.agreementScore,
      note: 'Confidence is normalized from support, stability, evidence, and disagreement severity.',
    }
    setConfidenceExplainer(latestConfidenceExplainer)
    log('estimate', `Normalized confidence: ${baseConfidenceRaw}% -> ${preDebateConfidence.confidence}%`)
    await sleep(220)

    const canDirectAnswer = (
      disagreementAnalysis.agreementScore >= 84 &&
      confidenceStability >= 82 &&
      difficulty === 'LOW' &&
      queryType === 'factual' &&
      (disagreementAnalysis.conflicts || []).filter(conflict => conflict.severity === 'high').length === 0
    )

    if (canDirectAnswer) {
      const epistemicStatus = classifyEpistemicStatus({
        queryType,
        evidenceStrength,
        confidence: preDebateConfidence.confidence,
        agreementScore: disagreementAnalysis.agreementScore,
        disagreementAnalysis,
      })
      const partialFailure = buildPartialFailure(disagreementAnalysis, [])
      const selfAwareSummary = buildSelfAwareSummary(partialFailure, epistemicStatus)
      const finalJourney = buildConfidenceJourney({
        initial: baseConfidenceRaw,
        after_reframing: preDebateConfidence.confidence,
        after_debate: preDebateConfidence.confidence,
        final: preDebateConfidence.confidence,
      })

      setStage('answer')
      setResult({
        status: 'SUCCESS',
        reframed_question: reframedQuestion,
        final_answer: bestAnswer,
        answer: bestAnswer,
        confidence: preDebateConfidence.confidence,
        confidence_stability: confidenceStability,
        agreement_score: disagreementAnalysis.agreementScore,
        difficulty,
        epistemic_status: epistemicStatus,
        confidence_journey: finalJourney,
        disagreement_analysis: disagreementAnalysis,
        evidence_layer: {
          assumptions,
          evidence_strength: evidenceStrength,
          reasoning_type: reasoningType,
          epistemic_status: epistemicStatus,
        },
        iterations: [],
        self_reflection: selfAwareSummary,
        path: 'direct',
        debateTranscript: [],
        stoppingReason: 'Direct path: semantically aligned, stable, low-difficulty answer.',
        memoryInfluenced: memoryContext.hits.length > 0,
        failureMode: false,
        queryType,
        complexityFlag: isComplex,
        agreementScore: disagreementAnalysis.agreementScore,
        confidenceJourney: finalJourney,
        disagreementHeatmap: disagreementAnalysis,
        evidenceLayer: {
          assumptions,
          evidence_strength: evidenceStrength,
          reasoning_type: reasoningType,
          epistemic_status: epistemicStatus,
        },
        confidenceExplainer: {
          ...preDebateConfidence,
          confidence_stability: confidenceStability,
          agreement_score: disagreementAnalysis.agreementScore,
        },
      })
      setIsProcessing(false)
      return
    }

    setStage('debate')
    log('debate', 'Launching adversarial debate with contradiction-guided issue tracking...')
    await sleep(180)

    let transcript = []
    let alphaText = ''
    let betaText = ''
    let gammaText = ''
    let betaIssues = []
    let mergedIssues = []
    let gammaResult = {}

    try {
      const [alpha, beta] = await Promise.all([
        callAlpha(reframedQuestion, bestAnswer),
        callBeta(reframedQuestion, bestAnswer),
      ])

      alphaText = alpha?.alpha || 'The answer is coherent and internally consistent.'
      betaText = beta?.beta || 'The answer still contains unresolved reasoning flaws.'
      betaIssues = beta?.issues || []

      const alphaMessage = {
        agent: 'A',
        name: 'Agent Alpha',
        role: 'Defender',
        content: alphaText,
        isConflict: false,
        time: new Date().toLocaleTimeString(),
        score: `+${alpha?.score ?? 2}`,
      }
      const betaMessage = {
        agent: 'B',
        name: 'Agent Beta',
        role: 'Critic',
        content: betaText,
        isConflict: true,
        time: new Date().toLocaleTimeString(),
        score: `${beta?.score ?? -2}`,
      }

      transcript = [alphaMessage, betaMessage]
      setDebateMessages(transcript)
      setConflictDetected(true)
      log('debate', `Beta surfaced ${betaIssues.length || 0} explicit issues`)
      await sleep(180)

      mergedIssues = mergeDebateWithAnalysis(disagreementAnalysis, betaIssues)
      gammaResult = await callGamma(reframedQuestion, bestAnswer, alphaText, betaText, mergedIssues)
      gammaText = gammaResult?.gamma || 'The answer remains partially unstable and needs targeted fixes.'

      const gammaMessage = {
        agent: 'C',
        name: 'Agent Gamma',
        role: 'Judge',
        content: gammaText,
        isConflict: false,
        time: new Date().toLocaleTimeString(),
      }
      transcript = [...transcript, gammaMessage]
      setDebateMessages(transcript)
      setConsensusReached(true)

      const stableParts = [...new Set([...(gammaResult?.stable_parts || []), ...(disagreementAnalysis.stable_components || [])])]
      const unstableParts = [...new Set([...(gammaResult?.unstable_parts || []), ...(disagreementAnalysis.uncertain_components || [])])]

      const contradictionEngine = {
        ...disagreementAnalysis,
        stable_components: stableParts,
        uncertain_components: unstableParts,
        primary_conflict: disagreementAnalysis.primary_conflict,
        gamma_conflict: gammaResult?.conflict_severity || 'medium',
      }

      setDisagreementHeatmap({
        ...contradictionEngine,
        conflict_severity: contradictionEngine.primary_conflict?.severity || gammaResult?.conflict_severity || 'medium',
        conflict_reasons: [...new Set([...(gammaResult?.conflict_reasons || []), ...(mergedIssues.map(issue => issue.flaw))])],
      })
      disagreementAnalysis = contradictionEngine
      log('debate', `Gamma severity: ${gammaResult?.conflict_severity || 'medium'}`)
      await sleep(180)
    } catch (error) {
      log('debate', `Debate error: ${error.message}`)
      mergedIssues = mergeDebateWithAnalysis(disagreementAnalysis, [])
      setDisagreementHeatmap({
        ...disagreementAnalysis,
        conflict_severity: disagreementAnalysis.primary_conflict?.severity || 'medium',
        conflict_reasons: ['Debate failed, so the system fell back to internal contradiction analysis.'],
      })
    }

    const afterDebateConfidence = computeConfidenceEngine({
      baseConfidence: preDebateConfidence.confidence,
      answerConfidences: generatedAnswers.map(answer => answer.confidence || 0),
      agreementScore: disagreementAnalysis.agreementScore,
      confidenceStability,
      disagreementAnalysis,
      evidenceStrength,
      difficulty,
      complexityFlag: isComplex,
      skepticismBoost: memoryContext.skepticismBoost,
      assumptionCount: assumptions.length,
      unresolvedIssues: mergedIssues,
      refinementResolution: 0.2,
    })

    setConfidenceHistory([preDebateConfidence.confidence, afterDebateConfidence.confidence])
    setConfidenceJourney(prev => ({
      ...prev,
      after_debate: afterDebateConfidence.confidence,
    }))
    latestConfidenceExplainer = {
      ...afterDebateConfidence,
      confidence_stability: confidenceStability,
      agreement_score: disagreementAnalysis.agreementScore,
      issue_count: mergedIssues.length,
    }
    setConfidenceExplainer(latestConfidenceExplainer)

    const partialFailure = buildPartialFailure(disagreementAnalysis, mergedIssues)
    const severeIssueCount = mergedIssues.filter(issue => issue.severity === 'high').length
    const debateFailure = (
      disagreementAnalysis.agreementScore < 35 ||
      confidenceStability < 35 ||
      severeIssueCount >= 2 ||
      afterDebateConfidence.confidence < 28
    )

    if (debateFailure) {
      recordFailurePattern(reframedQuestion, disagreementAnalysis)
      const epistemicStatus = classifyEpistemicStatus({
        queryType,
        evidenceStrength,
        confidence: afterDebateConfidence.confidence,
        agreementScore: disagreementAnalysis.agreementScore,
        disagreementAnalysis,
      })
      const selfAwareSummary = buildSelfAwareSummary(partialFailure, epistemicStatus)
      const finalJourney = buildConfidenceJourney({
        initial: baseConfidenceRaw,
        after_reframing: preDebateConfidence.confidence,
        after_debate: afterDebateConfidence.confidence,
        final: afterDebateConfidence.confidence,
      })

      setFailureMode(true)
      setStage('answer')
      setResult({
        status: partialFailure.stable_components.length ? 'PARTIAL' : 'FAILURE',
        reframed_question: reframedQuestion,
        final_answer: partialFailure.stable_components.join('\n') || '',
        answer: partialFailure.stable_components.join('\n') || '',
        confidence: afterDebateConfidence.confidence,
        confidence_stability: confidenceStability,
        agreement_score: disagreementAnalysis.agreementScore,
        difficulty,
        epistemic_status: epistemicStatus,
        confidence_journey: finalJourney,
        disagreement_analysis: disagreementAnalysis,
        evidence_layer: {
          assumptions,
          evidence_strength: evidenceStrength,
          reasoning_type: reasoningType,
          epistemic_status: epistemicStatus,
        },
        iterations: [],
        self_reflection: selfAwareSummary,
        partial_failure: partialFailure,
        path: 'verified',
        debateTranscript: transcript,
        stoppingReason: 'Debate concluded that too much of the answer remains unstable to refine safely.',
        memoryInfluenced: memoryContext.hits.length > 0,
        failureMode: true,
        failureReason: 'The system found unresolved high-severity contradictions and refused to overstate certainty.',
        queryType,
        complexityFlag: isComplex,
        agreementScore: disagreementAnalysis.agreementScore,
        confidenceJourney: finalJourney,
        disagreementHeatmap: disagreementAnalysis,
        evidenceLayer: {
          assumptions,
          evidence_strength: evidenceStrength,
          reasoning_type: reasoningType,
          epistemic_status: epistemicStatus,
        },
        confidenceExplainer: {
          ...afterDebateConfidence,
          confidence_stability: confidenceStability,
          agreement_score: disagreementAnalysis.agreementScore,
        },
      })
      setIsProcessing(false)
      return
    }

    setStage('refine')
    log('refine', 'Starting issue-targeted refinement loop...')

    let currentAnswer = bestAnswer
    let currentConfidence = afterDebateConfidence.confidence
    let unresolvedIssues = [...mergedIssues]
    const iterationHistory = []
    const confidencePoints = [preDebateConfidence.confidence, afterDebateConfidence.confidence]
    let forcedEpistemicStatus = null
    let uncertaintyNotes = ''
    let stoppingReason = 'Max iterations reached'

    for (let iteration = 1; iteration <= 3; iteration++) {
      if (!unresolvedIssues.length) {
        stoppingReason = `Stopped after iteration ${iteration - 1}: no unresolved issues remained.`
        break
      }

      setCurrentIteration(iteration)
      log('refine', `Iteration ${iteration}: targeting ${unresolvedIssues.length} unresolved issue(s)`)

      try {
        const refined = await callRefiner(reframedQuestion, reframedQuestion, currentAnswer, unresolvedIssues, gammaText)
        const nextAnswer = refined?.final_answer || currentAnswer
        const audit = auditRefinementIteration(currentAnswer, nextAnswer, unresolvedIssues, refined?.addressed_issues || [])
        const materialFix = !audit.superficial && audit.issue_coverage > 0

        let nextConfidence = currentConfidence
        if (materialFix) {
          const postRefine = computeConfidenceEngine({
            baseConfidence: currentConfidence,
            answerConfidences: [...generatedAnswers.map(answer => answer.confidence || 0), refined?.confidence_hint || currentConfidence],
            agreementScore: disagreementAnalysis.agreementScore,
            confidenceStability,
            disagreementAnalysis,
            evidenceStrength: refined?.evidence_strength || evidenceStrength,
            difficulty,
            complexityFlag: isComplex,
            skepticismBoost: memoryContext.skepticismBoost,
            assumptionCount: (refined?.assumptions || assumptions).length,
            unresolvedIssues: audit.unresolved,
            refinementResolution: Math.max(audit.issue_coverage, 0.25),
          })
          nextConfidence = postRefine.confidence
          latestConfidenceExplainer = {
            ...postRefine,
            confidence_stability: confidenceStability,
            agreement_score: disagreementAnalysis.agreementScore,
            issue_count: audit.unresolved.length,
          }
          setConfidenceExplainer(latestConfidenceExplainer)
        } else {
          nextConfidence = Math.max(0, currentConfidence - 6)
        }

        forcedEpistemicStatus = refined?.epistemic_status || forcedEpistemicStatus
        uncertaintyNotes = refined?.uncertainty_notes || uncertaintyNotes
        unresolvedIssues = audit.unresolved
        evidenceStrength = refined?.evidence_strength || evidenceStrength
        reasoningType = refined?.reasoning_type || reasoningType
        assumptions = refined?.assumptions || assumptions

        setPrevScore(currentConfidence)
        currentAnswer = nextAnswer
        currentConfidence = nextConfidence
        confidencePoints.push(currentConfidence)
        setConfidenceHistory([...confidencePoints])

        iterationHistory.push({
          iteration,
          targeted_issues: unresolvedIssues.map(issue => issue.id),
          improvements: refined?.improvements || 'No explicit improvement summary returned.',
          issue_coverage: audit.issue_coverage,
          semantic_delta: audit.semantic_delta,
          superficial: audit.superficial,
          confidence: currentConfidence,
        })

        log(
          'refine',
          `Iteration ${iteration}: coverage ${Math.round(audit.issue_coverage * 100)}% | delta ${Math.round(audit.semantic_delta * 100)} | conf ${currentConfidence}%`,
        )

        if (audit.superficial) {
          stoppingReason = `Stopped at iteration ${iteration}: the refinement was mostly rephrasing, not issue resolution.`
          break
        }

        if (!unresolvedIssues.length) {
          stoppingReason = `Stopped at iteration ${iteration}: all tracked issues were addressed.`
          break
        }

        if (iteration === 3) {
          stoppingReason = 'Stopped after 3 iterations.'
        }
      } catch (error) {
        log('refine', `Refiner error: ${error.message}`)
        stoppingReason = `Stopped at iteration ${iteration}: refinement failed.`
        break
      }
    }

    const finalEpistemicStatus = classifyEpistemicStatus({
      queryType,
      evidenceStrength,
      confidence: currentConfidence,
      agreementScore: disagreementAnalysis.agreementScore,
      disagreementAnalysis,
      forcedStatus: forcedEpistemicStatus,
    })
    const finalPartialFailure = buildPartialFailure(disagreementAnalysis, unresolvedIssues)
    const selfAwareSummary = buildSelfAwareSummary(finalPartialFailure, finalEpistemicStatus)
    const finalJourney = buildConfidenceJourney({
      initial: baseConfidenceRaw,
      after_reframing: preDebateConfidence.confidence,
      after_debate: afterDebateConfidence.confidence,
      final: currentConfidence,
    })

    const finalStatus = unresolvedIssues.length > 0 && currentConfidence < 55
      ? (finalPartialFailure.stable_components.length ? 'PARTIAL' : 'FAILURE')
      : 'SUCCESS'

    if (finalStatus !== 'SUCCESS') {
      setFailureMode(true)
      recordFailurePattern(reframedQuestion, disagreementAnalysis)
    }

    const enrichedEvidenceLayer = {
      assumptions,
      evidence_strength: evidenceStrength,
      reasoning_type: reasoningType,
      epistemic_status: finalEpistemicStatus,
      uncertainty_notes: uncertaintyNotes,
      stable_components: finalPartialFailure.stable_components,
    }

    setEvidenceLayer(enrichedEvidenceLayer)
    setConfidenceJourney(finalJourney)
    setStage('answer')
    setResult({
      status: finalStatus,
      reframed_question: reframedQuestion,
      final_answer: currentAnswer,
      answer: currentAnswer,
      confidence: currentConfidence,
      confidence_stability: confidenceStability,
      agreement_score: disagreementAnalysis.agreementScore,
      difficulty,
      epistemic_status: finalEpistemicStatus,
      confidence_journey: finalJourney,
      disagreement_analysis: disagreementAnalysis,
      evidence_layer: enrichedEvidenceLayer,
      iterations: iterationHistory,
      self_reflection: selfAwareSummary,
      partial_failure: finalPartialFailure,
      path: 'verified',
      debateTranscript: transcript,
      stoppingReason,
      memoryInfluenced: memoryContext.hits.length > 0 || memoryContext.clusters.length > 0,
      memorySource: memoryContext.hits[0]?.query,
      failureMode: finalStatus !== 'SUCCESS',
      failureReason: finalStatus === 'SUCCESS' ? null : 'Residual disagreement remained after targeted refinement.',
      queryType,
      complexityFlag: isComplex,
      agreementScore: disagreementAnalysis.agreementScore,
      confidenceJourney: finalJourney,
      disagreementHeatmap: disagreementAnalysis,
      evidenceLayer: enrichedEvidenceLayer,
      confidenceExplainer: {
        confidence: currentConfidence,
        normalized: latestConfidenceExplainer?.normalized,
        penalties: latestConfidenceExplainer?.penalties,
        confidence_stability: confidenceStability,
        agreement_score: disagreementAnalysis.agreementScore,
      },
      initialAnswer: bestAnswer,
      refinementSteps: iterationHistory,
    })
    setIsProcessing(false)
  }, [log])

  return {
    stage,
    query,
    setQuery,
    result,
    isProcessing,
    stageLog,
    debateMessages,
    currentIteration,
    confidenceHistory,
    memoryHits,
    conflictDetected,
    consensusReached,
    failureMode,
    initialAnswer,
    memoryInfluenced,
    prevScore,
    apiError,
    agreementScore,
    confidenceJourney,
    complexityFlag,
    disagreementHeatmap,
    evidenceLayer,
    difficultyInfo,
    confidenceExplainer,
    runPipeline,
    reset,
    latestConf,
    isLowConf,
  }
}
