locals {
  apps = {
    web = {
      project   = "butte-bible-fellowship"
      root      = "apps/web"
      framework = "nuxtjs"
    }
    admin = {
      project   = "butte-bible-fellowship-admin"
      root      = "apps/admin"
      framework = "nuxtjs"
    }
    # The API is no framework's app: its build writes one Vercel Function,
    # in the layout of the Build Output API, which Vercel deploys as it is.
    api = {
      project   = "butte-bible-fellowship-api"
      root      = "apps/api"
      framework = null
    }
  }

  # Where each app is reached: its custom domain, or the domain Vercel
  # gives a project by its name.
  origin = {
    for key, app in local.apps :
    key => "https://${lookup(var.domains, key, "${app.project}.vercel.app")}"
  }

  # The environment of each app. The site and the admin hold no database,
  # no sign-in and no store: each is told where the API is, and the API
  # holds the rest.
  environment = {
    web = {
      NUXT_PRESS_CLIENTS_API_HOST = {
        value   = "${local.origin.api}/api"
        comment = "The API, with the path it mounts at: what /api of the site is sent on to"
      }
    }
    admin = {
      NUXT_PRESS_CLIENTS_API_HOST = {
        value   = "${local.origin.api}/api"
        comment = "The API, with the path it mounts at: what /api of the admin is sent on to"
      }
      NUXT_LETTERS_PATENT_ORIGIN = {
        value   = local.origin.api
        comment = "The API's origin: where /api/auth, the sign-in, is sent on"
      }
    }
    api = {
      PUBLIC_ORIGIN = {
        value   = local.origin.admin
        comment = "The admin's origin: where Google sends the browser back to, at /api/auth/callback"
      }
      GOOGLE_CLIENT_ID = {
        value   = var.google_client_id
        comment = "The OAuth client the admin signs in through"
      }
    }
  }

  # The secrets, all the API's. Their names are listed apart from their
  # values, so that a resource can be made for each by name.
  secrets = {
    BEZOAR_URL           = "Postgres on Neon, as bbf_api, a member of the web and the admin role"
    SESSION_SECRET       = "What the session cookie is sealed under. Replacing it signs everyone out"
    GOOGLE_CLIENT_SECRET = "The secret of the OAuth client the admin signs in through"
  }
  secret = {
    BEZOAR_URL           = local.database_url
    SESSION_SECRET       = random_password.session.result
    GOOGLE_CLIENT_SECRET = var.google_client_secret
  }
}

# The app's vercel.json overrides these settings at build time.
resource "vercel_project" "app" {
  for_each = local.apps

  name           = each.value.project
  framework      = each.value.framework
  root_directory = each.value.root
  node_version   = "24.x"

  git_repository = {
    type              = "github"
    repo              = var.github_repo
    production_branch = "main"
  }
}

resource "vercel_project_domain" "app" {
  for_each = var.domains

  project_id = vercel_project.app[each.key].id
  domain     = each.value
}

resource "vercel_project_environment_variable" "app" {
  for_each = merge([
    for app, variables in local.environment : {
      for key, variable in variables :
      "${app}/${key}" => merge(variable, { app = app, key = key })
    }
  ]...)

  project_id = vercel_project.app[each.value.app].id
  key        = each.value.key
  value      = each.value.value
  target     = ["production", "preview"]
  sensitive  = false
  comment    = each.value.comment
}

resource "random_password" "session" {
  length  = 64
  special = false
}

resource "vercel_project_environment_variable" "secret" {
  for_each = local.secrets

  project_id = vercel_project.app["api"].id
  key        = each.key
  value      = local.secret[each.key]
  target     = ["production", "preview"]
  sensitive  = true
  comment    = each.value
}

# Where the API keeps the pictures: a person's photo, an event's picture
# and the home page's hero image. A public Blob store, connected to the API
# project alone, which gives it BLOB_READ_WRITE_TOKEN. The site reads a
# picture by the URL the database holds, and needs no token.
resource "vercel_blob_store" "avatars" {
  name   = "butte-bible-fellowship-avatars"
  access = "public"
}

resource "vercel_blob_project_connection" "avatars" {
  blob_store_id = vercel_blob_store.avatars.id
  project_id    = vercel_project.app["api"].id
}
