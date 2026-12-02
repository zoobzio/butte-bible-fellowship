// The endpoints over the people of the church, as the admin keeps them.
import {
  personAvatar,
  personBio,
  personBody,
  personId,
  personListing,
  personQuery,
  personRecord,
} from "@bbf/schema";
import { apiary } from "open-apiary";
import { z } from "zod";

import { PeopleContract } from "../contracts/admin";
import { PersonNotFound } from "../exceptions/records";
import { UPLOAD, upload } from "../utils/uploads";

/**
 * One page of the people the search finds. Asked with the mark the list
 * was last read at, and no one added, changed or removed since, the answer
 * is null: the page the asker holds still stands.
 */
export const getPeople = apiary
  .GET("/people", { query: personQuery }, personListing.nullable())
  .handle((ctx, input) => ctx.resolve(PeopleContract).list(input.query))
  .withScopes("people:read")
  .withTags("people")
  .withSpec({
    summary: "List people",
    description:
      "One page of the people the query finds, searched, filtered and sorted as it asks. Send the `since` of the last answer to ask whether it still stands: when nothing was added, changed or removed since, the answer is `null`.",
  });

export const postPeople = apiary
  .POST("/people", { body: personBody }, personRecord)
  .handle((ctx, input) => ctx.resolve(PeopleContract).create(input.body))
  .withScopes("people:write")
  .withTags("people")
  .withSpec({
    summary: "Add a person",
    description:
      "Adds a person from their details, and answers with their record. Their bio and their photo are written on their own, once they are added.",
  });

export const getPeopleById = apiary
  .GET("/people/{id}", { path: personId }, personRecord)
  .handle((ctx, input) => ctx.resolve(PeopleContract).fetch(input.path.id))
  .withExceptions(PersonNotFound)
  .withScopes("people:read")
  .withTags("people")
  .withSpec({
    summary: "Get a person",
    description: "One person, with everything the admin keeps of them.",
  });

export const putPeopleById = apiary
  .PUT("/people/{id}", { path: personId, body: personBody }, personRecord)
  .handle((ctx, input) =>
    ctx.resolve(PeopleContract).update(input.path.id, input.body),
  )
  .withExceptions(PersonNotFound)
  .withScopes("people:write")
  .withTags("people")
  .withSpec({
    summary: "Update a person",
    description:
      "Replaces a person's details with the body. Their bio and their photo are left as they are.",
  });

/** A person, removed, and the photo they had dropped from the store. */
export const deletePeopleById = apiary
  .DELETE("/people/{id}", { path: personId }, z.undefined())
  .handle(async (ctx, input) => {
    await ctx.resolve(PeopleContract).remove(input.path.id);
    return undefined;
  })
  .withStatus(204)
  .withExceptions(PersonNotFound)
  .withScopes("people:write")
  .withTags("people")
  .withSpec({
    summary: "Remove a person",
    description: "Removes a person, and drops their photo from the store.",
  });

/** A person's bio, written on its own. */
export const patchPeopleByIdBio = apiary
  .PATCH("/people/{id}/bio", { path: personId, body: personBio }, personRecord)
  .handle((ctx, input) =>
    ctx.resolve(PeopleContract).setBio(input.path.id, input.body),
  )
  .withExceptions(PersonNotFound)
  .withScopes("people:write")
  .withTags("people")
  .withSpec({
    summary: "Write a person's bio",
    description:
      "Replaces a person's bio, and nothing else of them. A body without a bio clears it.",
  });

/**
 * A person's photo, uploaded: a form with the image as its `file`. The
 * image is kept in the store and the person pointed at it, and the record
 * is the answer.
 */
export const patchPeopleByIdAvatar = apiary
  .PATCH(
    "/people/{id}/avatar",
    { path: personId, body: upload(personAvatar) },
    personRecord,
  )
  .handle((ctx, input) =>
    ctx.resolve(PeopleContract).setAvatar(input.path.id, input.body.file),
  )
  .withExceptions(PersonNotFound)
  .withScopes("people:write")
  .withTags("people", UPLOAD)
  .withSpec({
    summary: "Upload a person's photo",
    description:
      "Stores a photo and points the person at it, in place of any they had. Send a form (`multipart/form-data`) with the image as its `file`: a JPEG, PNG or WebP of 4 MB at most. The answer is the person's record with the photo's URL.",
  });

/** A person's photo, removed: the record without one is the answer. */
export const deletePeopleByIdAvatar = apiary
  .DELETE("/people/{id}/avatar", { path: personId }, personRecord)
  .handle((ctx, input) =>
    ctx.resolve(PeopleContract).clearAvatar(input.path.id),
  )
  .withExceptions(PersonNotFound)
  .withScopes("people:write")
  .withTags("people")
  .withSpec({
    summary: "Remove a person's photo",
    description:
      "Removes a person's photo from the store. The answer is their record without one.",
  });
