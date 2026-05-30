from __future__ import annotations

"""
pipeline.py — Full ALIVE pipeline (port of useALIVE.js runPipeline)
ALIVE 3.0: research_mode support + stage timing
"""
import asyncio
import time
from datetime import datetime

from engine import (
    call_reframer, call_multi_gen, call_alpha, call_beta, call_gamma, call_refiner,
    analyze_disagreement, compute_confidence_engine, compute_confidence_stability,
    get_memory_context, record_failure_pattern, merge_debate_with_analysis,
    classify_epistemic_status, build_partial_failure, build_self_aware_summary,
    audit_refinement_iteration, build_confidence_journey,
)


def _ts() -> str:
    return datetime.now().strftime("%H:%M:%S")


async def run_pipeline(user_query: str, research_mode: bool = False) -> dict:
    """
    Full ALIVE pipeline.
    research_mode=True adds a 'research_data' field with timing, full breakdowns,
    and extended analysis. Default False keeps full backward compatibility.
    """
    _pipeline_start = time.time()
    _stage_times: dict[str, float] = {}

    def _mark(stage: str) -> None:
        _stage_times[stage] = round(time.time() - _pipeline_start, 3)

    # ── Stage: query / reframe ──────────────────────────────────────────────
    memory_context = get_memory_context(user_query)
    reframed_question = user_query
    query_type = "factual"
    difficulty = "MEDIUM"
    base_confidence_raw = 50
    best_answer = ""
    generated_answers: list[dict] = []
    disagreement_analysis: dict = {}
    confidence_stability = 0
    assumptions: list[str] = []
    evidence_strength = "moderate"
    reasoning_type = "factual"
    is_complex = False
    latest_confidence_explainer: dict = {}

    try:
        reframed = await call_reframer(user_query)
        reframed_question = reframed.get("reframed_question") or user_query
        _mark("reframe")

        # ── Stage: generate ─────────────────────────────────────────────────
        multi_gen = await call_multi_gen(user_query, reframed_question)
        generated_answers = multi_gen.get("answers") or []
        query_type = multi_gen.get("type") or "factual"
        difficulty = multi_gen.get("difficulty") or "MEDIUM"
        is_complex = bool(multi_gen.get("complexity_flag", False))

        sorted_answers = sorted(generated_answers, key=lambda a: a.get("confidence", 0), reverse=True)
        best_answer = sorted_answers[0].get("text", "") if sorted_answers else ""
        base_confidence_raw = round(
            sum(a.get("confidence", 0) for a in generated_answers) / max(len(generated_answers), 1)
        )
        assumptions = list({
            t for a in generated_answers for t in a.get("assumptions", [])
        })
        evidence_strength = sorted_answers[0].get("evidence_strength", "moderate") if sorted_answers else "moderate"
        reasoning_type = sorted_answers[0].get("reasoning_type", "factual") if sorted_answers else "factual"
        disagreement_analysis = analyze_disagreement(generated_answers)
        confidence_stability = disagreement_analysis["confidenceStability"]
        _mark("generate")

    except Exception as e:
        msg = str(e)
        if "NO_API_KEY" in msg:
            setup = (
                "ALIVE needs a Groq API key.\n\n"
                "1. Go to https://console.groq.com\n"
                "2. Create a free API key\n"
                "3. Add it to alive-api/.env as GROQ_API_KEY=gsk_...\n"
                "4. Restart the server"
            )
        else:
            setup = f"API error: {msg}"
        return _failure_result(
            user_query, user_query, setup, 0, 0, 0, "UNKNOWN", "undecidable",
            "The system could not run because the model backend is unavailable.", [], False,
        )

    # ── Stage: estimate ─────────────────────────────────────────────────────
    pre_debate = compute_confidence_engine(
        base_confidence=base_confidence_raw,
        answer_confidences=[a.get("confidence", 0) for a in generated_answers],
        agreement_score=disagreement_analysis["agreementScore"],
        confidence_stability=confidence_stability,
        disagreement_analysis=disagreement_analysis,
        evidence_strength=evidence_strength,
        difficulty=difficulty,
        complexity_flag=is_complex,
        skepticism_boost=memory_context["skepticismBoost"],
        assumption_count=len(assumptions),
        unresolved_issues=disagreement_analysis.get("conflicts", []),
        refinement_resolution=0.25,
    )

    latest_confidence_explainer = {
        **pre_debate,
        "confidence_stability": confidence_stability,
        "agreement_score": disagreement_analysis["agreementScore"],
        "note": "Confidence is normalized from support, stability, evidence, and disagreement severity.",
    }
    _mark("estimate")

    # ── Direct path check ───────────────────────────────────────────────────
    can_direct = (
        disagreement_analysis["agreementScore"] >= 84
        and confidence_stability >= 82
        and difficulty == "LOW"
        and query_type == "factual"
        and not any(c.get("severity") == "high" for c in disagreement_analysis.get("conflicts", []))
    )

    if can_direct:
        epistemic = classify_epistemic_status(
            query_type, evidence_strength, pre_debate["confidence"],
            disagreement_analysis["agreementScore"], disagreement_analysis,
        )
        partial = build_partial_failure(disagreement_analysis, [])
        self_summary = build_self_aware_summary(partial, epistemic)
        journey = build_confidence_journey(
            base_confidence_raw, pre_debate["confidence"],
            pre_debate["confidence"], pre_debate["confidence"],
        )
        return _build_result(
            status="SUCCESS", reframed=reframed_question, answer=best_answer,
            confidence=pre_debate["confidence"], stability=confidence_stability,
            agreement=disagreement_analysis["agreementScore"], difficulty=difficulty,
            epistemic=epistemic, journey=journey, disagreement=disagreement_analysis,
            evidence={"assumptions": assumptions, "evidence_strength": evidence_strength,
                      "reasoning_type": reasoning_type, "epistemic_status": epistemic},
            iterations=[], self_reflection=self_summary, partial=partial,
            path="direct", transcript=[],
            stopping_reason="Direct path: semantically aligned, stable, low-difficulty answer.",
            memory_influenced=len(memory_context["hits"]) > 0,
            memory_source=None, failure_mode=False, failure_reason=None,
            query_type=query_type, complex_flag=is_complex,
            explainer=latest_confidence_explainer, initial_answer=None,
        )

    # ── Stage: debate ────────────────────────────────────────────────────────
    transcript: list[dict] = []
    alpha_text = beta_text = gamma_text = ""
    beta_issues: list[dict] = []
    merged_issues: list[dict] = []
    gamma_result: dict = {}

    try:
        alpha_raw, beta_raw = await asyncio.gather(
            call_alpha(reframed_question, best_answer),
            call_beta(reframed_question, best_answer),
        )
        alpha_text = alpha_raw.get("alpha") or "The answer is coherent and internally consistent."
        beta_text = beta_raw.get("beta") or "The answer still contains unresolved reasoning flaws."
        beta_issues = beta_raw.get("issues") or []

        transcript = [
            {
                "agent": "A", "name": "Agent Alpha", "role": "Defender",
                "content": alpha_text, "isConflict": False, "time": _ts(),
                "score": f"+{alpha_raw.get('score', 2)}",
            },
            {
                "agent": "B", "name": "Agent Beta", "role": "Critic",
                "content": beta_text, "isConflict": True, "time": _ts(),
                "score": str(beta_raw.get("score", -2)),
            },
        ]

        merged_issues = merge_debate_with_analysis(disagreement_analysis, beta_issues)
        gamma_result = await call_gamma(
            reframed_question, best_answer, alpha_text, beta_text, merged_issues
        )
        gamma_text = gamma_result.get("gamma") or "The answer remains partially unstable."

        transcript.append({
            "agent": "C", "name": "Agent Gamma", "role": "Judge",
            "content": gamma_text, "isConflict": False, "time": _ts(),
        })
        _mark("debate")

        stable_parts = list({
            *gamma_result.get("stable_parts", []),
            *disagreement_analysis.get("stable_components", []),
        })
        unstable_parts = list({
            *gamma_result.get("unstable_parts", []),
            *disagreement_analysis.get("uncertain_components", []),
        })
        disagreement_analysis = {
            **disagreement_analysis,
            "stable_components": stable_parts,
            "uncertain_components": unstable_parts,
            "gamma_conflict": gamma_result.get("conflict_severity", "medium"),
        }

    except Exception:
        merged_issues = merge_debate_with_analysis(disagreement_analysis, [])

    # ── After-debate confidence ──────────────────────────────────────────────
    after_debate = compute_confidence_engine(
        base_confidence=pre_debate["confidence"],
        answer_confidences=[a.get("confidence", 0) for a in generated_answers],
        agreement_score=disagreement_analysis["agreementScore"],
        confidence_stability=confidence_stability,
        disagreement_analysis=disagreement_analysis,
        evidence_strength=evidence_strength,
        difficulty=difficulty,
        complexity_flag=is_complex,
        skepticism_boost=memory_context["skepticismBoost"],
        assumption_count=len(assumptions),
        unresolved_issues=merged_issues,
        refinement_resolution=0.2,
    )
    latest_confidence_explainer = {
        **after_debate,
        "confidence_stability": confidence_stability,
        "agreement_score": disagreement_analysis["agreementScore"],
        "issue_count": len(merged_issues),
    }

    partial_failure = build_partial_failure(disagreement_analysis, merged_issues)
    severe_count = sum(1 for i in merged_issues if i.get("severity") == "high")
    debate_failure = (
        disagreement_analysis["agreementScore"] < 35
        or confidence_stability < 35
        or severe_count >= 2
        or after_debate["confidence"] < 28
    )

    if debate_failure:
        record_failure_pattern(reframed_question, disagreement_analysis)
        epistemic = classify_epistemic_status(
            query_type, evidence_strength, after_debate["confidence"],
            disagreement_analysis["agreementScore"], disagreement_analysis,
        )
        self_summary = build_self_aware_summary(partial_failure, epistemic)
        journey = build_confidence_journey(
            base_confidence_raw, pre_debate["confidence"],
            after_debate["confidence"], after_debate["confidence"],
        )
        status = "PARTIAL" if partial_failure["stable_components"] else "FAILURE"
        return _build_result(
            status=status, reframed=reframed_question,
            answer="\n".join(partial_failure["stable_components"]),
            confidence=after_debate["confidence"], stability=confidence_stability,
            agreement=disagreement_analysis["agreementScore"], difficulty=difficulty,
            epistemic=epistemic, journey=journey, disagreement=disagreement_analysis,
            evidence={"assumptions": assumptions, "evidence_strength": evidence_strength,
                      "reasoning_type": reasoning_type, "epistemic_status": epistemic},
            iterations=[], self_reflection=self_summary, partial=partial_failure,
            path="verified", transcript=transcript,
            stopping_reason="Debate concluded that too much of the answer remains unstable to refine safely.",
            memory_influenced=len(memory_context["hits"]) > 0,
            memory_source=None, failure_mode=True,
            failure_reason="The system found unresolved high-severity contradictions and refused to overstate certainty.",
            query_type=query_type, complex_flag=is_complex,
            explainer=latest_confidence_explainer, initial_answer=best_answer,
        )

    # ── Stage: refine ────────────────────────────────────────────────────────
    current_answer = best_answer
    current_confidence = after_debate["confidence"]
    unresolved = list(merged_issues)
    iteration_history: list[dict] = []
    confidence_points = [pre_debate["confidence"], after_debate["confidence"]]
    forced_epistemic: str | None = None
    uncertainty_notes = ""
    stopping_reason = "Max iterations reached"

    for iteration in range(1, 4):
        if not unresolved:
            stopping_reason = f"Stopped after iteration {iteration - 1}: no unresolved issues remained."
            break
        try:
            refined = await call_refiner(
                user_query, reframed_question, current_answer, unresolved, gamma_text
            )
            next_answer = refined.get("final_answer") or current_answer
            audit = audit_refinement_iteration(
                current_answer, next_answer, unresolved, refined.get("addressed_issues") or []
            )
            material_fix = not audit["superficial"] and audit["issue_coverage"] > 0

            if material_fix:
                post_refine = compute_confidence_engine(
                    base_confidence=current_confidence,
                    answer_confidences=[
                        *[a.get("confidence", 0) for a in generated_answers],
                        refined.get("confidence_hint") or current_confidence,
                    ],
                    agreement_score=disagreement_analysis["agreementScore"],
                    confidence_stability=confidence_stability,
                    disagreement_analysis=disagreement_analysis,
                    evidence_strength=refined.get("evidence_strength") or evidence_strength,
                    difficulty=difficulty,
                    complexity_flag=is_complex,
                    skepticism_boost=memory_context["skepticismBoost"],
                    assumption_count=len(refined.get("assumptions") or assumptions),
                    unresolved_issues=audit["unresolved"],
                    refinement_resolution=max(audit["issue_coverage"], 0.25),
                )
                next_confidence = post_refine["confidence"]
                latest_confidence_explainer = {
                    **post_refine,
                    "confidence_stability": confidence_stability,
                    "agreement_score": disagreement_analysis["agreementScore"],
                    "issue_count": len(audit["unresolved"]),
                }
            else:
                next_confidence = max(0, current_confidence - 6)

            forced_epistemic = refined.get("epistemic_status") or forced_epistemic
            uncertainty_notes = refined.get("uncertainty_notes") or uncertainty_notes
            unresolved = audit["unresolved"]
            evidence_strength = refined.get("evidence_strength") or evidence_strength
            reasoning_type = refined.get("reasoning_type") or reasoning_type
            assumptions = refined.get("assumptions") or assumptions

            current_answer = next_answer
            current_confidence = next_confidence
            confidence_points.append(current_confidence)

            iteration_history.append({
                "iteration": iteration,
                "targeted_issues": [i.get("id") for i in unresolved],
                "improvements": refined.get("improvements") or "No explicit improvement summary returned.",
                "issue_coverage": audit["issue_coverage"],
                "semantic_delta": audit["semantic_delta"],
                "superficial": audit["superficial"],
                "confidence": current_confidence,
            })

            if audit["superficial"]:
                stopping_reason = f"Stopped at iteration {iteration}: the refinement was mostly rephrasing."
                break
            if not unresolved:
                stopping_reason = f"Stopped at iteration {iteration}: all tracked issues were addressed."
                break
            if iteration == 3:
                stopping_reason = "Stopped after 3 iterations."

        except Exception as e:
            stopping_reason = f"Stopped at iteration {iteration}: refinement failed ({e})."
            break

    _mark("refine")

    # ── Final answer ─────────────────────────────────────────────────────────
    final_epistemic = classify_epistemic_status(
        query_type, evidence_strength, current_confidence,
        disagreement_analysis["agreementScore"], disagreement_analysis,
        forced_status=forced_epistemic,
    )
    final_partial = build_partial_failure(disagreement_analysis, unresolved)
    self_summary = build_self_aware_summary(final_partial, final_epistemic)
    journey = build_confidence_journey(
        base_confidence_raw, pre_debate["confidence"],
        after_debate["confidence"], current_confidence,
    )

    high_remaining = sum(1 for i in unresolved if i.get("severity") == "high")
    structural_instability = (
        disagreement_analysis["agreementScore"] < 45
        or confidence_stability < 40
        or disagreement_analysis.get("avgSeverity", 0) > 0.65
    )
    final_status = (
        "PARTIAL" if final_partial["stable_components"] else "FAILURE"
        if (
            high_remaining >= 2
            or (structural_instability and unresolved and current_confidence < 45)
        )
        else "SUCCESS"
    )

    if final_status != "SUCCESS":
        record_failure_pattern(reframed_question, disagreement_analysis)

    enriched_evidence = {
        "assumptions": assumptions,
        "evidence_strength": evidence_strength,
        "reasoning_type": reasoning_type,
        "epistemic_status": final_epistemic,
        "uncertainty_notes": uncertainty_notes,
        "stable_components": final_partial["stable_components"],
    }

    result = _build_result(
        status=final_status, reframed=reframed_question, answer=current_answer,
        confidence=current_confidence, stability=confidence_stability,
        agreement=disagreement_analysis["agreementScore"], difficulty=difficulty,
        epistemic=final_epistemic, journey=journey, disagreement=disagreement_analysis,
        evidence=enriched_evidence, iterations=iteration_history,
        self_reflection=self_summary, partial=final_partial,
        path="verified", transcript=transcript, stopping_reason=stopping_reason,
        memory_influenced=len(memory_context["hits"]) > 0 or len(memory_context["clusters"]) > 0,
        memory_source=(memory_context["hits"][0].get("query") if memory_context["hits"] else None),
        failure_mode=final_status != "SUCCESS",
        failure_reason=None if final_status == "SUCCESS" else "Residual disagreement remained after targeted refinement.",
        query_type=query_type, complex_flag=is_complex,
        explainer={
            "confidence": current_confidence,
            "normalized": latest_confidence_explainer.get("normalized"),
            "penalties": latest_confidence_explainer.get("penalties"),
            "confidence_stability": confidence_stability,
            "agreement_score": disagreement_analysis["agreementScore"],
        },
        initial_answer=best_answer,
    )

    # ── Upgrade 10: Research Mode ────────────────────────────────────────────
    if research_mode:
        _mark("answer")
        result["research_data"] = {
            "stage_timing_seconds": _stage_times,
            "total_elapsed_seconds": round(time.time() - _pipeline_start, 3),
            "full_confidence_breakdown": latest_confidence_explainer,
            "full_disagreement_analysis": disagreement_analysis,
            "all_generated_answers": generated_answers,
            "merged_issues": merged_issues,
            "iteration_audit": iteration_history,
            "memory_context": {
                "hits": [{"id": h.get("id"), "query": h.get("query"), "topic": h.get("topic"),
                          "similarity": h.get("similarity", 0)} for h in memory_context.get("hits", [])],
                "skepticism_boost": memory_context.get("skepticismBoost", 0),
                "failure_clusters_matched": len(memory_context.get("clusters", [])),
            },
            "epistemic_classification": final_epistemic,
            "failure_explanation": self_summary,
            "evidence_traceability": enriched_evidence,
            "reframed_question": reframed_question,
        }

    return result


