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
  .withSpec({ summary: "List people" });

export const postPeople = apiary
  .POST("/people", { body: personBody }, personRecord)
  .handle((ctx, input) => ctx.resolve(PeopleContract).create(input.body))
  .withScopes("people:write")
  .withTags("people")
  .withSpec({ summary: "Add a person" });

export const getPeopleById = apiary
  .GET("/people/{id}", { path: personId }, personRecord)
  .handle((ctx, input) => ctx.resolve(PeopleContract).fetch(input.path.id))
  .withExceptions(PersonNotFound)
  .withScopes("people:read")
  .withTags("people")
  .withSpec({ summary: "Get a person" });

export const putPeopleById = apiary
  .PUT("/people/{id}", { path: personId, body: personBody }, personRecord)
  .handle((ctx, input) =>
    ctx.resolve(PeopleContract).update(input.path.id, input.body),
  )
  .withExceptions(PersonNotFound)
  .withScopes("people:write")
  .withTags("people")
  .withSpec({ summary: "Update a person" });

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
  .withSpec({ summary: "Remove a person" });

/** A person's bio, written on its own. */
export const patchPeopleByIdBio = apiary
  .PATCH("/people/{id}/bio", { path: personId, body: personBio }, personRecord)
  .handle((ctx, input) =>
    ctx.resolve(PeopleContract).setBio(input.path.id, input.body),
  )
  .withExceptions(PersonNotFound)
  .withScopes("people:write")
  .withTags("people")
  .withSpec({ summary: "Write a person's bio" });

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
  .withSpec({ summary: "Upload a person's photo" });

/** A person's photo, removed: the record without one is the answer. */
export const deletePeopleByIdAvatar = apiary
  .DELETE("/people/{id}/avatar", { path: personId }, personRecord)
  .handle((ctx, input) =>
    ctx.resolve(PeopleContract).clearAvatar(input.path.id),
  )
  .withExceptions(PersonNotFound)
  .withScopes("people:write")
  .withTags("people")
  .withSpec({ summary: "Remove a person's photo" });
