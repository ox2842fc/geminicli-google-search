import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

const server = new Server(
  {
    name: "gemini-search-mcp",
    version: "1.0.0",
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

/**
 * Tool definition for gemini_search
 */
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: "gemini_search",
        description: "Search Google using gemini-cli",
        inputSchema: {
          type: "object",
          properties: {
            query: {
              type: "string",
              description: "The search query",
            },
          },
          required: ["query"],
        },
      },
    ],
  };
});

/**
 * Handler for gemini_search tool
 */
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  if (request.params.name !== "gemini_search") {
    throw new Error(`Tool not found: ${request.params.name}`);
  }

  const query = request.params.arguments?.query as string;
  if (!query) {
    throw new Error("Missing query argument");
  }

  // Construct the prompt to force Google search behavior.
  // NOTE: This uses string interpolation which carries a prompt-injection risk if the 
  // underlying model is instructed to ignore previous instructions.
  const prompt = `use google search: ${query}`;

  try {
    // Invoke gemini-cli via execFile with a 60-second timeout.
    // The -y flag auto-confirms prompts. 
    // We use execFile for better argument handling than exec.
    const { stdout } = await execFileAsync("gemini", ["-p", prompt, "-y"], {
      timeout: 60000,
    });

    return {
      content: [
        {
          type: "text",
          text: stdout.trim(),
        },
      ],
    };
  } catch (error: any) {
    let errorMessage: string;

    if (error.code === "ENOENT") {
      errorMessage =
        "The 'gemini' CLI was not found on the system PATH. Please ensure it is installed and available.";
    } else if (error.killed || error.signal === "SIGTERM") {
      errorMessage = "The gemini-cli process timed out after 60 seconds.";
    } else {
      // We surface stderr only if it's brief, otherwise fallback to generic error.
      const stderr = error.stderr?.trim();
      errorMessage = stderr && stderr.length < 500 
        ? `Error executing gemini-cli: ${stderr}`
        : `Error executing gemini-cli (code ${error.code ?? "unknown"})`;
    }

    return {
      content: [
        {
          type: "text",
          text: errorMessage,
        },
      ],
      isError: true,
    };
  }
});

/**
 * Start the server using stdio transport
 */
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("Gemini Search MCP server running on stdio");
}

main().catch((error) => {
  console.error("Server error:", error);
  process.exit(1);
});
