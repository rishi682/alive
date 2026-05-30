from __future__ import annotations
"""
streaming_pipeline.py — Upgrade 4: Real-time SSE streaming pipeline
Mirrors pipeline.py logic but yields events at each stage.
"""
import asyncio
import json
from datetime import datetime

from engine import (
    call_reframer, call_multi_gen, call_alpha, call_beta, call_gamma, call_refiner,
    analyze_disagreement, compute_confidence_engine, get_memory_context,
    record_failure_pattern, merge_debate_with_analysis, classify_epistemic_status,
    build_partial_failure, build_self_aware_summary, audit_refinement_iteration,
    build_confidence_journey,
)


def _ts() -> str:
    return datetime.now().strftime("%H:%M:%S")


def _event(data: dict) -> str:
    return f"data: {json.dumps(data)}\n\n"


async def run_streaming_pipeline(user_query: str):
    """
    Async generator that yields SSE-formatted strings at each pipeline stage.
    Frontend connects to /api/alive/stream and receives real-time events.
    """
    yield _event({"event": "stage", "stage": "query", "message": "Reframing question and pulling memory context..."})

    memory_context = get_memory_context(user_query)
    reframed_question = user_query
    query_type = "factual"
    difficulty = "MEDIUM"
    base_confidence_raw = 50
    best_answer = ""
    generated_answers = []
    disagreement_analysis = {}
    confidence_stability = 0
    assumptions = []
    evidence_strength = "moderate"
    reasoning_type = "factual"
    is_complex = False

    try:
        reframed = await call_reframer(user_query)
        reframed_question = reframed.get("reframed_question") or user_query
        yield _event({"event": "reframed", "reframed_question": reframed_question})

        yield _event({"event": "stage", "stage": "generate", "message": "Generating independent candidate answers..."})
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
        assumptions = list({t for a in generated_answers for t in a.get("assumptions", [])})
        evidence_strength = sorted_answers[0].get("evidence_strength", "moderate") if sorted_answers else "moderate"
        reasoning_type = sorted_answers[0].get("reasoning_type", "factual") if sorted_answers else "factual"
        disagreement_analysis = analyze_disagreement(generated_answers)
        confidence_stability = disagreement_analysis["confidenceStability"]

        yield _event({"event": "generated", "count": len(generated_answers), "difficulty": difficulty, "query_type": query_type})

    except Exception as e:
        yield _event({"event": "error", "message": str(e)})
        yield _event({"event": "done"})
        return

    yield _event({"event": "stage", "stage": "estimate", "message": "Normalizing confidence and contradiction severity..."})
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
    yield _event({"event": "confidence_update", "confidence": pre_debate["confidence"], "stage": "pre_debate"})

    can_direct = (
        disagreement_analysis["agreementScore"] >= 84
        and confidence_stability >= 82
        and difficulty == "LOW"
        and query_type == "factual"
        and not any(c.get("severity") == "high" for c in disagreement_analysis.get("conflicts", []))
    )

    if can_direct:
        yield _event({"event": "stage", "stage": "answer", "message": "Direct path — high confidence answer ready."})
        from pipeline import _build_result
        epistemic = classify_epistemic_status(query_type, evidence_strength, pre_debate["confidence"],
                                              disagreement_analysis["agreementScore"], disagreement_analysis)
        partial = build_partial_failure(disagreement_analysis, [])
        journey = build_confidence_journey(base_confidence_raw, pre_debate["confidence"],
                                           pre_debate["confidence"], pre_debate["confidence"])
        result = _build_result(
            status="SUCCESS", reframed=reframed_question, answer=best_answer,
            confidence=pre_debate["confidence"], stability=confidence_stability,
            agreement=disagreement_analysis["agreementScore"], difficulty=difficulty,
            epistemic=epistemic, journey=journey, disagreement=disagreement_analysis,
            evidence={"assumptions": assumptions, "evidence_strength": evidence_strength,
                      "reasoning_type": reasoning_type, "epistemic_status": epistemic},
            iterations=[], self_reflection=build_self_aware_summary(partial, epistemic),
            partial=partial, path="direct", transcript=[],
            stopping_reason="Direct path.", memory_influenced=len(memory_context["hits"]) > 0,
            memory_source=None, failure_mode=False, failure_reason=None,
            query_type=query_type, complex_flag=is_complex,
            explainer=pre_debate, initial_answer=None,
        )
        yield _event({"event": "result", "data": result})
        yield _event({"event": "done"})
        return

    yield _event({"event": "stage", "stage": "debate", "message": "Running Alpha, Beta, and Gamma debate..."})
    transcript = []
    beta_issues = []
    merged_issues = []
    gamma_result = {}
    gamma_text = ""

    try:
        alpha_raw, beta_raw = await asyncio.gather(
            call_alpha(reframed_question, best_answer),
            call_beta(reframed_question, best_answer),
        )
        alpha_text = alpha_raw.get("alpha") or "The answer is coherent."
        beta_text = beta_raw.get("beta") or "The answer contains unresolved flaws."
        beta_issues = beta_raw.get("issues") or []

        alpha_msg = {"agent": "A", "name": "Agent Alpha", "role": "Defender",
                     "content": alpha_text, "isConflict": False, "time": _ts(),
                     "score": f"+{alpha_raw.get('score', 2)}"}
        beta_msg = {"agent": "B", "name": "Agent Beta", "role": "Critic",
                    "content": beta_text, "isConflict": True, "time": _ts(),
                    "score": str(beta_raw.get("score", -2))}
        transcript = [alpha_msg, beta_msg]

        yield _event({"event": "debate_message", **alpha_msg})
        yield _event({"event": "debate_message", **beta_msg})

        merged_issues = merge_debate_with_analysis(disagreement_analysis, beta_issues)
        gamma_result = await call_gamma(reframed_question, best_answer, alpha_text, beta_text, merged_issues)
        gamma_text = gamma_result.get("gamma") or "The answer remains partially unstable."
        gamma_msg = {"agent": "C", "name": "Agent Gamma", "role": "Judge",
                     "content": gamma_text, "isConflict": False, "time": _ts()}
        transcript.append(gamma_msg)
        yield _event({"event": "debate_message", **gamma_msg})

        disagreement_analysis = {
            **disagreement_analysis,
            "stable_components": list({*gamma_result.get("stable_parts", []),
                                       *disagreement_analysis.get("stable_components", [])}),
            "uncertain_components": list({*gamma_result.get("unstable_parts", []),
                                          *disagreement_analysis.get("uncertain_components", [])}),
            "gamma_conflict": gamma_result.get("conflict_severity", "medium"),
        }
    except Exception:
        merged_issues = merge_debate_with_analysis(disagreement_analysis, [])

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
    yield _event({"event": "confidence_update", "confidence": after_debate["confidence"], "stage": "after_debate"})

    partial_failure = build_partial_failure(disagreement_analysis, merged_issues)
    severe_count = sum(1 for i in merged_issues if i.get("severity") == "high")
    debate_failure = (
        disagreement_analysis["agreementScore"] < 35 or confidence_stability < 35
        or severe_count >= 2 or after_debate["confidence"] < 28
    )

    if debate_failure:
        record_failure_pattern(reframed_question, disagreement_analysis)
        yield _event({"event": "stage", "stage": "answer", "message": "Safe failure mode activated."})
        from pipeline import _build_result
        epistemic = classify_epistemic_status(query_type, evidence_strength, after_debate["confidence"],
                                              disagreement_analysis["agreementScore"], disagreement_analysis)
        journey = build_confidence_journey(base_confidence_raw, pre_debate["confidence"],
                                           after_debate["confidence"], after_debate["confidence"])
        status = "PARTIAL" if partial_failure["stable_components"] else "FAILURE"
        result = _build_result(
            status=status, reframed=reframed_question,
            answer="\n".join(partial_failure["stable_components"]),
            confidence=after_debate["confidence"], stability=confidence_stability,
            agreement=disagreement_analysis["agreementScore"], difficulty=difficulty,
            epistemic=epistemic, journey=journey, disagreement=disagreement_analysis,
            evidence={"assumptions": assumptions, "evidence_strength": evidence_strength,
                      "reasoning_type": reasoning_type, "epistemic_status": epistemic},
            iterations=[], self_reflection=build_self_aware_summary(partial_failure, epistemic),
            partial=partial_failure, path="verified", transcript=transcript,
            stopping_reason="Debate failure — too many unresolved contradictions.",
            memory_influenced=len(memory_context["hits"]) > 0, memory_source=None,
            failure_mode=True, failure_reason="Unresolved high-severity contradictions.",
            query_type=query_type, complex_flag=is_complex,
            explainer=after_debate, initial_answer=best_answer,
        )
        yield _event({"event": "result", "data": result})
        yield _event({"event": "done"})
        return

    yield _event({"event": "stage", "stage": "refine", "message": "Applying issue-targeted refinement..."})
    current_answer = best_answer
    current_confidence = after_debate["confidence"]
    unresolved = list(merged_issues)
    iteration_history = []
    confidence_points = [pre_debate["confidence"], after_debate["confidence"]]
    forced_epistemic = None
    uncertainty_notes = ""
    stopping_reason = "Max iterations reached"

    for iteration in range(1, 4):
        if not unresolved:
            stopping_reason = f"Stopped after iteration {iteration - 1}: no unresolved issues."
            break
        yield _event({"event": "refine_iteration", "iteration": iteration, "issues": len(unresolved)})
        try:
            refined = await call_refiner(user_query, reframed_question, current_answer, unresolved, gamma_text)
            next_answer = refined.get("final_answer") or current_answer
            audit = audit_refinement_iteration(current_answer, next_answer, unresolved,
                                               refined.get("addressed_issues") or [])
            material_fix = not audit["superficial"] and audit["issue_coverage"] > 0
            if material_fix:
                post_refine = compute_confidence_engine(
                    base_confidence=current_confidence,
                    answer_confidences=[*[a.get("confidence", 0) for a in generated_answers],
                                        refined.get("confidence_hint") or current_confidence],
                    agreement_score=disagreement_analysis["agreementScore"],
                    confidence_stability=confidence_stability,
                    disagreement_analysis=disagreement_analysis,
                    evidence_strength=refined.get("evidence_strength") or evidence_strength,
                    difficulty=difficulty, complexity_flag=is_complex,
                    skepticism_boost=memory_context["skepticismBoost"],
                    assumption_count=len(refined.get("assumptions") or assumptions),
                    unresolved_issues=audit["unresolved"],
                    refinement_resolution=max(audit["issue_coverage"], 0.25),
                )
                next_confidence = post_refine["confidence"]
            else:
                next_confidence = max(0, current_confidence - 6)

            forced_epistemic = refined.get("epistemic_status") or forced_epistemic
            uncertainty_notes = refined.get("uncertainty_notes") or uncertainty_notes
            unresolved = audit["unresolved"]
            evidence_strength = refined.get("evidence_strength") or evidence_strength
            assumptions = refined.get("assumptions") or assumptions
            current_answer = next_answer
            current_confidence = next_confidence
            confidence_points.append(current_confidence)
            iteration_history.append({
                "iteration": iteration,
                "targeted_issues": [i.get("id") for i in unresolved],
                "improvements": refined.get("improvements") or "No summary.",
                "issue_coverage": audit["issue_coverage"],
                "semantic_delta": audit["semantic_delta"],
                "superficial": audit["superficial"],
                "confidence": current_confidence,
            })
            yield _event({"event": "confidence_update", "confidence": current_confidence,
                          "stage": f"refine_{iteration}"})
            if audit["superficial"]:
                stopping_reason = f"Stopped at iteration {iteration}: superficial refinement."
                break
            if not unresolved:
                stopping_reason = f"Stopped at iteration {iteration}: all issues addressed."
                break
        except Exception as e:
            stopping_reason = f"Stopped at iteration {iteration}: {e}"
            break

    yield _event({"event": "stage", "stage": "answer", "message": "Preparing final answer..."})
    final_epistemic = classify_epistemic_status(query_type, evidence_strength, current_confidence,
                                                disagreement_analysis["agreementScore"], disagreement_analysis,
                                                forced_status=forced_epistemic)
    final_partial = build_partial_failure(disagreement_analysis, unresolved)
    journey = build_confidence_journey(base_confidence_raw, pre_debate["confidence"],
                                       after_debate["confidence"], current_confidence)
    high_remaining = sum(1 for i in unresolved if i.get("severity") == "high")
    structural_instability = (
        disagreement_analysis["agreementScore"] < 45 or confidence_stability < 40
        or disagreement_analysis.get("avgSeverity", 0) > 0.65
    )
    final_status = (
        "PARTIAL" if final_partial["stable_components"] else "FAILURE"
        if (high_remaining >= 2 or (structural_instability and unresolved and current_confidence < 45))
        else "SUCCESS"
    )
    if final_status != "SUCCESS":
        record_failure_pattern(reframed_question, disagreement_analysis)

    from pipeline import _build_result
    result = _build_result(
        status=final_status, reframed=reframed_question, answer=current_answer,
        confidence=current_confidence, stability=confidence_stability,
        agreement=disagreement_analysis["agreementScore"], difficulty=difficulty,
        epistemic=final_epistemic, journey=journey, disagreement=disagreement_analysis,
        evidence={"assumptions": assumptions, "evidence_strength": evidence_strength,
                  "reasoning_type": reasoning_type, "epistemic_status": final_epistemic,
                  "uncertainty_notes": uncertainty_notes,
                  "stable_components": final_partial["stable_components"]},
        iterations=iteration_history,
        self_reflection=build_self_aware_summary(final_partial, final_epistemic),
        partial=final_partial, path="verified", transcript=transcript,
        stopping_reason=stopping_reason,
        memory_influenced=len(memory_context["hits"]) > 0 or len(memory_context["clusters"]) > 0,
        memory_source=(memory_context["hits"][0].get("query") if memory_context["hits"] else None),
        failure_mode=final_status != "SUCCESS",
        failure_reason=None if final_status == "SUCCESS" else "Residual disagreement after refinement.",
        query_type=query_type, complex_flag=is_complex,
        explainer={"confidence": current_confidence, "confidence_stability": confidence_stability,
                   "agreement_score": disagreement_analysis["agreementScore"]},
        initial_answer=best_answer,
    )
    yield _event({"event": "result", "data": result})
    yield _event({"event": "done"})
