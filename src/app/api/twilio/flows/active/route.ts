import { NextResponse } from 'next/server';
import { promises as fs } from 'fs';
import path from 'path';
import type { SavedFlow } from '@/app/types/flow';

const FLOWS_DIR = path.join(process.cwd(), 'data', 'flows');

// GET: get the active flow
export async function GET() {
  try {
    await fs.mkdir(FLOWS_DIR, { recursive: true });
    const files = await fs.readdir(FLOWS_DIR);

    for (const file of files) {
      if (!file.endsWith('.json')) continue;
      try {
        const content = await fs.readFile(path.join(FLOWS_DIR, file), 'utf-8');
        const flow = JSON.parse(content) as SavedFlow;
        if (flow.isActive) {
          return NextResponse.json({ flow });
        }
      } catch {
        // skip corrupt files
      }
    }

    return NextResponse.json({ flow: null });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
