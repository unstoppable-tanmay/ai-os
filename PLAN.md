# AI-OS MVP

An intelligent, local-first operating system overlay built with Electron. This project aims to bring "Grammarly-like" intelligence to every input field, automate system tasks, and serve as a proactive AI companion, all while running locally to preserve privacy.

## 🏗 High-Level Architecture

The system is designed as a **Microservices-on-Desktop** architecture, decoupling the "Brain" (AI Models) from the "Body" (OS Interactions).

### 1. The Brain (Models Layer)

We use a **Tiered Model Strategy** to balance performance and capability:

- **SLM (Small Language Model):** A lightweight router (e.g., Llama-3.2-1B) that stays loaded in RAM. It handles simple tasks and routes complex ones.
- **Worker Models:** Mid-sized models (e.g., Llama-3.1-8B) loaded on-demand for heavy lifting (generative tasks, coding).
- **Nano LLM (Memory):** Embedding models (e.g., `nomic-embed-text`) for vectorizing text for Long Term Memory.
- **Inference Engine:** Powered by **Ollama** or **Llama.cpp** running locally.

## ✨ Key Features

- **Global Input Intelligence:** Type `/ai` in _any_ text field (VS Code, Browser, Word) to summon the AI for completions, summaries, or edits.
- **Local-First & Private:** All processing happens on your machine. No data leaves your device.
- **Procedural Skills:** The AI can write and execute scripts to automate file management and system tasks.
- **Active Context Awareness:** The AI knows which window is active and can provide context-relevant assistance.
- **Memory Management:** Smart unloading of models to ensure the system remains responsive during heavy user workloads.

## 🛠 Tech Stack

- **Core:** Electron, React, TypeScript, TailwindCSS
- **AI Inference:** Ollama (Local LLM Server)
- **Database:** LanceDB (Vectors), SQLite (Metadata)
- **Automation:** `nut.js`, `active-window-listener`
- **State Management:** Zustand / TanStack Query

## 📅 Implementation Plan

### Phase 1: The Brain & Memory (Completed)

- [x] **Brain Service:** Establish connection with Ollama (Local Inference).
- [x] **Model Manager:** Implement logic to check, pull, and switch models (SLM vs Worker).
- [x] **Memory Service:** Set up Vector Database (LanceDB) for Long Term Memory.
- [ ] **Procedural Memory:** Create the structure for storing and retrieving executable scripts.

### Phase 2: The Senses (Input & Context)

- [x] **Textbox Watcher:** Implement active window monitoring (via PowerShell) to detect context.
- [x] **Global Shortcut:** Register the global hotkey to open the AI Overlay.
- [ ] **Context Gathering:** Logic to capture screen content or clipboard when triggered.

### Phase 3: The UI (Overlay & Interaction)

- [x] **Overlay Window:** Build the transparent, click-through React UI.
- [ ] **Interaction Loop:** Connect the UI -> Brain -> Textbox pasting flow.
- [ ] **Skill Store UI:** Interface to view and manage procedural skills.

### Phase 4: Polish & Optimization

- [ ] **Model Unloading:** Optimize RAM usage by unloading worker models.
- [ ] **Refinements:** Glassmorphism, animations, and onboarding.
