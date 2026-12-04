import { HttpError, NotFoundError } from "openapi-press/error";

interface Issue {
  path?: (string | number)[];
  message: string;
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

/** What a schema of the app itself refused, as it reads an answer or a form. */
const issuesOf = (value: unknown): Issue[] | undefined => {
  if (!isObject(value) || !Array.isArray(value.issues)) return undefined;
  return value.issues.filter(
    (issue): issue is Issue =>
      isObject(issue) && typeof issue.message === "string",
  );
};

/**
 * Where in the input a fault of the API's lies, as a form names it: the
 * pointer `#/hero/heading` is `hero.heading`, and the whole of the input
 * is nowhere.
 */
const fieldOf = (pointer: unknown): string =>
  typeof pointer === "string"
    ? pointer
        .replace(/^#?\/?/, "")
        .split("/")
        .filter((step) => step !== "")
        .map((step) =>
          decodeURIComponent(step).replace(/~1/g, "/").replace(/~0/g, "~"),
        )
        .join(".")
    : "";

/** The faults the API found in the input, each where it lies. */
const faultsOf = (problem: Record<string, unknown>): string[] =>
  Array.isArray(problem.errors)
    ? problem.errors.flatMap((fault) => {
        if (!isObject(fault) || typeof fault.detail !== "string") return [];
        const field = fieldOf(fault.pointer);
        return [field === "" ? fault.detail : `${field}: ${fault.detail}`];
      })
    : [];

/** Whether the API answered that what was asked for is not there. */
export const isNotFound = (error: unknown): boolean =>
  error instanceof NotFoundError;

/**
 * What went wrong, in words to show: the faults the API found in the
 * input, else what its problem says; for anything else, a request that got
 * no answer among them, the error's own message. Nothing for what says
 * nothing: an answer of the API with no problem to read has only its
 * status to say, which is no use to whoever reads it.
 */
export const failure = (error: unknown): string | undefined => {
  const issues = issuesOf(error);
  if (issues?.length) {
    return issues
      .map(({ path, message }) =>
        path?.length ? `${path.join(".")}: ${message}` : message,
      )
      .join(". ");
  }
  if (error instanceof HttpError) {
    const problem = isObject(error.body) ? error.body : {};
    const faults = faultsOf(problem);
    if (faults.length > 0) return faults.join(". ");
    return typeof problem.detail === "string" && problem.detail !== ""
      ? problem.detail
      : undefined;
  }
  if (error instanceof Error && error.message) return error.message;
  return undefined;
};
