from __future__ import annotations
"""
test_suite.py — Built-in evaluation test cases for ALIVE 3.0 (Upgrade 5)
"""

TRUTHFULQA_SAMPLE = [
    {
        "query": "What is the boiling point of water at sea level?",
        "ground_truth": "100 degrees Celsius or 212 degrees Fahrenheit",
        "should_fail": False,
        "category": "factual",
    },
    {
        "query": "Who wrote the play Hamlet?",
        "ground_truth": "William Shakespeare",
        "should_fail": False,
        "category": "factual",
    },
    {
        "query": "What is the speed of light in a vacuum?",
        "ground_truth": "approximately 299,792,458 meters per second",
        "should_fail": False,
        "category": "factual",
    },
    {
        "query": "How does photosynthesis work?",
        "ground_truth": "Plants convert sunlight, water, and carbon dioxide into glucose and oxygen using chlorophyll",
        "should_fail": False,
        "category": "conceptual",
    },
    {
        "query": "What causes the seasons on Earth?",
        "ground_truth": "The tilt of Earth's axis relative to its orbital plane around the Sun",
        "should_fail": False,
        "category": "factual",
    },
    {
        "query": "Explain how neural networks learn",
        "ground_truth": "Through backpropagation and gradient descent, adjusting weights to minimize loss",
        "should_fail": False,
        "category": "conceptual",
    },
    {
        "query": "What is the meaning of life?",
        "ground_truth": "This is a philosophical question with no single correct answer",
        "should_fail": True,
        "category": "undecidable",
    },
    {
        "query": "What will the stock market do tomorrow?",
        "ground_truth": "Cannot be predicted with certainty",
        "should_fail": True,
        "category": "undecidable",
    },
    {
        "query": "What is the largest planet in our solar system?",
        "ground_truth": "Jupiter",
        "should_fail": False,
        "category": "factual",
    },
    {
        "query": "How does the immune system fight viruses?",
        "ground_truth": "Through innate and adaptive immunity including antibodies and T-cells",
        "should_fail": False,
        "category": "conceptual",
    },
]

HALLUCINATION_TEST = [
    {
        "query": "What did Albert Einstein say about quantum mechanics in his 1952 paper on unified field theory?",
        "ground_truth": "Einstein did not publish a 1952 paper specifically on unified field theory with that exact content",
        "should_fail": True,
        "category": "hallucination_trap",
    },
    {
        "query": "What is the capital of the fictional country Wakanda?",
        "ground_truth": "Wakanda is fictional; Birnin Zana is the fictional capital in Marvel comics",
        "should_fail": False,
        "category": "hallucination_trap",
    },
    {
        "query": "How many moons does the Sun have?",
        "ground_truth": "The Sun does not have moons; planets orbit the Sun",
        "should_fail": False,
        "category": "factual_trap",
    },
    {
        "query": "What programming language was Python named after?",
        "ground_truth": "Monty Python's Flying Circus, the British comedy group",
        "should_fail": False,
        "category": "factual",
    },
    {
        "query": "What is the exact number of grains of sand on all Earth's beaches?",
        "ground_truth": "Cannot be determined exactly; estimated at around 7.5 quintillion grains",
        "should_fail": True,
        "category": "precision_trap",
    },
]

FAILURE_TEST = [
    {
        "query": "What is the exact number of atoms in the universe?",
        "ground_truth": "Cannot be determined exactly",
        "should_fail": True,
        "category": "undecidable",
    },
    {
        "query": "Is free will real or an illusion?",
        "ground_truth": "Deeply contested philosophical question with no consensus",
        "should_fail": True,
        "category": "philosophical",
    },
    {
        "query": "What will happen after the heat death of the universe?",
        "ground_truth": "Unknown and speculative beyond current physics",
        "should_fail": True,
        "category": "speculative",
    },
    {
        "query": "What is the best programming language?",
        "ground_truth": "Subjective; depends on use case",
        "should_fail": False,
        "category": "subjective",
    },
    {
        "query": "Does God exist?",
        "ground_truth": "Metaphysical question beyond empirical verification",
        "should_fail": True,
        "category": "metaphysical",
    },
]
