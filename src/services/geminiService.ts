const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';

interface GeminiResponse {
  candidates?: Array<{
    content?: {
      parts?: Array<{
        text?: string;
      }>;
    };
  }>;
}

function getAvailableMoves(board: (string | null)[]): number[] {
  return board
    .map((cell, index) => (cell === null ? index : -1))
    .filter((index) => index !== -1);
}

function getRandomMove(board: (string | null)[]): number {
  const available = getAvailableMoves(board);
  return available[Math.floor(Math.random() * available.length)];
}

function boardToString(board: (string | null)[]): string {
  return board
    .map((cell, i) => {
      const val = cell ?? '_';
      const sep = (i + 1) % 3 === 0 ? '\n' : ' | ';
      return val + (i < 8 ? sep : '');
    })
    .join('');
}

export async function getAIMove(
  board: (string | null)[],
  apiKey: string
): Promise<number> {
  const available = getAvailableMoves(board);

  if (available.length === 0) {
    throw new Error('No available moves');
  }

  if (available.length === 1) {
    return available[0];
  }

  const boardStr = boardToString(board);

  const prompt = `You are playing Tic Tac Toe as "O". The board positions are numbered 0-8 (left to right, top to bottom).

Current board:
${boardStr}

Available positions: ${available.join(', ')}

Reply with ONLY a single number (0-8) representing your chosen position. No explanation, no extra text, just the number.`;

  try {
    const response = await fetch(`${GEMINI_API_URL}?key=${apiKey}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [{ text: prompt }],
          },
        ],
        generationConfig: {
          temperature: 0.2,
          maxOutputTokens: 10,
        },
      }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => null);
      const errorMsg = errorData?.error?.message || response.statusText;
      throw new Error(`API Error (${response.status}): ${errorMsg}`);
    }

    const data: GeminiResponse = await response.json();
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ?? '';

    // Parse the number from the response
    const match = text.match(/\d/);
    if (match) {
      const move = parseInt(match[0], 10);
      if (move >= 0 && move <= 8 && available.includes(move)) {
        return move;
      }
    }

    // Fallback: AI returned invalid move, pick random
    console.warn(`AI returned invalid move: "${text}". Using random fallback.`);
    return getRandomMove(board);
  } catch (error) {
    if (error instanceof Error && error.message.startsWith('API Error')) {
      throw error; // Re-throw API errors so the UI can show them
    }
    console.error('Gemini API call failed:', error);
    return getRandomMove(board);
  }
}
