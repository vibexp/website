# Embedding & Model Providers

VibeXP uses two kinds of AI endpoint:

- **Embedding providers** power semantic search across prompts, artifacts,
  blueprints, and memories.
- **Model providers** register OpenAI-compatible LLM endpoints, for example for
  the AI summary.

Both are set once for the whole organization, in **Organization → Settings**,
and every team inherits them. Teams can no longer add or edit model providers,
embedding providers, or AI summary settings; any team-level model providers or
AI summary profiles created before v0.26.0 are **legacy and read-only** until
the organization copies what to keep and switches over. See
[Organization settings](../organization-settings.md).

Providers are managed entirely in the app and store API keys encrypted. Nothing
is configured through server environment variables.

:::caution[Organization Owner or Admin, and a publicly routable URL]
Adding or editing an organization's provider needs the organization **Owner**
or **Admin** role (`org.settings.update`). Team Owners and Admins can only
remove legacy team providers on the team's read-only page.
The base URL must be publicly routable: VibeXP rejects loopback, private, and
link-local addresses (including cloud metadata endpoints like `169.254.169.254`)
with `destination_not_allowed`, and the check applies to the stored provider,
not just the initial connectivity test. Local development against `localhost` is
exempt.

Self-hosting the endpoint on your own private network (Ollama, TEI, vLLM on a
Docker subnet)? An operator can declare that range in `OUTBOUND_ALLOWED_CIDRS`
so the guard allows it. See
[Self-Hosting](../self-hosting/README.md#search-and-embeddings).
:::

## Embedding providers

An embedding provider is any OpenAI-compatible `/v1/embeddings` endpoint:
OpenAI, Ollama, LocalAI, vLLM, HuggingFace TEI, and similar.

### Adding a provider

Teams can no longer add, edit or delete embedding providers. An organization
owner or admin sets the organization's one provider:

1. Open **Organization** → **Settings** → **Embedding Provider**
2. Fill in:

| Field | Default | Purpose |
| --- | --- | --- |
| Base URL, API key, provider type | _(required)_ | The endpoint to call. The key is stored encrypted. |
| Model | _(required)_ | The embedding model id. Tagged on every vector and used as the search filter. |
| Chunk size | 1000 | How much text goes into each embedding chunk. |
| Chunk overlap | 200 | Overlap between chunks (must be smaller than the chunk size). |
| Concurrency | 1 | Max concurrent embedding requests sent to this provider. |
| Batch size | 32 | Chunks per embedding request, 1 to 32. Lower it for slow or CPU-only providers. |
| Request timeout (seconds) | 30 | Time allowed per embedding request, 5 to 300. Raise it for slow or CPU-only providers. |
| Query / document prefix | _(empty)_ | Optional instruction prefixes for asymmetric models (mxbai, BGE, E5). |

3. Save. The provider is **validated on save**: VibeXP calls the endpoint and
   requires **1024-dimension** vectors. The vector width is fixed and not
   configurable, so pick a model that outputs (or can be asked for) 1024
   dimensions.

Teams without content, and teams created later, use the provider at once.
Teams that already have content are moved onto it with the
[embedding switch-over](../organization-settings.md#the-embedding-switch-over),
which embeds their content again while search keeps working.

A team that had its own embedding provider before v0.23.0 keeps using it,
read-only, until it is switched over.

### Coverage, reprocess, and clear

A team's **Embedding Providers** page shows **coverage cards**: how much of the team's
content is embedded, pending, or failed. Two actions are available:

- **Reprocess pending**: re-enqueue anything not yet embedded.
- **Clear all embeddings**: delete every stored vector for the team. Content
  is untouched; embeddings are rebuilt on the next processing pass.

:::caution[Changing the model puts teams back on keyword search]
Choosing another model for the organization's provider, or deleting it, puts
every team with content back on keyword search until the switch-over has
embedded it with the new model. Editing only chunk sizing, concurrency,
batch size, request timeout or prefixes keeps the existing embeddings. The new
values apply to content embedded from then on.
:::

### Without a provider

Everything still works: content saves normally and search falls back to
keyword (full-text) mode, which includes typo tolerance. Only semantic search
is unavailable.

## Model providers

Model providers register OpenAI-compatible LLM endpoints under
**Organization** → **Settings** → **Model Providers**.

1. Open **Organization** → **Settings** → **Model Providers**
2. Add the endpoint URL, API key, and model details
3. Save. The provider's connectivity is **validated on save**.

API keys are stored encrypted and can be updated or removed anytime. A stored
key is used only for the endpoint it was entered for: changing the base URL or
the provider type requires the key again.

A team's **Settings** → **Integration** → **Model Providers** page is read-only:
it lists the organization's providers (marked as inherited, without their URL
or key) and any legacy team providers from before v0.26.0 (which team admins
can delete, but not add or edit). The organization's first provider becomes its
default.

## AI Summary

With a model provider in place, search can summarize its top results with it.
An organization owner or admin configures the profile under
**Organization** → **Settings** → **AI Summary**.

| Field | What it does | Allowed |
| --- | --- | --- |
| **Enable AI Summary** | Summarize the top search results with the organization's model. | on / off |
| **Provider** | Which model provider writes the summary: **Organization default** or a specific one. | any of the organization's model providers |
| **Style** | How detailed the summary is. | Concise, Balanced, Detailed |
| **Results to read** | How many top-ranked results the summary reads. | 1–10 |
| **Response length (tokens)** | Upper bound on how much the summary may write. | 1–32768 |

Changing them needs the organization **Owner** or **Admin** role (`org.settings.update`).

An organization either has its own complete AI summary profile or inherits the
instance defaults:

- **Using instance defaults**: the organization has saved nothing, so its teams
  use the defaults the operator set and follow along when they change.
- **Customized**: the organization's saved values apply to every team.
  **Reset to defaults** drops the organization's profile so its teams inherit
  the instance defaults again.

A team's **AI Summary** card is read-only. If a team still has a legacy profile
from before v0.26.0, it stays in effect until the organization switches AI
summary over (and a team admin can still reset it to stop using it).

The limits of 10 results and 32768 tokens are fixed. Since v0.15.0 they are the
same for every team and no instance setting narrows them. An operator still
sets how much text of each result a summary reads and how long the server waits
for the model, and those apply to every team: see
[Search & AI Summary Settings](../self-hosting/search-and-ai-summary-settings.md).

## API access

Both provider types have team-scoped REST endpoints:

```bash
# Embedding providers (read-only since v0.24.0: the organization sets them)
GET        /api/v1/{team_id}/settings/embedding-providers
GET        /api/v1/{team_id}/settings/embedding-providers/{id}
GET        /api/v1/{team_id}/settings/embedding-providers/coverage
POST       /api/v1/{team_id}/settings/embedding-providers/{id}/reprocess
DELETE     /api/v1/{team_id}/settings/embedding-providers/embeddings

# Model providers (read-only on teams since v0.26.0; writes return 403, DELETE cleans up legacy entries)
GET        /api/v1/{team_id}/settings/model-providers
GET|DELETE /api/v1/{team_id}/settings/model-providers/{id}

# AI summary settings (read-only on teams since v0.26.0; PUT returns 403, DELETE resets legacy profile)
GET|DELETE /api/v1/{team_id}/settings/ai-summary
```

The organization's providers have their own endpoints under
`/api/v1/organizations/{organization_id}/settings/`; see
[Organization settings](../organization-settings.md#api).

In the AI summary settings response, `max_top_n` and
`max_output_tokens_ceiling` are deprecated: since v0.15.0 they always report
the fixed limits, 10 and 32768.

See [API Keys](api-keys.md) for authentication.

## Related

- [Memory](../memory.md) and [Artifacts](../artifacts.md) explain
  how semantic search is used day to day.
- Self-hosters: see
  [Self-Hosting → Search and embeddings](../self-hosting/README.md#search-and-embeddings).
