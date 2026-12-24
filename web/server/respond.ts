export async function respond(work: () => Promise<unknown>): Promise<Response> {
  try {
    return Response.json(await work());
  } catch (error) {
    console.error(error);
    return Response.json({ error: "The service is not available right now. Try again in a moment." }, { status: 503 });
  }
}

export const badRequest = (error: string) => Response.json({ error }, { status: 400 });
