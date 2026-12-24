export const SHARED_CACHE = { "Cache-Control": "public, s-maxage=10" };

export async function respond(work: () => Promise<unknown>, headers?: HeadersInit): Promise<Response> {
  try {
    return Response.json(await work(), { headers });
  } catch (error) {
    console.error(error);
    return Response.json({ error: "The service is not available right now. Try again in a moment." }, { status: 503 });
  }
}

export const badRequest = (error: string) => Response.json({ error }, { status: 400 });
