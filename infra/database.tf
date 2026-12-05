resource "postgresql_role" "group" {
  for_each = toset(["web", "admin"])

  name  = each.key
  login = false
}

resource "random_password" "api" {
  length  = 32
  special = false
}

# The API's login user: a member of both groups, which it takes one at a
# time with SET ROLE. It inherits neither, so a connection that has taken
# no role can read and write nothing.
resource "postgresql_role" "api" {
  name     = "bbf_api"
  login    = true
  inherit  = false
  password = random_password.api.result
  roles    = [for group in postgresql_role.group : group.name]
}

locals {
  # The direct host, not the pooler: the API takes its role with SET ROLE
  # on each connection, and Neon's pooler (PgBouncer, in transaction mode)
  # keeps no session state from one transaction to the next.
  database_url = "postgres://${postgresql_role.api.name}:${urlencode(random_password.api.result)}@${neon_project.bbf.database_host}/${neon_project.bbf.database_name}?sslmode=require"
}
