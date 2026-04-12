# ALIVE

ALIVE stands for **Adaptive LLM with Iterative Verification**.

This project is a confidence-aware reasoning system designed to behave less like a standard chatbot and more like a panel of experts that:

- generate multiple candidate answers
- surface contradictions
- debate and refine claims
- track confidence separately from agreement
- refuse or partially answer when uncertainty remains high

## Project Structure

- `alive-ui/` - React + Vite interface for the ALIVE reasoning system

## Core Idea

Traditional LLMs often answer smoothly even when they are uncertain.

ALIVE is designed to do the opposite:

- expose disagreement
- lower confidence intentionally when contradictions remain
- show stable vs uncertain components
- make safe failure a visible feature

## Run Locally

```bash
cd alive-ui
npm install
npm run dev
```

## Build

```bash
cd alive-ui
npm run build
```

## GitHub Publishing

After creating a GitHub repository, run:

```bash
git remote add origin <your-repo-url>
git branch -M main
git push -u origin main
```
