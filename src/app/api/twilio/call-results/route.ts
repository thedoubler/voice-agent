import { NextRequest, NextResponse } from 'next/server';
import { promises as fs } from 'fs';
import path from 'path';

const RESULTS_DIR = path.join(process.cwd(), 'data', 'call-results');

/**
 * GET /api/twilio/call-results
 * List all call results, or get a single result by callSid query param.
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const callSid = searchParams.get('callSid');

    // Ensure directory exists
    await fs.mkdir(RESULTS_DIR, { recursive: true });

    if (callSid) {
      // Return single result
      const filePath = path.join(RESULTS_DIR, `${callSid}.json`);
      try {
        const content = await fs.readFile(filePath, 'utf-8');
        return NextResponse.json(JSON.parse(content));
      } catch {
        return NextResponse.json({ error: 'Result not found' }, { status: 404 });
      }
    }

    // List all results, sorted newest first
    const files = await fs.readdir(RESULTS_DIR);
    const jsonFiles = files.filter(f => f.endsWith('.json'));

    const results = await Promise.all(
      jsonFiles.map(async (file) => {
        const content = await fs.readFile(path.join(RESULTS_DIR, file), 'utf-8');
        return JSON.parse(content);
      })
    );

    // Sort by callStartTime descending
    results.sort((a, b) => new Date(b.callStartTime).getTime() - new Date(a.callStartTime).getTime());

    return NextResponse.json(results);
  } catch (error: any) {
    console.error('[call-results GET] Error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

/**
 * DELETE /api/twilio/call-results
 * Delete a single result (callSid param) or all results (no param).
 */
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const callSid = searchParams.get('callSid');

    await fs.mkdir(RESULTS_DIR, { recursive: true });

    if (callSid) {
      const filePath = path.join(RESULTS_DIR, `${callSid}.json`);
      try {
        await fs.unlink(filePath);
        return NextResponse.json({ success: true, deleted: callSid });
      } catch {
        return NextResponse.json({ error: 'Result not found' }, { status: 404 });
      }
    }

    // Delete all results
    const files = await fs.readdir(RESULTS_DIR);
    const jsonFiles = files.filter(f => f.endsWith('.json'));
    await Promise.all(jsonFiles.map(f => fs.unlink(path.join(RESULTS_DIR, f))));

    return NextResponse.json({ success: true, deleted: jsonFiles.length });
  } catch (error: any) {
    console.error('[call-results DELETE] Error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
