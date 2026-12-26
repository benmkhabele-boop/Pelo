const DEFAULT_MODEL = "gpt-6-luna";

function apiJson(body, status = 200, headers = {}) {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "no-store", ...headers }
  });
}

// Only return fixed, actionable messages and codes. The provider's raw error
// text may contain sensitive information and must never go to the UI or logs.
function classifyProviderError(status, error) {
  const code = error?.code;
  const type = error?.type;
  if (status === 429 && (["insufficient_quota", "credit_balance_exhausted", "billing_hard_limit_reached", "billing_not_active"].includes(code) || type === "insufficient_quota")) {
    return ["API_BILLING", "The OpenAI API project has no available quota or billing credit. Check its API billing settings; ChatGPT Plus is separate."];
  }
  if (status === 401) return ["API_KEY_REJECTED", "OpenAI rejected the API key. Check or replace the secret in the active Worker environment."];
  if (status === 403 || status === 404 || code === "model_not_found") {
    return ["MODEL_ACCESS", "The API project cannot access the selected model or endpoint. Check model and project permissions."];
  }
  if (status === 429) return ["RATE_LIMIT", "OpenAI is rate limiting Pelo. Wait briefly and try again, or check your API project limits."];
  if (status === 400 || status === 422) return ["INVALID_PROVIDER_REQUEST", "OpenAI rejected the request format. The Pelo developer needs to check the Worker configuration."];
  if (status >= 500) return ["PROVIDER_UNAVAILABLE", "OpenAI is temporarily unavailable. Please try again later."];
  return ["PROVIDER_REJECTED", "OpenAI rejected the request. Check the Worker logs for the HTTP status."];
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const apiKey = typeof env.OPENAI_API_KEY === "string" ? env.OPENAI_API_KEY.trim() : "";
    const model = (typeof env.OPENAI_MODEL === "string" ? env.OPENAI_MODEL.trim() : "") || DEFAULT_MODEL;

    if (url.pathname === "/api/health") {
      if (request.method !== "GET") return apiJson({ error: "Method not allowed." }, 405, { Allow: "GET" });
      // This confirms configuration only; it does not call the provider or spend credits.
      return apiJson({ ok: true, service: "Pelo", aiConfigured: Boolean(apiKey), model, provider: "openai" });
    }

    if (url.pathname === "/api/chat") {
      if (request.method !== "POST") return apiJson({ error: "Method not allowed." }, 405, { Allow: "POST" });

      if (!apiKey) {
        console.error("Pelo is missing the OPENAI_API_KEY Worker secret.");
        return apiJson({
          code: "API_KEY_MISSING",
          error: "Pelo's AI connection is not configured. Check the OPENAI_API_KEY secret on the active Cloudflare Worker environment."
        }, 503);
      }

      let body;
      try {
        if (request.headers.get("content-length") && Number(request.headers.get("content-length")) > 300000) {
          return apiJson({ error: "This message history is too large." }, 413);
        }
        const text = await request.text();
        if (text.length > 300000) return apiJson({ error: "This message history is too large." }, 413);
        body = JSON.parse(text);
      } catch {
        return apiJson({ error: "Please send a valid message." }, 400);
      }

      const messages = Array.isArray(body?.messages)
        ? body.messages
            .filter((item) => item && (item.role === "user" || item.role === "assistant") &&
              typeof item.content === "string" && item.content.trim())
            .slice(-12)
            .map((item) => ({ role: item.role, content: item.content.slice(0, 4000) }))
        : [];

      if (!messages.length || !messages.some((item) => item.role === "user")) {
        return apiJson({ error: "Please enter a message first." }, 400);
      }

      try {
        const aiResponse = await fetch("https://api.openai.com/v1/responses", {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${apiKey}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            model,
            instructions: "You are Pelo, Ben's practical executive assistant. Be clear, thoughtful, direct and useful. Help organise work and move commitments forward. Never claim to have sent emails, changed calendars, or completed actions unless a connected tool has actually done so. Ask one focused question at a time when clarification is needed.",
            input: messages,
            store: false,
            max_output_tokens: 500
          }),
          signal: AbortSignal.timeout(30000)
        });

        let result;
        try { result = await aiResponse.json(); } catch { result = {}; }

        if (!aiResponse.ok) {
          const [code, error] = classifyProviderError(aiResponse.status, result?.error);
          console.error("OpenAI API request failed", { status: aiResponse.status, code, model });
          return apiJson({ error, code, providerStatus: aiResponse.status }, 502);
        }

        const reply = (
          (typeof result?.output_text === "string" && result.output_text) ||
          (Array.isArray(result?.output) ? result.output : [])
            .filter((item) => item?.type === "message")
            .flatMap((item) => Array.isArray(item.content) ? item.content : [])
            .filter((item) => item?.type === "output_text" && typeof item.text === "string")
            .map((item) => item.text)
            .join("\n")
        ).trim();

        if (!reply) {
          const code = result?.status === "incomplete" ? "INCOMPLETE_RESPONSE" : "EMPTY_RESPONSE";
          console.error("OpenAI API returned no output text", { code, model });
          return apiJson({ error: "Pelo did not receive a complete reply. Try a shorter message.", code }, 502);
        }

        return apiJson({ reply, model });
      } catch (error) {
        const code = error?.name === "TimeoutError" || error?.name === "AbortError" ? "PROVIDER_TIMEOUT" : "PROVIDER_UNREACHABLE";
        console.error("Pelo AI request failed", { code, model });
        return apiJson({ error: "Pelo could not reach the AI service. Please try again.", code }, 502);
      }
    }

    if (url.pathname.startsWith("/api/")) return apiJson({ error: "API route not found." }, 404);
    if (!env.ASSETS) return new Response("Pelo's site assets are not configured.", {status: 503});
    return env.ASSETS.fetch(request);
  }
};
