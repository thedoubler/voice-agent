import { NextRequest, NextResponse } from 'next/server';
import { promises as fs } from 'fs';
import path from 'path';
import type { SavedFlow } from '@/app/types/flow';

const FLOWS_DIR = path.join(process.cwd(), 'data', 'flows');

async function ensureDir() {
  await fs.mkdir(FLOWS_DIR, { recursive: true });
}

// GET: list all flows
export async function GET() {
  try {
    await ensureDir();
    const files = await fs.readdir(FLOWS_DIR);
    const flows: SavedFlow[] = [];

    for (const file of files) {
      if (!file.endsWith('.json')) continue;
      try {
        const content = await fs.readFile(path.join(FLOWS_DIR, file), 'utf-8');
        flows.push(JSON.parse(content));
      } catch {
        // skip corrupt files
      }
    }

    // Sort by updatedAt desc
    flows.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());

    return NextResponse.json({ flows });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// POST: create a new flow
export async function POST(req: NextRequest) {
  try {
    await ensureDir();
    const body = await req.json();
    const flow = body.flow as SavedFlow;

    if (!flow || !flow.id || !flow.name) {
      return NextResponse.json({ error: 'Flow invalid: lipseste id sau name' }, { status: 400 });
    }

    // If this flow is set as active, deactivate all others
    if (flow.isActive) {
      const files = await fs.readdir(FLOWS_DIR);
      for (const file of files) {
        if (!file.endsWith('.json')) continue;
        try {
          const filePath = path.join(FLOWS_DIR, file);
          const content = await fs.readFile(filePath, 'utf-8');
          const existing = JSON.parse(content) as SavedFlow;
          if (existing.isActive && existing.id !== flow.id) {
            existing.isActive = false;
            await fs.writeFile(filePath, JSON.stringify(existing, null, 2), 'utf-8');
          }
        } catch {
          // skip
        }
      }
    }

    const filePath = path.join(FLOWS_DIR, `${flow.id}.json`);
    await fs.writeFile(filePath, JSON.stringify(flow, null, 2), 'utf-8');

    return NextResponse.json({ success: true, flow });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
