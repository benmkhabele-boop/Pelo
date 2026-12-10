export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/health") {
      return Response.json({
        ok: true,
        service: "Pelo",
        aiConfigured: Boolean(env.OPENAI_API_KEY)
      });
    }

    if (url.pathname === "/api/chat") {
      if (request.method !== "POST") {
        return Response.json({ error: "Method not allowed." }, { status: 405 });
      }

      if (!env.OPENAI_API_KEY) {
        return Response.json({ error: "Pelo's AI key is not configured yet." }, { status: 503 });
      }

      let body;
      try {
        body = await request.json();
      } catch {
        return Response.json({ error: "Please send a valid message." }, { status: 400 });
      }

      const messages = Array.isArray(body.messages)
        ? body.messages
            .filter((item) =>
              item &&
              (item.role === "user" || item.role === "assistant") &&
              typeof item.content === "string"
            )
            .slice(-12)
            .map((item) => ({
              role: item.role,
              content: item.content.slice(0, 4000)
            }))
        : [];

      if (!messages.length || !messages.some((item) => item.role === "user")) {
        return Response.json({ error: "Please enter a message first." }, { status: 400 });
      }

      try {
        const aiResponse = await fetch("https://api.openai.com/v1/responses", {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${env.OPENAI_API_KEY}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            model: "gpt-6-luna",
            instructions: "You are Pelo, Ben's practical executive assistant. Be clear, thoughtful, direct and useful. Help organise work and move commitments forward. Never claim to have sent emails, changed calendars, or completed actions unless a connected tool has actually done so. Ask one focused question at a time when clarification is needed.",
            input: messages,
            max_output_tokens: 500
          })
        });

        const result = await aiResponse.json();

        if (!aiResponse.ok) {
          console.error("OpenAI API request failed", {
            status: aiResponse.status,
            type: result.error?.type,
            code: result.error?.code,
            param: result.error?.param,
            message: typeof result.error?.message === "string"
              ? result.error.message.slice(0, 300)
              : undefined
          });
          return Response.json({
            error: "The AI service could not complete that request. Please try again."
          }, { status: 502 });
        }

        const reply = (result.output || [])
          .filter((item) => item.type === "message")
          .flatMap((item) => item.content || [])
          .filter((item) => item.type === "output_text")
          .map((item) => item.text)
          .join("\n")
          .trim();

        if (!reply) {
          console.error("OpenAI API returned no output text", { responseId: result.id });
          return Response.json({ error: "Pelo received an empty response. Please try again." }, { status: 502 });
        }

        return Response.json({ reply });
      } catch (error) {
        console.error("Pelo AI request threw an exception", {
          name: error?.name,
          message: typeof error?.message === "string" ? error.message.slice(0, 300) : undefined
        });
        return Response.json({ error: "Pelo could not reach the AI service. Please try again." }, { status: 502 });
      }
    }

    return env.ASSETS.fetch(request);
  }
};