-- What the admin's text search is built on, whichever list it is over: a
-- trigram index, so the substring match of ILIKE reads the index rather
-- than every row, and edit distance, for the misspelling a trigram misses.
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE EXTENSION IF NOT EXISTS fuzzystrmatch;

-- What the search's near match costs the planner: the two functions behind
-- the strict word similarity operators (<<% and its commutator %>>) carry
-- the default cost of a plain comparison, where on a person's search text
-- each costs some hundred times that. Costed as plain, the planner reads
-- every row rather than the trigram index, which it is told here is the
-- cheaper read. These are the extension's own functions, so a restore from
-- a dump that recreates the extension loses the hint until this runs again.
ALTER FUNCTION strict_word_similarity_op(text, text) COST 1000;
ALTER FUNCTION strict_word_similarity_commutator_op(text, text) COST 1000;

-- Whether every word typed comes within a few edits of a word of a text,
-- as a letter dropped or two swapped does, which trigrams miss in a short
-- word: no edit under four letters, one at four, two beyond. Nothing typed
-- is near nothing.
CREATE FUNCTION words_near(words text, typed text) RETURNS boolean
LANGUAGE sql IMMUTABLE STRICT PARALLEL SAFE
AS $$
  SELECT count(*) > 0 AND bool_and(EXISTS (
    SELECT 1 FROM regexp_split_to_table(lower(words), '[^[:alnum:]]+') AS word
    WHERE levenshtein_less_equal(word, typed_word, 2)
      <= CASE WHEN length(typed_word) < 4 THEN 0 WHEN length(typed_word) = 4 THEN 1 ELSE 2 END
  ))
  FROM regexp_split_to_table(lower(typed), '[^[:alnum:]]+') AS typed_word
  WHERE typed_word <> ''
$$;

-- The text, as typed, as a pattern of LIKE matches it: a backslash, a
-- percent sign or an underscore is the character itself, not a wildcard.
-- Nothing typed is no pattern.
CREATE FUNCTION like_escape(typed text) RETURNS text
LANGUAGE sql IMMUTABLE STRICT PARALLEL SAFE
AS $$
  SELECT replace(replace(replace(typed, '\', '\\'), '%', '\%'), '_', '\_')
$$;

-- The text of rich text (hast): every run of text in the tree, in order,
-- a space between; null for no tree.
CREATE FUNCTION hast_text(tree jsonb) RETURNS text
LANGUAGE sql IMMUTABLE STRICT PARALLEL SAFE
AS $$
  SELECT string_agg(node, ' ' ORDER BY ordinal)
  FROM jsonb_array_elements_text(
    jsonb_path_query_array(tree, 'strict $.** ? (@.type == "text").value')
  ) WITH ORDINALITY AS runs (node, ordinal)
$$;

-- Plain text as rich text (hast): a paragraph for each run of lines a
-- blank line sets apart; null for none. Its marks, if it was written as
-- Markdown, are not read. The seeds write through it.
CREATE FUNCTION hast_paragraphs(written text) RETURNS jsonb
LANGUAGE sql IMMUTABLE STRICT PARALLEL SAFE
AS $$
  SELECT CASE WHEN count(*) = 0 THEN NULL ELSE jsonb_build_object(
    'type', 'root',
    'children', jsonb_agg(
      jsonb_build_object(
        'type', 'element',
        'tagName', 'p',
        'properties', '{}'::jsonb,
        'children', jsonb_build_array(jsonb_build_object(
          'type', 'text',
          'value', regexp_replace(btrim(part), '[[:space:]]+', ' ', 'g')
        ))
      ) ORDER BY ordinal
    )
  ) END
  FROM regexp_split_to_table(written, '\n[[:space:]]*\n') WITH ORDINALITY AS parts (part, ordinal)
  WHERE btrim(part) <> ''
$$;
