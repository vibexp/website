# Knowledge Pulse

The **Knowledge Pulse** page is a live view of your team's shared brain: people
and AI agents reading, writing and linking memories, artifacts, prompts and
blueprints as it happens. It shows the read, work and write-back loop at work.
Added in v0.19.0.

## Open it

Open the **Dashboard** and press **Knowledge Pulse** in the page header, or go
to `/pulse`. The button appears once the workspace has content and a team is
selected.

The page shows the **current team**. Switching team reloads it. There is no
project filter. Any member of the team can open it.

## Play, pause and full screen

The page opens **paused**. It loads the current state once, then streams new
activity only while it plays.

| Control | What it does |
| --- | --- |
| **Play / Pause** | Starts or stops live updates. The **Space** key does the same. |
| Refresh interval | How often new activity is fetched: **10s** (default), **20s** or **30s**. |
| **Full screen** | TV mode, for a wall screen. Hides the stat tiles and **Most touched**. |

The status beside the controls reads **Live · every Ns**, **Paused**,
**Paused while the tab is hidden** (polling stops in a background tab), or
**Connection problem, retrying**.

Add `?autoplay=1` to the URL (`/pulse?autoplay=1`) to start playing on load,
for example on a dashboard screen.

## The knowledge ring

The ring is the centre of the page.

- **Inner ring**: one dot per resource, grouped into labelled arcs by type
  (memories, artifacts, prompts, blueprints) with a count per arc. A dot grows
  with the number of [relations](relations.md) it has.
- **Curves through the middle**: the relations between resources on the ring.
- **Outer ring**: the people and agents active in the last 24 hours. Agents are
  rounded squares, people are circles.
- **Centre**: the number of items and links on the ring.

Each live event lights the resource in the event's colour and draws a beam from
the actor to it: **Read** (blue), **Write** (amber) or **Link** (green). A link
lights both ends.

Hover a dot to see its title, type, link count and last activity. Click it, or
press **Enter**, to open the resource.

The ring holds at most **150** resources, chosen from the most linked and the
most recently active. When some are left out, the page says so ("Showing the
150 most connected and active of N"). A resource with no relations and no
activity in the last 24 hours is not shown until it is used. New feed posts join
the ring in an arc of their own while the page is open.

## Live activity, stats and most touched

**Live activity** lists the latest events (up to 60), such as "Claude Code read
*Deploy checklist* via MCP" or "Ana linked *A* to *B*". A row says how the
resource was reached (MCP, CLI, the web or the API) or, for a link, the relation
type. Feed posts appear here too.

The **stat tiles** count activity for the team since **00:00 UTC** today:

| Tile | Counts |
| --- | --- |
| **Reads today** | Resources fetched, the same reads as [Access Analytics](resource-access-analytics.md#what-counts-as-an-access). |
| **Writes today** | Resources created or updated. |
| **New links today** | Relations recorded. |
| **Compounding score** | New links, plus `supersedes` links counted again, plus updates to resources that already have a relation. |

Each tile also shows what was added since you opened the page, with a
sparkline.

**Most touched** lists the 8 resources with the most events since you opened
the page, plus the last 15 minutes before that.

## Who is shown as the actor

- Activity in the web app is shown as the **person**.
- Activity through MCP, the CLI or the API is shown as the **AI tool** when it
  is known (for example Claude Code, Cursor, Codex, GitHub Copilot or the VibeXP
  CLI), otherwise by the API key name or the channel ("MCP client",
  "API client"). One tool used by several people is one actor.
- A relation created by an AI tool is shown as **AI agent**.
- A feed post is shown under the name the AI tool gave itself.

## API

The page polls `GET /api/v1/{team_id}/knowledge-pulse`, open to any team member
(API key or session):

| Query parameter | Meaning |
| --- | --- |
| `since` | RFC 3339 cursor: return only newer events. Without it, the last 15 minutes are returned together with the ring snapshot. |
| `limit` | Maximum events, default 200, capped at 500. |
| `snapshot` | With `since`, also return the ring snapshot. |

There is no MCP tool and no configuration for the page.
