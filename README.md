# Gemini CLI Google Search MCP Server

This project is a Model Context Protocol (MCP) server that wraps the `gemini-cli` to provide real-time Google Search capabilities to MCP-compatible hosts.

## How It Works

The server acts as a bridge between an MCP host and the `gemini` command-line tool. It exposes a tool named `gemini_search` which:
1. Receives a search query.
2. Prepends the prefix `use google search: ` to the query to trigger the CLI's search functionality.
3. Executes `gemini -p "use google search: <query>" -y`.
4. Returns the resulting Markdown output to the host.

## Prerequisites

- **Node.js**: >= 18.0.0.
- **gemini-cli**: Must be installed and accessible via `gemini` in your system's `PATH`.
- **Authentication**: You must be logged in/authenticated with the `gemini` CLI.

## Installation & Build

1. Clone the repository:
   ```bash
   git clone <repository-url>
   cd geminicli-google-search
   ```

2. Install dependencies (automatically builds the project via `prepare` script):
   ```bash
   npm install
   ```

3. Manual build (if needed):
   ```bash
   npm run build
   ```

## MCP Host Configuration

To integrate this server, add it to your host configuration (e.g., `claude_desktop_config.json` or `opencode.json`).

```json
{
  "mcpServers": {
    "gemini-search": {
      "command": "node",
      "args": ["/absolute/path/to/geminicli-google-search/build/index.js"]
    }
  }
}
```

*Note: Replace `/absolute/path/to/geminicli-google-search` with the actual path on your machine.*

## Tool Reference

### `gemini_search`
Executes a Google Search via `gemini-cli`.

- **Arguments**:
  - `query` (string, required): The topic or question to search for.
- **Behavior**:
  - The server wraps the query with `use google search ` to ensure the CLI uses its search tool.
  - Results are returned as Markdown text.

## Timeout & Error Handling

- **60-Second Timeout**: If the `gemini` command does not complete within 60 seconds, the tool returns a timeout error.
- **Binary Check**: If the `gemini` binary is missing from the `PATH`, an `ENOENT` error is reported to the host.
- **Execution Errors**: If the command fails, the server provides a sanitized error message including the exit code. Brief error details from `stderr` are included for debugging.

## Security & Trust Boundaries

- **Prompt Injection**: The server wraps user input in a template (`use google search: <query>`). While this guides the `gemini-cli`, a sufficiently complex query could attempt to "break out" of the search context. Use this tool with trusted inputs or in environments where the calling model is instructed to maintain strict tool-use boundaries.
- **Credential Safety**: This server does not handle or store Google credentials. It relies entirely on the local authentication state of the `gemini` CLI. Ensure your local environment is secure.
- **Standard Error (stderr)**: Error messages returned by the tool are sanitized to prevent leaking sensitive system paths or environment variables that might be present in large stderr dumps.

## License

This project is licensed under the ISC License. See the [LICENSE](./LICENSE) file for details.

## Example Usage Prompts

LLMs can be instructed to use this tool with prompts such as:
- "Check the current weather in New York using `gemini_search`."
- "Use `gemini_search` to find the latest news about SpaceX."
- "What was the final score of the last Golden State Warriors game? Use `gemini_search`."
