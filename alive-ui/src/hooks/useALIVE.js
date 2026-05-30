import { useState, useCallback, useEffect } from 'react'
import { runALIVEQuery, MEMORY_STORE } from '../lib/aliveEngine'

export function useALIVE() {
  const [stage, setStage]                       = useState('idle')
  const [query, setQuery]                       = useState('')
  const [result, setResult]                     = useState(null)
  const [isProcessing, setIsProcessing]         = useState(false)
  const [stageLog, setStageLog]                 = useState([])
  const [debateMessages, setDebateMessages]     = useState([])
  const [currentIteration, setCurrentIteration] = useState(0)
  const [confidenceHistory, setConfidenceHistory] = useState([])
  const [memoryHits, setMemoryHits]             = useState([])
  const [conflictDetected, setConflictDetected] = useState(false)
  const [consensusReached, setConsensusReached] = useState(false)
  const [failureMode, setFailureMode]           = useState(false)
  const [prevScore, setPrevScore]               = useState(null)
  const [apiError, setApiError]                 = useState(null)
  const [agreementScore, setAgreementScore]     = useState(null)
  const [confidenceJourney, setConfidenceJourney] = useState({})
  const [complexityFlag, setComplexityFlag]     = useState(false)
  const [disagreementHeatmap, setDisagreementHeatmap] = useState(null)
  const [evidenceLayer, setEvidenceLayer]       = useState(null)
  const [difficultyInfo, setDifficultyInfo]     = useState(null)
  const [confidenceExplainer, setConfidenceExplainer] = useState(null)
  // Upgrade 10 — Research Mode
  const [researchMode, setResearchMode]         = useState(false)

  const latestConf = confidenceHistory[confidenceHistory.length - 1]
  const isLowConf  = latestConf !== undefined && latestConf < 75

  useEffect(() => {
    if (isLowConf && isProcessing) document.body.classList.add('low-conf-mode')
    else document.body.classList.remove('low-conf-mode')
    return () => document.body.classList.remove('low-conf-mode')
  }, [isLowConf, isProcessing])

  const log = useCallback((stageName, message) => {
    setStageLog(prev => [...prev, {
      stage: stageName, message, time: new Date().toLocaleTimeString(),
    }])
  }, [])

  const reset = useCallback(() => {
    setStage('idle'); setQuery(''); setResult(null); setIsProcessing(false)
    setStageLog([]); setDebateMessages([]); setCurrentIteration(0)
    setConfidenceHistory([]); setMemoryHits([]); setConflictDetected(false)
    setConsensusReached(false); setFailureMode(false); setPrevScore(null)
    setApiError(null); setAgreementScore(null); setConfidenceJourney({})
    setComplexityFlag(false); setDisagreementHeatmap(null)
    setEvidenceLayer(null); setDifficultyInfo(null); setConfidenceExplainer(null)
  }, [])

  const runPipeline = useCallback(async (userQuery, researchModeOverride) => {
    const useResearch = researchModeOverride !== undefined ? researchModeOverride : researchMode
    setIsProcessing(true)
    setStageLog([]); setDebateMessages([]); setCurrentIteration(0)
    setConfidenceHistory([]); setMemoryHits([]); setResult(null)
    setConflictDetected(false); setConsensusReached(false); setFailureMode(false)
    setPrevScore(null); setApiError(null); setAgreementScore(null)
    setConfidenceJourney({}); setComplexityFlag(false)
    setDisagreementHeatmap(null); setEvidenceLayer(null)
    setDifficultyInfo(null); setConfidenceExplainer(null)

    // Show pipeline stages while waiting for the backend
    setStage('query')
    log('query', `Received: "${userQuery.slice(0, 80)}"`)

    // Animate through stages so the UI feels live
    const stageTimers = [
      setTimeout(() => { setStage('generate'); log('generate', 'Generating candidate answers...') }, 400),
      setTimeout(() => { setStage('estimate'); log('estimate', 'Normalizing confidence...') }, 900),
      setTimeout(() => { setStage('debate');   log('debate',   'Running adversarial debate...') }, 1500),
      setTimeout(() => { setStage('refine');   log('refine',   'Applying targeted refinement...') }, 2200),
    ]

    try {
      const data = await runALIVEQuery(userQuery, useResearch)
      stageTimers.forEach(clearTimeout)

      // Map backend snake_case → frontend camelCase
      const transcript = (data.debate_transcript || []).map(m => ({
        agent: m.agent, name: m.name, role: m.role,
        content: m.content, isConflict: m.isConflict ?? false,
        time: m.time, score: m.score,
      }))

      const journey = data.confidence_journey || {}
      const confPoints = [
        journey.initial, journey.after_reframing,
        journey.after_debate, journey.final,
      ].filter(v => v != null)

      const iters = data.iterations || []
      const hasConflict = (data.disagreement_heatmap?.conflicts || []).length > 0

      // Highlight memory hits from the static store
      const hits = MEMORY_STORE.filter(m =>
        (data.reframed_question || '').toLowerCase().includes(m.topic.toLowerCase())
      )

      setMemoryHits(hits)
      setDebateMessages(transcript)
      setConflictDetected(hasConflict)
      setConsensusReached(!data.failure_mode && transcript.length > 0)
      setFailureMode(!!data.failure_mode)
      setAgreementScore(data.agreement_score ?? null)
      setConfidenceJourney(journey)
      setComplexityFlag(!!data.complexity_flag)
      setDisagreementHeatmap(data.disagreement_heatmap || null)
      setEvidenceLayer(data.evidence_layer || null)
      setDifficultyInfo({ difficulty: data.difficulty, reason: '' })
      setConfidenceExplainer(data.confidence_explainer || null)
      setConfidenceHistory(confPoints.length ? confPoints : [data.confidence])
      setCurrentIteration(iters.length)
      if (confPoints.length > 1) setPrevScore(confPoints[confPoints.length - 2])

      setResult({
        status:               data.status,
        answer:               data.answer,
        initialAnswer:        data.initial_answer || '',
        confidence:           data.confidence,
        path:                 data.path,
        queryType:            data.query_type,
        difficulty:           data.difficulty,
        epistemic_status:     data.epistemic_status,
        reframed_question:    data.reframed_question,
        self_reflection:      data.self_reflection,
        stoppingReason:       data.stopping_reason,
        failureMode:          !!data.failure_mode,
        failureReason:        data.failure_reason,
        memoryInfluenced:     data.memory_influenced,
        memorySource:         data.memory_source,
        agreementScore:       data.agreement_score,
        confidence_stability: data.confidence_stability,
        complexityFlag:       !!data.complexity_flag,
        confidenceJourney:    journey,
        debateTranscript:     transcript,
        iterations:           iters,
        partial_failure:      data.partial_failure || {},
        disagreement_analysis: data.disagreement_analysis || {},
        disagreementHeatmap:  data.disagreement_heatmap || {},
        evidenceLayer:        data.evidence_layer || {},
        confidenceExplainer:  data.confidence_explainer || {},
        // Upgrade 10 — research data passthrough
        research_data:        data.research_data || null,
      })

      setStage('answer')
    } catch (err) {
      stageTimers.forEach(clearTimeout)
      log('error', err.message)
      setApiError(err.message)
      setResult({
        status: 'FAILURE', answer: `Connection error: ${err.message}`,
        confidence: 0, path: 'direct', queryType: 'undecidable',
        difficulty: 'UNKNOWN', epistemic_status: 'undecidable',
        reframed_question: userQuery,
        self_reflection: 'Could not reach the ALIVE backend.',
        failureMode: true, debateTranscript: [], iterations: [],
        partial_failure: {}, disagreement_analysis: {},
        disagreementHeatmap: {}, evidenceLayer: {}, confidenceExplainer: {},
        confidenceJourney: {}, agreementScore: 0, confidence_stability: 0,
      })
      setStage('answer')
    } finally {
      setIsProcessing(false)
    }
  }, [log])

  return {
    stage, query, setQuery, result, isProcessing,
    stageLog, debateMessages, currentIteration,
    confidenceHistory, memoryHits,
    conflictDetected, consensusReached, failureMode,
    prevScore, apiError,
    agreementScore, confidenceJourney, complexityFlag,
    disagreementHeatmap, evidenceLayer, difficultyInfo, confidenceExplainer,
    runPipeline, reset,
    latestConf, isLowConf,
    researchMode, setResearchMode,
  }
}
