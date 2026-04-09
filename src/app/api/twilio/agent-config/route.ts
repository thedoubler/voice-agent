import { NextRequest, NextResponse } from 'next/server';
import { promises as fs } from 'fs';
import path from 'path';

const CONFIG_FILE = path.join(process.cwd(), 'data', 'phone-agent-config.json');

// Ensure data directory exists
async function ensureDataDir() {
  const dataDir = path.join(process.cwd(), 'data');
  try {
    await fs.access(dataDir);
  } catch {
    await fs.mkdir(dataDir, { recursive: true });
  }
}

export async function GET() {
  try {
    await ensureDataDir();

    try {
      const fileContent = await fs.readFile(CONFIG_FILE, 'utf-8');
      const config = JSON.parse(fileContent);
      return NextResponse.json({ config });
    } catch (error: any) {
      if (error.code === 'ENOENT') {
        // File doesn't exist, return default in new format
        return NextResponse.json({
          config: {
            name: 'Script Apel',
            language: 'Romanian',
            voice: 'alloy',
            instructions: `You are a helpful AI assistant handling phone calls.
- Greet the caller warmly and naturally when the call connects
- Be conversational, friendly, and helpful
- Listen carefully to what the caller says
- Respond naturally as if you're having a real phone conversation
- Keep responses concise but informative
- Ask clarifying questions when needed`,
            steps: [
              { id: 'greeting', type: 'greeting', label: 'Salutare', text: 'Hello! How can I help you today?' },
            ],
          },
        });
      }
      throw error;
    }
  } catch (error: any) {
    console.error('Error reading agent config:', error);
    return NextResponse.json(
      { error: 'Failed to read config', message: error.message },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    await ensureDataDir();

    const body = await request.json();
    const { config } = body;

    if (!config) {
      return NextResponse.json(
        { error: 'Config is required' },
        { status: 400 }
      );
    }

    // Accept new format (steps array) or legacy format (instructions/questions/greeting)
    const isNewFormat = Array.isArray(config.steps);
    const isLegacyFormat = typeof config.instructions === 'string' &&
                           Array.isArray(config.questions) &&
                           typeof config.greeting === 'string';

    if (!isNewFormat && !isLegacyFormat) {
      return NextResponse.json(
        { error: 'Invalid config structure. Must have either steps[] (new) or instructions/questions/greeting (legacy).' },
        { status: 400 }
      );
    }

    if (isNewFormat) {
      // Validate new format fields
      if (typeof config.instructions !== 'string') {
        return NextResponse.json(
          { error: 'instructions field is required' },
          { status: 400 }
        );
      }
      for (const step of config.steps) {
        if (!step.id || !step.type || !step.text) {
          return NextResponse.json(
            { error: 'Each step must have id, type, and text' },
            { status: 400 }
          );
        }
      }
    }

    // Save to file
    await fs.writeFile(CONFIG_FILE, JSON.stringify(config, null, 2), 'utf-8');

    return NextResponse.json({ success: true, config });
  } catch (error: any) {
    console.error('Error saving agent config:', error);
    return NextResponse.json(
      { error: 'Failed to save config', message: error.message },
      { status: 500 }
    );
  }
}
