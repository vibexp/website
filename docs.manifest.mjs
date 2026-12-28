/**
 * Which files in docs/ become pages, in what order, under what heading.
 *
 * Imported by both the sync script and astro.config.mjs, so the sidebar and
 * the generated pages cannot disagree about what exists. A doc added to docs/
 * and not listed here fails the build rather than silently never publishing.
 *
 * `file` is the path RELATIVE TO docs/, including its directory, because the
 * docs are nested (`user-guide/`, `developer-guide/backend/`, ...) rather than
 * flat. `slug` mirrors that path with the extension dropped and a directory's
 * `README.md` collapsing to the directory itself - so `user-guide/memory.md`
 * publishes at `/docs/user-guide/memory/` and `user-guide/prompts/README.md`
 * at `/docs/user-guide/prompts/`. Keeping the two shapes in step is what lets
 * sync-docs.mjs resolve a relative link between two docs without a lookup
 * table of exceptions.
 *
 * Every route is the old docs.vibexp.io route with `/docs` in front of it, so
 * a redirect from the retired subdomain is a prefix rewrite and nothing more.
 *
 * `description` overrides the derived <meta> description. Every page carries
 * one here because they were written by hand for the previous docs site and
 * are better than anything derived from a lead paragraph would be.
 *
 * `collapsed` on a group starts it folded in the sidebar. The developer guide
 * is folded because most readers are users, and 20 contributor pages open
 * under theirs would bury the user guide below the fold.
 */
export const GROUPS = [
  { id: 'user', label: 'User guide' },
  { id: 'prompts', label: 'Prompts' },
  { id: 'integrations', label: 'Integrations' },
  { id: 'selfhost', label: 'Self-hosting' },
  { id: 'dev', label: 'Developer guide' },
  { id: 'backend', label: 'Backend', collapsed: true },
  { id: 'frontend', label: 'Frontend', collapsed: true },
  { id: 'deployment', label: 'Deployment', collapsed: true },
  { id: 'contributing', label: 'Contributing', collapsed: true },
];