# ---------------------------------------------------------------------------
# Result builders
# ---------------------------------------------------------------------------

def _build_result(
    status, reframed, answer, confidence, stability, agreement, difficulty,
    epistemic, journey, disagreement, evidence, iterations, self_reflection,
    partial, path, transcript, stopping_reason, memory_influenced, memory_source,
    failure_mode, failure_reason, query_type, complex_flag, explainer, initial_answer,
) -> dict:
    return {
        "status": status,
        "reframed_question": reframed,
        "answer": answer,
        "confidence": confidence,
        "confidence_stability": stability,
        "agreement_score": agreement,
        "difficulty": difficulty,
        "epistemic_status": epistemic,
        "confidence_journey": journey,
        "disagreement_analysis": disagreement,
        "evidence_layer": evidence,
        "iterations": iterations,
        "self_reflection": self_reflection,
        "partial_failure": partial,
        "path": path,
        "debate_transcript": transcript,
        "stopping_reason": stopping_reason,
        "memory_influenced": memory_influenced,
        "memory_source": memory_source,
        "failure_mode": failure_mode,
        "failure_reason": failure_reason,
        "query_type": query_type,
        "complexity_flag": complex_flag,
        "agreement_score": agreement,
        "confidence_journey": journey,
        "disagreement_heatmap": disagreement,
        "confidence_explainer": explainer,
        "initial_answer": initial_answer,
    }


def _failure_result(
    query, reframed, message, confidence, stability, agreement,
    difficulty, epistemic, self_reflection, transcript, failure_mode,
) -> dict:
    return _build_result(
        status="FAILURE", reframed=reframed, answer=message,
        confidence=confidence, stability=stability, agreement=agreement,
        difficulty=difficulty, epistemic=epistemic,
        journey={}, disagreement={}, evidence={}, iterations=[],
        self_reflection=self_reflection, partial={},
        path="direct", transcript=transcript,
        stopping_reason=None, memory_influenced=False, memory_source=None,
        failure_mode=True, failure_reason="Backend unavailable.",
        query_type="undecidable", complex_flag=False, explainer={},
        initial_answer=None,
    )
