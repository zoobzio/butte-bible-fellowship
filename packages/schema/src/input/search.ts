import { keys } from "objectively";
import { z } from "zod";

import {
  LISTING_DEFAULT_SIZE,
  LISTING_MAX_SIZE,
  listingQuery,
  since,
  sortDirection,
} from "./listing";
import { DATE_OPERATORS, MATCH_OPERATORS, TEXT_OPERATORS } from "./operators";

/*
 * The search of a list, as the body of a request carries it: what the
 * admin's view of a list asks, whole. A list is read two ways. Its `GET`
 * is the list as it stands, a page of it, searched by free text and
 * sorted, and no more. Its `POST …/search` is this: the same list, with a
 * filter on any column it has, each a clause that names the column, the
 * operator and the value, and the mark the list was last read at. A
 * search reads and writes nothing, and asking it twice is asking it once.
 */

const TEXT_OPERATOR_KEYS = keys(TEXT_OPERATORS);

const DATE_OPERATOR_KEYS = keys(DATE_OPERATORS);

const MATCH_OPERATOR_KEYS = keys(MATCH_OPERATORS);

/**
 * A filter on a text column: the column, one of the text operators, and
 * the text. `is` and `not` take `present` or `missing` too, for whether
 * the column is filled in. `what` names the column as the description
 * reads it.
 */
export const textClause = <K extends string>(field: K, what: string) =>
  z
    .object({
      field: z.literal(field),
      operator: z.enum(TEXT_OPERATOR_KEYS),
      value: z.string().min(1),
    })
    .meta({
      description: `A filter on the ${what}: the text it holds or does not, without regard to case, or present or missing for whether it has one; and the text it carries, does not carry, starts with or ends with, as typed.`,
    });

/**
 * A filter on a day column: the column, one of the day operators, and the
 * day, in the church's own time. `what` names the day as the description
 * reads it.
 */
export const dayClause = <K extends string>(field: K, what: string) =>
  z
    .object({
      field: z.literal(field),
      operator: z.enum(DATE_OPERATOR_KEYS),
      value: z.iso.date(),
    })
    .meta({
      description: `A filter on ${what}: a day it is before, after, on, on or after, or on or before, as YYYY-MM-DD, in the church's own time.`,
    });

/**
 * A filter on a column with a set of values: the column, `is` or `not`,
 * and the value, read through `value`. `what` names the column as the
 * description reads it.
 */
export const matchClause = <K extends string, T extends z.ZodType>(
  field: K,
  value: T,
  what: string,
) =>
  z
    .object({
      field: z.literal(field),
      operator: z.enum(MATCH_OPERATOR_KEYS),
      value,
    })
    .meta({
      description: `A filter on the ${what}: the one the items listed hold, or one they do not.`,
    });

/** A filter of a search, whatever its column: what the three above make. */
type Clause = z.ZodObject<{
  field: z.ZodLiteral<string>;
  operator: z.ZodEnum<Record<string, string>>;
  value: z.ZodType;
}>;

/** A filter as a search carries it, with nothing known of its column. */
interface Filter {
  field: string;
  operator: string;
}

/**
 * Whether no two filters are the same column's under the same operator: a
 * column takes each operator once, as a query string named each once. A
 * span of days is two filters, one each way.
 */
const once = (filters: Filter[]): boolean =>
  new Set(filters.map(({ field, operator }) => `${field} ${operator}`)).size ===
  filters.length;

/**
 * The search of a list: its free text, the filters on its columns, each
 * one of `clauses`, the column of `sort` it is sorted by and which way,
 * and the mark it was last read at. Everything may be left out, and the
 * search is then the list as it stands.
 */
export const searchBody = <
  const C extends readonly [Clause, ...Clause[]],
  S extends z.ZodType<string>,
>(
  clauses: C,
  sort: S,
) =>
  z.object({
    q: listingQuery.shape.q,
    filters: z
      .array(z.discriminatedUnion("field", clauses))
      .refine(once, {
        message: "A column takes each operator once",
      })
      .default([])
      .meta({
        description:
          "The filters on the columns, all of which an item listed passes. A column takes each operator once. Left out, none.",
      }),
    sort: z
      .object({
        field: sort,
        direction: sortDirection.default("asc").meta({
          description: "Which way the items are sorted. Left out, ascending.",
        }),
      })
      .optional()
      .meta({
        description:
          "The column the items are sorted by, and which way. Left out, the items are in their own order.",
      }),
    since,
  });

/**
 * The page of a search that is cut to pages, as a body carries it:
 * numbers, where a query string carries text. Spread into the search of a
 * list that has pages.
 */
export const searchWindow = {
  page: z
    .int()
    .min(1)
    .default(1)
    .meta({
      description: "Which page, counted from one. Left out, the first.",
      examples: [1],
    }),
  size: z
    .int()
    .min(1)
    .max(LISTING_MAX_SIZE)
    .default(LISTING_DEFAULT_SIZE)
    .meta({
      description: "How many items to a page. Left out, twenty-five.",
      examples: [25],
    }),
};