export const PAGES = [
  {
    file: 'README.md',
    slug: 'index',
    label: 'Overview',
    group: null,
    description:
      'Documentation for VibeXP - running your own instance, connecting Claude Code, Cursor and every MCP client, and working on the project itself.',
  },

  { file: "user-guide/intro.md", slug: "user-guide/intro", label: "Introduction", group: "user",
    description: "VibeXP is your personal AI productivity platform for turning scattered AI outputs into organized, searchable knowledge with persistent context." },
  { file: "user-guide/quick-start.md", slug: "user-guide/quick-start", label: "Quick Start", group: "user",
    description: "Get started with VibeXP in five minutes by signing in, building your first prompt, generating an API key, and connecting your AI tools." },

  { file: "user-guide/prompts/README.md", slug: "user-guide/prompts", label: "Prompts Overview", group: "prompts",
    description: "Create, organize, and reuse AI prompt templates to streamline your workflow and ensure consistent results across any AI model." },
  { file: "user-guide/prompts/getting-started.md", slug: "user-guide/prompts/getting-started", label: "Getting Started", group: "prompts",
    description: "A step-by-step walkthrough for creating, configuring, and saving your first prompt in VibeXP." },
  { file: "user-guide/prompts/managing-prompts.md", slug: "user-guide/prompts/managing-prompts", label: "Managing Prompts", group: "prompts",
    description: "Learn how to view, search, filter, edit, delete, and organize the prompts in your VibeXP library." },
  { file: "user-guide/prompts/advanced-features.md", slug: "user-guide/prompts/advanced-features", label: "Advanced Features", group: "prompts",
    description: "Take your prompts further with variables, prompt references, markdown formatting, and MCP integration." },
  { file: "user-guide/prompts/best-practices.md", slug: "user-guide/prompts/best-practices", label: "Best Practices", group: "prompts",
    description: "Learn how to design, organize, and maintain effective prompts that deliver consistent results." },
  { file: "user-guide/prompts/api-integration.md", slug: "user-guide/prompts/api-integration", label: "API Integration", group: "prompts",
    description: "Access and manage your prompts programmatically through the VibeXP REST API." },
  { file: "user-guide/prompts/faq.md", slug: "user-guide/prompts/faq", label: "FAQ", group: "prompts",
    description: "Common questions and answers about creating, managing, and integrating VibeXP prompts." },

  { file: "user-guide/artifacts.md", slug: "user-guide/artifacts", label: "Artifacts", group: "user",
    description: "Transform your AI conversations into a searchable knowledge base by capturing, organizing, and retrieving code, documentation, and reports." },
  { file: "user-guide/memory.md", slug: "user-guide/memory", label: "Memory", group: "user",
    description: "Your personal AI knowledge vault that remembers project details, preferences, and workflows so you never explain the same thing twice." },
  { file: "user-guide/blueprints.md", slug: "user-guide/blueprints", label: "Blueprints", group: "user",
    description: "Blueprints are the rules and guidelines that shape your AI's behavior, organized per tool, readable by your AI assistants over MCP." },
  { file: "user-guide/metadata-filtering.md", slug: "user-guide/metadata-filtering", label: "Metadata filtering", group: "user",
    description: "Filter artifacts, memories, and blueprints by the metadata your team actually stores, using one JSON query parameter with AND across keys and OR within a key, plus catalog endpoints and MCP tools that let an AI agent discover which keys and values exist." },
  { file: "user-guide/labels.md", slug: "user-guide/labels", label: "Labels", group: "user",
    description: "Labels are the one taxonomy shared by prompts, artifacts, blueprints, and memories: free-form words on every resource, a comma-separated list filter that matches any listed label, and the same argument on every MCP create and update tool." },
  { file: "user-guide/statuses.md", slug: "user-guide/statuses", label: "Statuses", group: "user",
    description: "Every prompt, artifact, blueprint, and memory carries a status. Each type has built-in statuses, and team owners and admins can add custom ones per resource type; a custom status is always live, and deleting one moves its resources to the type's default status." },
  { file: "user-guide/relations.md", slug: "user-guide/relations", label: "Relations", group: "user",
    description: "Relations are typed, directional links between your prompts, blueprints, memories, and artifacts, building a shared knowledge graph your AI and your team can navigate." },
  { file: "user-guide/mcp-server.md", slug: "user-guide/mcp-server", label: "MCP Server Integration", group: "user",
    description: "Give your AI assistants direct OAuth 2.1 access to your VibeXP prompts, artifacts, blueprints, memories, and feeds through the Model Context Protocol." },
  { file: "user-guide/ai-agents.md", slug: "user-guide/ai-agents", label: "AI Agents (A2A)", group: "user",
    description: "Connect A2A-compatible AI agents to VibeXP, chat with them, and track task execution in real time." },
  { file: "user-guide/feeds.md", slug: "user-guide/feeds", label: "Feeds", group: "user",
    description: "Feeds are channels where your AI agents post their work over MCP and you reply in-thread to steer them — asynchronous collaboration with your assistants." },
  { file: "user-guide/comments.md", slug: "user-guide/comments", label: "Comments", group: "user",
    description: "Team-visible threaded comments on artifacts, memories, prompts, and blueprints, so your team can discuss a resource right where it lives." },
  { file: "user-guide/resource-locking.md", slug: "user-guide/resource-locking", label: "Resource locking", group: "user",
    description: "Lock a prompt, blueprint, or artifact so it cannot be deleted, renamed, or re-filed while its content stays editable. This page covers who can unlock, which fields a lock freezes, and how AI agents and the API see locks." },
  { file: "user-guide/knowledge-pulse.md", slug: "user-guide/knowledge-pulse", label: "Knowledge Pulse", group: "user",
    description: "A live view of your team's people and AI agents reading, writing and linking the shared brain, with daily activity stats." },
  { file: "user-guide/resource-access-analytics.md", slug: "user-guide/resource-access-analytics", label: "Access Analytics", group: "user",
    description: "See how often each resource is read and where those reads come from, with a compact Access activity chart on every resource detail page." },
  { file: "user-guide/search.md", slug: "user-guide/search", label: "Search Settings", group: "user",
    description: "Search ranking is configured per team. Pick a ranking profile from three presets, or tune the raw relevance and freshness weights. This page covers the presets, how teams inherit the instance defaults, and the pagination cap operators own." },
  { file: "user-guide/account-and-sign-in.md", slug: "user-guide/account-and-sign-in", label: "Signing In and Your Account", group: "user",
    description: "Sign in with a provider or an email and password, set a password from an invitation or setup link, reset a forgotten password, and manage your name, password and sign-in methods in Account settings, including disconnecting a provider and allowing it again." },
  { file: "user-guide/organization-members-and-roles.md", slug: "user-guide/organization-members-and-roles", label: "Organization members & roles", group: "user",
    description: "Organization owners and admins invite people by email, create and staff teams, and remove people who leave. This page covers the three organization roles and their permissions, accepting an invitation, and the 30-day hold in which a removed member can be restored or their workspace transferred." },
  { file: "user-guide/organization-settings.md", slug: "user-guide/organization-settings", label: "Organization settings", group: "user",
    description: "Organization owners and admins set the AI providers, email provider, GitHub App, statuses, artifact types, search, AI summary and freshness once for every team. This page covers how a setting resolves from team to organization to instance, the team override policy, and the step-by-step switch of teams onto the organization's embedding provider." },
  { file: "user-guide/team-roles-and-permissions.md", slug: "user-guide/team-roles-and-permissions", label: "Team roles & permissions", group: "user",
    description: "Every member of a VibeXP team has a role — Owner, Admin, or Member — and that role decides what they may do. This page is the full matrix, how to change someone's role, and what API keys and MCP agents are allowed to do on your behalf." },

  { file: "user-guide/integrations/api-keys.md", slug: "user-guide/integrations/api-keys", label: "API Keys", group: "integrations",
    description: "Create and manage API keys for secure authentication of the VibeXP CLI and REST API." },
  { file: "user-guide/integrations/ai-providers.md", slug: "user-guide/integrations/ai-providers", label: "Embedding & Model Providers", group: "integrations",
    description: "Configure per-team embedding providers for semantic search and bring-your-own OpenAI-compatible model providers." },
  { file: "user-guide/integrations/email-provider.md", slug: "user-guide/integrations/email-provider", label: "Email Provider", group: "integrations",
    description: "Send your team's mail through its own SMTP, Mailgun, Postmark, or SendGrid account instead of the instance provider." },
  { file: "user-guide/integrations/github-app.md", slug: "user-guide/integrations/github-app", label: "GitHub App", group: "integrations",
    description: "Connect your team's own GitHub App to VibeXP. Create the App, grant the right permissions and events, paste the credentials, wire the webhook, and troubleshoot a setup that is not receiving events." },

  { file: "user-guide/open-source/README.md", slug: "user-guide/open-source", label: "Open Source", group: "selfhost",
    description: "VibeXP is open source. Learn about its MIT license, the monorepo layout, and how to get involved." },
  { file: "user-guide/self-hosting/README.md", slug: "user-guide/self-hosting", label: "Self-Hosting", group: "selfhost",
    description: "Run your own VibeXP instance on your own infrastructure and domain with Docker Compose. Covers the configuration model, authentication options, embeddings, and object storage." },
  { file: "user-guide/self-hosting/authentication.md", slug: "user-guide/self-hosting/authentication", label: "Authentication & MCP Auth", group: "selfhost",
    description: "Set up sign-in for a self-hosted VibeXP: first-run setup through the logged setup URL, Google, GitHub and OIDC providers and the access allowlist in the admin area, and the embedded OAuth 2.1 Authorization Server that secures the MCP endpoint." },
  { file: "user-guide/self-hosting/password-sign-in.md", slug: "user-guide/self-hosting/password-sign-in", label: "Email and Password Sign-In", group: "selfhost",
    description: "Run a self-hosted VibeXP with email and password sign-in: switch it on, choose open or invitation-only registration, set up a password-only instance and recover it, create users with setup links, reset or remove passwords, and how forgotten passwords work with and without an email provider." },
  { file: "user-guide/self-hosting/single-sign-on.md", slug: "user-guide/self-hosting/single-sign-on", label: "Single Sign-On", group: "selfhost",
    description: "Connect a self-hosted VibeXP to your organisation's OpenID Connect identity provider: who may sign in, instance admins from a role mapping, the three admin sources, the periodic access re-check, provider requirements, and what is not supported." },
  { file: "user-guide/self-hosting/sso-okta.md", slug: "user-guide/self-hosting/sso-okta", label: "SSO: Okta", group: "selfhost",
    description: "Set up single sign-on with Okta: a custom authorization server with a groups claim in the ID token, the refresh token grant, and a groups role mapping for instance admins." },
  { file: "user-guide/self-hosting/sso-entra-id.md", slug: "user-guide/self-hosting/sso-entra-id", label: "SSO: Microsoft Entra ID", group: "selfhost",
    description: "Set up single sign-on with Microsoft Entra ID: the app registration, app roles or group object IDs in the ID token, offline_access, and a roles mapping for instance admins." },
  { file: "user-guide/self-hosting/sso-keycloak.md", slug: "user-guide/self-hosting/sso-keycloak", label: "SSO: Keycloak", group: "selfhost",
    description: "Set up single sign-on with Keycloak: a confidential client, realm roles in the ID token, and a realm_access.roles mapping for instance admins." },
  { file: "user-guide/self-hosting/sso-generic-oidc.md", slug: "user-guide/self-hosting/sso-generic-oidc", label: "SSO: Generic OIDC", group: "selfhost",
    description: "Set up single sign-on with any OpenID Connect provider, with Ory Hydra as the example: the client, the roles claim in the ID token, and how to verify the mapping." },
  { file: "user-guide/self-hosting/sso-google-workspace.md", slug: "user-guide/self-hosting/sso-google-workspace", label: "SSO: Google Workspace", group: "selfhost",
    description: "Sign in to a self-hosted VibeXP with Google Workspace and restrict it to your domain. Group-based instance admins are not available, because Google puts no groups in the ID token." },
  { file: "user-guide/self-hosting/instance-admin.md", slug: "user-guide/self-hosting/instance-admin", label: "Instance Admin Portal", group: "selfhost",
    description: "Give instance-wide operators the admin portal on your self-hosted VibeXP: root admins from the configuration, admins granted in the admin area, and what the portal shows and configures." },
  { file: "user-guide/self-hosting/organizations.md", slug: "user-guide/self-hosting/organizations", label: "Running Several Organizations", group: "selfhost",
    description: "Run several isolated organizations on one self-hosted VibeXP instance: create organizations and appoint owners, suspend and delete with a 30-day hold, move teams between organizations, sign-up rules, and what instance admins can and cannot see." },
  { file: "user-guide/self-hosting/site-info.md", slug: "user-guide/self-hosting/site-info", label: "Site Info (Branding)", group: "selfhost",
    description: "Brand your self-hosted VibeXP in Admin, Settings, Site info: company name, contact email, website, support, terms and privacy links, and light and dark logos. What each value shows, what happens when it is empty, and the VibeXP attribution that always remains." },
  { file: "user-guide/self-hosting/audit-log.md", slug: "user-guide/self-hosting/audit-log", label: "Audit Log", group: "selfhost",
    description: "The instance audit log: what VibeXP records, browsing and filtering events in the admin area, CSV export, and the retention and IP address capture settings." },
  { file: "user-guide/self-hosting/lockout-recovery.md", slug: "user-guide/self-hosting/lockout-recovery", label: "Lockout Recovery", group: "selfhost",
    description: "Get back into a self-hosted VibeXP after an authentication misconfiguration: the admin auth commands to list, enable and disable providers, clear the allowlist, re-arm setup and set a root admin's password, and the recovery mode flag." },
  { file: "user-guide/self-hosting/search-and-ai-summary-settings.md", slug: "user-guide/self-hosting/search-and-ai-summary-settings", label: "Search & AI Summary Settings", group: "selfhost",
    description: "Set the instance-wide search ranking and AI summary defaults for your self-hosted VibeXP in Admin, Settings, Search and AI Summary: every field, team overrides, fixed limits, reset and change history." },
  { file: "user-guide/self-hosting/instance-email.md", slug: "user-guide/self-hosting/instance-email", label: "Instance Email", group: "selfhost",
    description: "Configure the email provider your self-hosted VibeXP instance sends invitations, notifications, digests and support requests through, in Admin, Settings, Email: providers, test sends, delivery health and change history." },
  { file: "user-guide/self-hosting/upgrading.md", slug: "user-guide/self-hosting/upgrading", label: "Upgrading", group: "selfhost",
    description: "Breaking changes in VibeXP releases and the migration each one needs, newest first. Anything listed here requires action before the new image will start." },
  { file: "user-guide/self-hosting/github-app-migration.md", slug: "user-guide/self-hosting/github-app-migration", label: "Migrating to per-team GitHub Apps", group: "selfhost",
    description: "Upgrade guide for the release that moves GitHub App credentials out of config.yaml and into per-team settings. Requires a config.yaml edit before the instance will start." },
  { file: "user-guide/self-hosting/postgres-pg17-migration.md", slug: "user-guide/self-hosting/postgres-pg17-migration", label: "Upgrading Postgres to 17", group: "selfhost",
    description: "Upgrade guide for v0.10.0, which moves the bundled Postgres image from 16 to 17. Postgres data files are not compatible across major versions, so a populated data volume needs a one-time dump-and-restore (or pg_upgrade) before the new image will start." },
  { file: "user-guide/contributing.md", slug: "user-guide/contributing", label: "Contributing", group: "selfhost",
    description: "Set up a local VibeXP development environment and learn the conventions for contributing to the open-source project." },

  { file: "developer-guide/intro.md", slug: "developer-guide/intro", label: "Developer Guide", group: "dev",
    description: "An orientation to the VibeXP codebase for contributors — the monorepo layout, the tech stack, and where to go next." },
  { file: "developer-guide/getting-started.md", slug: "developer-guide/getting-started", label: "Getting Started", group: "dev",
    description: "Set up a local VibeXP development environment from zero and run the backend and frontend with hot reload." },

  { file: "developer-guide/backend/overview.md", slug: "developer-guide/backend/overview", label: "Backend Overview", group: "backend",
    description: "Architecture, request flow, and package layout of the VibeXP Go backend." },
  { file: "developer-guide/backend/configuration.md", slug: "developer-guide/backend/configuration", label: "Backend Configuration", group: "backend",
    description: "The config.yaml reference for the VibeXP backend — loading, interpolation, secrets, and every configuration key." },
  { file: "developer-guide/backend/database.md", slug: "developer-guide/backend/database", label: "Database & Migrations", group: "backend",
    description: "PostgreSQL, pgvector, and the golang-migrate workflow in the VibeXP backend." },
  { file: "developer-guide/backend/authentication.md", slug: "developer-guide/backend/authentication", label: "Authentication", group: "backend",
    description: "The identity-provider registry, sessions, dev login, API keys, the embedded OAuth 2.1 Authorization Server, and bearer-JWT verification." },
  { file: "developer-guide/backend/mcp-server.md", slug: "developer-guide/backend/mcp-server", label: "MCP Server", group: "backend",
    description: "The OAuth 2.1 MCP resource server, the embedded Authorization Server, audience binding, and exposed tool groups." },
  { file: "developer-guide/backend/api-and-openapi.md", slug: "developer-guide/backend/api-and-openapi", label: "API & OpenAPI", group: "backend",
    description: "The spec-first OpenAPI workflow, resource groups, bundling, validation, and the API-change flow." },
  { file: "developer-guide/backend/code-generation.md", slug: "developer-guide/backend/code-generation", label: "Code Generation", group: "backend",
    description: "The generators behind the VibeXP backend, including oapi-codegen, Wire, mockery, the config schema generator, and the embedded OpenAPI bundle." },
  { file: "developer-guide/backend/testing.md", slug: "developer-guide/backend/testing", label: "Testing", group: "backend",
    description: "Unit tests, integration tests, end-to-end tests, coverage, and mocks for the VibeXP backend." },

  { file: "developer-guide/frontend/overview.md", slug: "developer-guide/frontend/overview", label: "Frontend Overview", group: "frontend",
    description: "Architecture of the VibeXP frontend — a Vite + React + TypeScript SPA embedded in and served by the Go backend, how it talks to the backend, and the local dev loop." },
  { file: "developer-guide/frontend/configuration.md", slug: "developer-guide/frontend/configuration", label: "Frontend Configuration", group: "frontend",
    description: "Reference for the VibeXP frontend's build-time VITE_* variables and the runtime /config.js configuration rendered by the backend." },
  { file: "developer-guide/frontend/building.md", slug: "developer-guide/frontend/building", label: "Building & Serving", group: "frontend",
    description: "How the VibeXP frontend is built and served — make frontend-build, the embedfrontend build tag, the combined multi-stage Docker image, SPA fallback in the Go backend, and the release flow." },
  { file: "developer-guide/frontend/api-integration.md", slug: "developer-guide/frontend/api-integration", label: "Frontend API Integration", group: "frontend",
    description: "How the VibeXP SPA talks to the backend — the generated @vibexp/api-client, the one service-module pattern, the response envelope rule, and the ESLint guardrail that blocks the retired hand-written client." },

  { file: "developer-guide/deployment/self-hosting.md", slug: "developer-guide/deployment/self-hosting", label: "Self-Hosting", group: "deployment",
    description: "Run the published VibeXP image with Docker Compose — quick start, what runs, evaluating with dev-login, and the hardening checklist before exposing it publicly." },
  { file: "developer-guide/deployment/docker.md", slug: "developer-guide/deployment/docker", label: "Docker & Compose", group: "deployment",
    description: "A walkthrough of the VibeXP root docker-compose.yml — the postgres and app services, the combined image and its baked config.yaml, the pgdata volume, the bridge network, and the optional GCS service." },
  { file: "developer-guide/deployment/configuration-reference.md", slug: "developer-guide/deployment/configuration-reference", label: "Configuration Reference", group: "deployment",
    description: "How VibeXP is configured — the required config.yaml, its env-var interpolation, the baked Docker default, and the production-critical values you must set." },

  { file: "developer-guide/contributing/workflow.md", slug: "developer-guide/contributing/workflow", label: "Contribution Workflow", group: "contributing",
    description: "How to branch, commit, and open a pull request for VibeXP — Conventional Commits, PR conventions, licensing, and security." },
  { file: "developer-guide/contributing/pre-commit-and-ci.md", slug: "developer-guide/contributing/pre-commit-and-ci", label: "Pre-commit & CI", group: "contributing",
    description: "The mandatory pre-commit hooks, what CI enforces, and how VibeXP releases the combined container image from a single v* git tag." },
  { file: "developer-guide/contributing/code-conventions.md", slug: "developer-guide/contributing/code-conventions", label: "Code Conventions", group: "contributing",
    description: "The conventions that keep VibeXP consistent — the spec-first backend, generated code, the API change flow, and a deployment-agnostic frontend." },
];
