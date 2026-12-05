# The roles: the groups cannot log in, the API's user is a member of both
# and inherits neither, and its connection string is its own.

mock_provider "neon" {
  mock_resource "neon_project" {
    defaults = {
      id                   = "proj-test"
      database_host        = "ep-test.us-east-1.aws.neon.tech"
      database_host_pooler = "ep-test-pooler.us-east-1.aws.neon.tech"
      database_name        = "bbf"
      database_user        = "bbf_owner"
      database_password    = "owner-secret"
      connection_uri       = "postgres://bbf_owner:owner-secret@ep-test.us-east-1.aws.neon.tech/bbf?sslmode=require"
    }
  }
}
mock_provider "postgresql" {}
mock_provider "vercel" {}

variables {
  google_client_id     = "client.apps.googleusercontent.com"
  google_client_secret = "google-secret"
}

# The web project is imported, which a mock provider cannot do; the override
# stands in for the import.
override_resource {
  target = vercel_project.app["web"]
}

run "roles" {
  command = apply

  assert {
    condition     = alltrue([for role in postgresql_role.group : !role.login])
    error_message = "A group of @bbf/database must not be able to log in."
  }

  assert {
    condition     = toset(keys(postgresql_role.group)) == toset(["web", "admin"])
    error_message = "The groups are exactly the roles of @bbf/database: web and admin."
  }

  assert {
    condition     = postgresql_role.api.login && postgresql_role.api.name == "bbf_api"
    error_message = "The API's user logs in, and is named bbf_api."
  }

  assert {
    condition     = toset(postgresql_role.api.roles) == toset(["web", "admin"])
    error_message = "The API's user is a member of both groups, and of nothing else: it runs the admin's endpoints as the one and the site's as the other."
  }

  assert {
    condition     = postgresql_role.api.inherit == false
    error_message = "The API's user inherits neither group: it holds a role's grants only once it has taken the role."
  }

  assert {
    condition     = postgresql_role.api.superuser != true && postgresql_role.api.create_role != true && postgresql_role.api.create_database != true
    error_message = "The API's user holds no role attribute beyond LOGIN."
  }

  assert {
    condition     = neon_project.bbf.branch[0].role_name == "bbf_owner"
    error_message = "The only role Neon makes is the owner; the API's roles are made in SQL."
  }
}

run "connection_string" {
  command = apply

  assert {
    condition     = startswith(local.database_url, "postgres://bbf_api:") && endswith(local.database_url, "@ep-test.us-east-1.aws.neon.tech/bbf?sslmode=require")
    error_message = "The API connects as its own user, to the project's database, with TLS."
  }

  assert {
    condition     = !strcontains(local.database_url, "pooler")
    error_message = "The API connects to the direct host: SET ROLE does not hold over the pooler."
  }

  assert {
    condition     = !strcontains(local.database_url, "owner-secret") && !strcontains(local.database_url, "bbf_owner")
    error_message = "The API's connection string carries neither the owner nor the owner's password."
  }
}
