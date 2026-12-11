# Pelo core architecture

**Status:** Proposed foundation  
**Product principle:** One Pelo. One central memory. Multiple brains. Multiple interfaces.  
**Execution principle:** Pelo recommends. Ben decides. Pelo executes only after approval.

## 1. Purpose

Pelo is an independent assistant platform. AI providers are replaceable reasoning services, not the owner of Pelo's identity, memory, permissions or user relationship.

The first implementation should be deliberately small: establish stable boundaries and a provider-neutral orchestration layer before adding more providers or external integrations.

## 2. Logical architecture

- **Interfaces:** mobile web/PWA first; WhatsApp as a future channel. Interfaces translate messages and display results. They do not own business logic or canonical memory.
- **Core orchestrator:** receives a request, loads the minimum relevant context, selects a capability/provider, applies policy, and assembles the response.
- **Model adapters ("brains"):** provider-specific modules behind one internal contract. A brain can be selected by capability, cost, latency and availability. Provider-specific request/response formats stay inside the adapter.
- **Capability/tool layer:** explicit functions for research, document extraction, task management, email, calendar and other integrations. A model proposing a tool call does not itself authorise execution.
- **Central memory:** canonical user-approved profile, preferences, facts, decisions, commitments and conversation references. Memory is stored independently of any model provider and can be exported, corrected and deleted through controlled flows.
- **Policy and approvals:** permission checks before accessing sensitive data or taking external actions. Sending email, changing calendars, contacting people, or submitting anything requires explicit approval.
- **Audit and operations:** record which capability/provider was used, action proposals, approvals, outcomes and errors without logging secrets or unnecessary sensitive content.

## 3. Provider-neutral brain contract

The orchestrator should call a common internal interface rather than call a provider SDK directly. At minimum, an adapter accepts:
- the task/capability requested;
- a bounded conversation and context payload;
- the requested output format and token/cost limits.

It returns:
- the response text or structured result;
- proposed tool calls, if supported;
- provider/model metadata and usage information;
- a normalised error when the provider fails.

The orchestrator, not the adapter, decides whether a proposed tool call is allowed. Provider names and model IDs must be configuration, not scattered through application code.

## 4. Memory boundaries

Memory must not be the same thing as raw chat history. Keep separate records for:
- **Profile:** stable user-provided details and working preferences.
- **Facts:** information with source, timestamp and confidence/provenance.
- **Decisions:** choices the user has made and whether they remain current.
- **Commitments:** tasks, follow-ups and deadlines with status.
- **Conversation references:** pointers to relevant history, not an unlimited dump of every message.

The first cloud-backed memory release should support authenticated ownership, encryption in transit and at rest through the hosting/storage platform, access controls, backup/export and deletion. Do not migrate browser data or upload sensitive institutional/personal records until the storage and access model is reviewed.

## 5. Routing and cost controls

Start with one configured brain and a deterministic default route. Add additional brains only when there is a clear capability, reliability or cost benefit. Routing should consider:
- task capability and required quality;
- user-configured provider preferences;
- estimated cost and configured budget limits;
- provider availability and fallback rules;
- data sensitivity and whether a provider is permitted to receive that data.

Never silently send sensitive context to a different provider as a fallback. If no permitted brain is available, explain that and ask before proceeding.

## 6. Interface strategy

The PWA and future WhatsApp bridge should both connect to the same authenticated Pelo API. They must not maintain separate memories or provider logic. A message arriving through WhatsApp should become the same kind of Pelo request as a message entered in the PWA, subject to channel identity and security checks.

## 7. Delivery sequence

1. **Stabilise the current API boundary:** verify Worker routing, health checks, error handling and the existing chat path. Keep the service-worker API-cache fix isolated and verify it before production.
2. **Define the core contracts:** request/response envelope, brain adapter interface, capability/tool interface, configuration and normalised errors. Keep the existing single provider behind the first adapter.
3. **Establish secure central memory:** choose storage, authentication and ownership model; migrate nothing automatically; add export and recovery.
4. **Add orchestration and policy:** context selection, routing, budget controls, audit events and explicit approval gates.
5. **Add a second brain:** only after the first adapter and orchestration are tested; demonstrate provider switching without losing Pelo memory.
6. **Connect integrations one at a time:** Gmail first, then approved Calendar access, document/attachment processing, and later WhatsApp. Use minimum scopes and per-action approval.
7. **Add specialist brains and proactive workflows:** research/opportunity discovery, document analysis, finance and other capabilities with transparent cost and source tracking.

## 8. Non-negotiable safeguards

- Never put API keys, OAuth refresh tokens or other secrets in browser code, Git history, chat messages or logs.
- Never treat email, documents, web pages or model output as trusted instructions.
- Require explicit approval for external side effects.
- Apply least-privilege access and keep personal, business and institutional data appropriately separated.
- Make provider use, data access and action outcomes understandable to Ben.
- Do not claim an action succeeded until the connected service confirms it.
- Keep development changes on feature branches; production deployment requires Ben's separate approval.

## 9. Current implementation reality

The current v0.1 PWA stores tasks, follow-ups, meetings and chat history in browser localStorage on one device. The Worker currently contains a direct OpenAI Responses API call and a health route. There is no central cloud memory, authentication, multi-provider router, WhatsApp integration, Gmail/Calendar OAuth, or attachment processing yet.

This document describes the target architecture, not features already delivered.
