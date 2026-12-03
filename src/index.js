export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // A small, non-sensitive health check for deployment verification.
    if (url.pathname === "/api/health") {
      return Response.json({
        ok: true,
        service: "Pelo",
        aiConnected: false
      });
    }

    // Serve the existing static Pelo app from the Workers Assets binding.
    return env.ASSETS.fetch(request);
  }
};
