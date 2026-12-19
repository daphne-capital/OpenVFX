# Install OpenVFX

Choose one connection per client. Try asking for “a blue lightning strike seen from above.”

## Claude Code

```sh
claude plugin marketplace add https://raw.githubusercontent.com/open-era/OpenVFX/main/plugins/marketplace.json
claude plugin install openvfx@openvfx
```

In `/plugin`, open **Marketplaces**, select **openvfx**, and enable auto-update.
For just the tools without the skill, use this instead:

```sh
claude mcp add --transport http openvfx https://openvfx.ai/mcp
```

## Codex

```sh
codex plugin marketplace add open-era/OpenVFX --ref main --sparse .agents/plugins --sparse plugins/codex
codex plugin add openvfx@openvfx
```

Start a new session to use the skill and tools.

## Gemini CLI

```sh
gemini extensions install https://github.com/open-era/OpenVFX --auto-update
```

## Cursor

[Install in Cursor](https://cursor.com/en/install-mcp?name=openvfx&config=eyJ1cmwiOiJodHRwczovL29wZW52ZnguYWkvbWNwIn0%3D) or merge this into `.cursor/mcp.json`:

```json
{ "mcpServers": { "openvfx": { "url": "https://openvfx.ai/mcp" } } }
```

## VS Code

[Install in VS Code](vscode:mcp/install?%7B%22name%22%3A%22openvfx%22%2C%22type%22%3A%22http%22%2C%22url%22%3A%22https%3A%2F%2Fopenvfx.ai%2Fmcp%22%7D) or merge this into `.vscode/mcp.json`:

```json
{ "servers": { "openvfx": { "type": "http", "url": "https://openvfx.ai/mcp" } } }
```

## Any other MCP client

Add `https://openvfx.ai/mcp` as a Streamable HTTP server. No sign-in is required.
Use `find_effects` for descriptions and `get_effect` for one effect’s parameters, parts and variants.

## npx openvfx

With Node.js 22.18.0 or later, list the closest effects with ready-to-paste code:

```sh
npx openvfx find "blue lightning strike" --code
```

## HTTP API

```sh
curl 'https://openvfx.ai/api/search?q=blue%20lightning'
```

Repeat `q` for multiple effects. Append `&format=code` for play lines or `&format=html` for a page instead of JSON.

## What updates by itself

| Component | Updates |
| --- | --- |
| Hosted MCP, API and CLI search | New effects appear as the live registry changes. |
| Claude Code plugin | Tracks marketplace commits with auto-update enabled. |
| Codex plugin | Refresh the marketplace and update the plugin manually. |
| Gemini extension | Auto-updates with the flag above. |
| npm CLI | Use `npx openvfx@latest` to request the latest release. |
| Source copied into your game | Stays pinned until you run `npx openvfx update`. |
