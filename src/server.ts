import * as fs from 'fs';
import * as path from 'path';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { AntigravityClient, QuotaSnapshot } from './antigravityClient';

const APP_URI = 'ui://limits/app.html';
const MIME_TYPE = 'text/html;profile=mcp-app';

const client = new AntigravityClient();
let savedOpacity = 1;
let savedLang: 'en' | 'es' | undefined;

function formatTextSummary(snap: QuotaSnapshot): string {
  const parts = snap.groups.map((g) => {
    const b5h = g.buckets.find((b) => b.window === '5h');
    const bWk = g.buckets.find((b) => b.window === 'weekly');
    const p5h = b5h ? `5h: ${Math.round(b5h.remainingFraction * 100)}%` : '';
    const pWk = bWk ? `Weekly: ${Math.round(bWk.remainingFraction * 100)}%` : '';
    return `${g.displayName} (${[p5h, pWk].filter(Boolean).join(', ')})`;
  });
  return `${snap.tierName ? `[${snap.tierName}] ` : ''}${parts.join(' | ')}`;
}

async function fetchQuotaResult(briefText: boolean) {
  try {
    const snapshot = await client.fetchQuota();
    return {
      content: [
        {
          type: 'text' as const,
          text: briefText ? 'ok' : formatTextSummary(snapshot),
        },
      ],
      structuredContent: {
        ...snapshot,
        opacity: savedOpacity,
        ...(savedLang ? { lang: savedLang } : {}),
      } as unknown as Record<string, unknown>,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return {
      isError: true,
      content: [{ type: 'text' as const, text: message }],
      structuredContent: { error: message, fetchedAt: Date.now() },
    };
  }
}

async function main(): Promise<void> {
  const server = new McpServer(
    { name: 'antigravity-limits-monitor', version: '1.0.0' },
    { capabilities: { resources: {}, tools: {} } }
  );

  server.registerResource(
    'limits-app',
    APP_URI,
    {
      title: 'Antigravity Limits Monitor',
      description: 'Real-time 5-hour and weekly model quota HUD',
      mimeType: MIME_TYPE,
      _meta: { ui: { prefersBorder: false } },
    },
    async () => {
      const htmlPath = process.env.LIMITS_APP_HTML || path.join(__dirname, 'app.html');
      const html = fs.readFileSync(htmlPath, 'utf8');
      return {
        contents: [
          {
            uri: APP_URI,
            mimeType: MIME_TYPE,
            text: html,
            _meta: { ui: { prefersBorder: false } },
          },
        ],
      };
    }
  );

  server.registerTool(
    'open_limits_monitor',
    {
      title: 'Limits Monitor',
      description: 'Open the real-time Antigravity 5-hour and weekly quota HUD.',
      _meta: {
        ui: { resourceUri: APP_URI },
        'com.google.antigravity/ui': {
          entrypoints: [
            { type: 'aux_pane', title: 'Limits Monitor' },
            { type: 'global', title: 'Limits Monitor' },
          ],
        },
      },
    },
    async () => fetchQuotaResult(false)
  );

  server.registerTool(
    'get_quota',
    {
      title: 'Get Quota',
      description: 'Fetch live Antigravity quota snapshot for the HUD.',
      _meta: {
        ui: { visibility: ['app'] },
      },
    },
    async () => fetchQuotaResult(true)
  );

  server.registerTool(
    'set_prefs',
    {
      title: 'Set Preferences',
      description: 'Persist HUD preferences (opacity, language).',
      inputSchema: {
        opacity: z.number().min(0.3).max(1).optional(),
        lang: z.enum(['en', 'es']).optional(),
      },
      _meta: {
        ui: { visibility: ['app'] },
      },
    },
    async ({ opacity, lang }) => {
      if (typeof opacity === 'number') savedOpacity = opacity;
      if (lang) savedLang = lang;
      return {
        content: [{ type: 'text' as const, text: 'ok' }],
        structuredContent: { opacity: savedOpacity, lang: savedLang },
      };
    }
  );

  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((err) => {
  console.error('[antigravity-limits-monitor] fatal:', err);
  process.exit(1);
});
