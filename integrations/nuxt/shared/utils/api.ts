/** Where the API is, as an app's own client of it is told. */
const HOST =
  process.env.NUXT_PRESS_CLIENTS_API_HOST ?? "http://localhost:3002/api";

/** How long an app waits for the API, which starts beside it, in seconds. */
const PATIENCE = 60;

const asked = async (address: string, tries: number): Promise<Response> => {
  try {
    return await fetch(address);
  } catch (error) {
    if (tries <= 1) throw error;
    await new Promise((resolve) => setTimeout(resolve, 1000));
    return asked(address, tries - 1);
  }
};

/**
 * What the API lists at a path, as a dataset asks while an app is built.
 * An app that starts beside the API asks before it listens, so a refusal
 * is asked again, a second later, until the API answers.
 */
export const listed = async (path: string): Promise<unknown> => {
  const response = await asked(`${HOST}${path}`, PATIENCE);
  if (!response.ok)
    throw new Error(`The API listed nothing at ${path}: ${response.status}`);
  return response.json();
};
