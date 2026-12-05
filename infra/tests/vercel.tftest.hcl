# The Vercel projects: one per app at its directory, and the environment
# each is given.

mock_provider "neon" {
  mock_resource "neon_project" {
    defaults = {
      database_host        = "ep-test.us-east-1.aws.neon.tech"
      database_host_pooler = "ep-test-pooler.us-east-1.aws.neon.tech"
      database_name        = "bbf"
      database_user        = "bbf_owner"
      database_password    = "owner-secret"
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

run "projects" {
  command = apply

  assert {
    condition     = toset(keys(vercel_project.app)) == toset(["web", "admin", "api"]) && alltrue([for key, project in vercel_project.app : project.root_directory == "apps/${key}"])
    error_message = "One project per app, rooted at the app's directory."
  }

  assert {
    condition     = vercel_project.app["web"].framework == "nuxtjs" && vercel_project.app["admin"].framework == "nuxtjs"
    error_message = "The site and the admin are Nuxt apps."
  }

  assert {
    condition     = vercel_project.app["api"].framework == null
    error_message = "The API is no framework's app: it deploys as a function."
  }

  assert {
    condition     = alltrue([for project in vercel_project.app : project.git_repository.repo == var.github_repo && project.git_repository.production_branch == "main"])
    error_message = "Every project deploys this repository, with main as production."
  }

  assert {
    condition     = alltrue([for project in vercel_project.app : project.build_command == null && project.ignore_command == null])
    error_message = "The build command and turbo-ignore belong to the app's vercel.json, not the project."
  }
}

run "environment" {
  command = apply

  assert {
    condition = toset(keys(vercel_project_environment_variable.app)) == toset([
      "web/NUXT_PRESS_CLIENTS_API_HOST",
      "admin/NUXT_PRESS_CLIENTS_API_HOST",
      "admin/NUXT_LETTERS_PATENT_ORIGIN",
      "api/PUBLIC_ORIGIN",
      "api/GOOGLE_CLIENT_ID",
    ])
    error_message = "The site is told where the API is, the admin where the API and its sign-in are, and the API who signs in and where from."
  }

  assert {
    condition     = alltrue([for name, env in vercel_project_environment_variable.app : env.project_id == vercel_project.app[split("/", name)[0]].id])
    error_message = "Each variable is its own app's project's."
  }

  assert {
    condition     = vercel_project_environment_variable.app["web/NUXT_PRESS_CLIENTS_API_HOST"].value == "https://butte-bible-fellowship-api.vercel.app/api" && vercel_project_environment_variable.app["admin/NUXT_PRESS_CLIENTS_API_HOST"].value == "https://butte-bible-fellowship-api.vercel.app/api"
    error_message = "The site and the admin send their /api on to the API, at the path it mounts at."
  }

  assert {
    condition     = vercel_project_environment_variable.app["admin/NUXT_LETTERS_PATENT_ORIGIN"].value == "https://butte-bible-fellowship-api.vercel.app"
    error_message = "The admin sends the sign-in on to the API's origin, with no path."
  }

  assert {
    condition     = vercel_project_environment_variable.app["api/PUBLIC_ORIGIN"].value == "https://butte-bible-fellowship-admin.vercel.app"
    error_message = "The browser reaches the API through the admin: the API's public origin is the admin's."
  }
}

run "secrets" {
  command = apply

  assert {
    condition     = toset(keys(vercel_project_environment_variable.secret)) == toset(["BEZOAR_URL", "SESSION_SECRET", "GOOGLE_CLIENT_SECRET"])
    error_message = "The secrets are the database, the session's and the OAuth client's."
  }

  assert {
    condition     = alltrue([for env in vercel_project_environment_variable.secret : env.sensitive && env.project_id == vercel_project.app["api"].id])
    error_message = "Every secret is the API's alone: the site and the admin hold none."
  }

  assert {
    condition     = vercel_project_environment_variable.secret["BEZOAR_URL"].value == local.database_url
    error_message = "The API's BEZOAR_URL is its own user's connection string."
  }

  assert {
    condition     = length(random_password.session.result) >= 32 && vercel_project_environment_variable.secret["SESSION_SECRET"].value == random_password.session.result
    error_message = "The session is sealed under a secret of at least 32 characters."
  }

  assert {
    condition     = alltrue([for env in vercel_project_environment_variable.app : !env.sensitive && !strcontains(env.value, "postgres://")])
    error_message = "No database reaches an app outside the secrets."
  }
}

run "domains" {
  command = apply

  variables {
    domains = {
      admin = "admin.example.org"
      api   = "api.example.org"
    }
  }

  assert {
    condition     = toset(keys(vercel_project_domain.app)) == toset(["admin", "api"]) && alltrue([for key, domain in vercel_project_domain.app : domain.project_id == vercel_project.app[key].id])
    error_message = "A custom domain is added to its own app's project."
  }

  assert {
    condition     = vercel_project_environment_variable.app["web/NUXT_PRESS_CLIENTS_API_HOST"].value == "https://api.example.org/api" && vercel_project_environment_variable.app["admin/NUXT_LETTERS_PATENT_ORIGIN"].value == "https://api.example.org" && vercel_project_environment_variable.app["api/PUBLIC_ORIGIN"].value == "https://admin.example.org"
    error_message = "An app with a custom domain is reached at it."
  }

  assert {
    condition     = local.origin.web == "https://butte-bible-fellowship.vercel.app"
    error_message = "An app with no custom domain is reached at its project's."
  }
}

run "storage" {
  command = apply

  assert {
    condition     = vercel_blob_store.avatars.access == "public"
    error_message = "The pictures are read by the site's visitors, so the store is public."
  }

  assert {
    condition     = vercel_blob_project_connection.avatars.blob_store_id == vercel_blob_store.avatars.id && vercel_blob_project_connection.avatars.project_id == vercel_project.app["api"].id
    error_message = "The API project alone is given the store's token: the site and the admin write nothing themselves."
  }
}
