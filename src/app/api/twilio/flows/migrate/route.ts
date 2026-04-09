import { NextResponse } from 'next/server';
import { promises as fs } from 'fs';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { migrateLegacyFlow } from '@/app/lib/migrateLegacyFlow';

const CONFIG_FILE = path.join(process.cwd(), 'data', 'phone-agent-config.json');
const FLOWS_DIR = path.join(process.cwd(), 'data', 'flows');

// POST: migrate legacy phone-agent-config.json to a new flow
export async function POST() {
  try {
    // Read legacy config
    let legacyContent: string;
    try {
      legacyContent = await fs.readFile(CONFIG_FILE, 'utf-8');
    } catch (err: any) {
      if (err.code === 'ENOENT') {
        return NextResponse.json({ error: 'No legacy config found at data/phone-agent-config.json' }, { status: 404 });
      }
      throw err;
    }

    const legacyConfig = JSON.parse(legacyContent);
    const flowId = uuidv4();
    const flow = migrateLegacyFlow(legacyConfig, flowId);

    // Save the new flow
    await fs.mkdir(FLOWS_DIR, { recursive: true });

    // Deactivate any existing active flows
    const files = await fs.readdir(FLOWS_DIR);
    for (const file of files) {
      if (!file.endsWith('.json')) continue;
      try {
        const filePath = path.join(FLOWS_DIR, file);
        const content = await fs.readFile(filePath, 'utf-8');
        const existing = JSON.parse(content);
        if (existing.isActive) {
          existing.isActive = false;
          await fs.writeFile(filePath, JSON.stringify(existing, null, 2), 'utf-8');
        }
      } catch {
        // skip
      }
    }

    const filePath = path.join(FLOWS_DIR, `${flowId}.json`);
    await fs.writeFile(filePath, JSON.stringify(flow, null, 2), 'utf-8');

    return NextResponse.json({ success: true, flow });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
