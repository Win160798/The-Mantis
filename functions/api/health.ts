interface Env {
  DB?: unknown;
}

interface PagesContext {
  request: Request;
  env: Env;
}

export async function onRequestGet({ env }: PagesContext): Promise<Response> {
  return new Response(
    JSON.stringify({
      ok: true,
      service: 'the-mantis-api',
      d1Bound: Boolean(env?.DB),
    }),
    {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
      },
    }
  );
}
