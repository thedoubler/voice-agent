import { NextRequest, NextResponse } from 'next/server';
import { promises as fs } from 'fs';
import path from 'path';
import type { SavedFlow } from '@/app/types/flow';

const FLOWS_DIR = path.join(process.cwd(), 'data', 'flows');

// GET: get a single flow by id
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const filePath = path.join(FLOWS_DIR, `${id}.json`);
    const content = await fs.readFile(filePath, 'utf-8');
    const flow = JSON.parse(content) as SavedFlow;
    return NextResponse.json({ flow });
  } catch (error: any) {
    if (error.code === 'ENOENT') {
      return NextResponse.json({ error: 'Flow not found' }, { status: 404 });
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// PUT: update a flow
export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const body = await req.json();
    const flow = body.flow as SavedFlow;

    if (!flow) {
      return NextResponse.json({ error: 'Missing flow data' }, { status: 400 });
    }

    // Ensure the id matches
    flow.id = id;
    flow.updatedAt = new Date().toISOString();

    // If setting as active, deactivate all others
    if (flow.isActive) {
      await fs.mkdir(FLOWS_DIR, { recursive: true });
      const files = await fs.readdir(FLOWS_DIR);
      for (const file of files) {
        if (!file.endsWith('.json')) continue;
        try {
          const filePath = path.join(FLOWS_DIR, file);
          const content = await fs.readFile(filePath, 'utf-8');
          const existing = JSON.parse(content) as SavedFlow;
          if (existing.isActive && existing.id !== id) {
            existing.isActive = false;
            await fs.writeFile(filePath, JSON.stringify(existing, null, 2), 'utf-8');
          }
        } catch {
          // skip
        }
      }
    }

    const filePath = path.join(FLOWS_DIR, `${id}.json`);
    await fs.writeFile(filePath, JSON.stringify(flow, null, 2), 'utf-8');

    return NextResponse.json({ success: true, flow });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// DELETE: delete a flow
export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const filePath = path.join(FLOWS_DIR, `${id}.json`);
    await fs.unlink(filePath);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    if (error.code === 'ENOENT') {
      return NextResponse.json({ error: 'Flow not found' }, { status: 404 });
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
