/** The datasets an app is built with, as a test has them: none is fetched. */
export const datasets: Record<string, { kind: string; path: string }> = {
  events: { kind: "series", path: "/_datasets/events.test.json" },
  sermons: { kind: "series", path: "/_datasets/sermons.test.json" },
};
