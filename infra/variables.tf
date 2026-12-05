variable "vercel_team" {
  description = "The Vercel team that owns the projects: its slug or id."
  type        = string
  default     = "team_IGESQAufr4GQERuqVBoSAc0o"
}

variable "github_repo" {
  description = "The GitHub repository Vercel deploys from, as owner/name."
  type        = string
  default     = "zoobzio/butte-bible-fellowship"
}

variable "neon_region" {
  description = "The Neon region. Vercel Functions default to iad1 (us-east-1), so the database sits beside them."
  type        = string
  default     = "aws-us-east-1"
}

variable "neon_org_id" {
  description = "The Neon organization that owns the project. Null for a personal account."
  type        = string
  default     = null
}

variable "domains" {
  description = "The custom domain of an app, by web, admin or api, with no scheme. An app left out is reached at the domain Vercel gives its project: <project>.vercel.app."
  type        = map(string)
  default     = {}

  validation {
    condition     = alltrue([for key in keys(var.domains) : contains(["web", "admin", "api"], key)])
    error_message = "The apps are web, admin and api."
  }
}

variable "google_client_id" {
  description = "The id of the Google Cloud OAuth client the admin signs in through. Its redirect URIs must list <the admin's origin>/api/auth/callback."
  type        = string
}

variable "google_client_secret" {
  description = "The secret of the same OAuth client."
  type        = string
  sensitive   = true
}
