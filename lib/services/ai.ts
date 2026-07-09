export interface ChatMessage {
  role: 'user' | 'model';
  content: string;
}

export interface AIProviderResponse {
  content: string;
  usage?: {
    promptTokens?: number;
    completionTokens?: number;
    totalTokens?: number;
  };
  model?: string;
  provider?: string;
}

export interface AIProvider {
  generateResponse(systemInstruction: string, history: ChatMessage[]): Promise<AIProviderResponse>;
}

export class GeminiProvider implements AIProvider {
  private apiKey: string;
  private model = 'gemini-2.5-flash';

  constructor() {
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
      throw new Error('GEMINI_API_KEY is not defined in environment variables.');
    }
    this.apiKey = key;
  }

  async generateResponse(systemInstruction: string, history: ChatMessage[]): Promise<AIProviderResponse> {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${this.model}:generateContent?key=${this.apiKey}`;

    const contents = history.map(msg => ({
      role: msg.role,
      parts: [{ text: msg.content }]
    }));

    const payload = {
      contents,
      systemInstruction: {
        parts: [{ text: systemInstruction }]
      },
      generationConfig: {
        temperature: 0.7,
        topP: 0.95,
        maxOutputTokens: 2048,
      }
    };

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Gemini API returned status ${response.status}: ${errorText}`);
    }

    const responseData = await response.json();
    if (!responseData.candidates || responseData.candidates.length === 0) {
      throw new Error('Gemini API returned no candidates.');
    }

    const textResponse = responseData.candidates[0]?.content?.parts?.[0]?.text;
    if (!textResponse) {
      throw new Error('Gemini API returned empty response.');
    }

    // Capture token counts if provided by the api
    const usageMetadata = responseData.usageMetadata;
    const usage = usageMetadata ? {
      promptTokens: usageMetadata.promptTokenCount,
      completionTokens: usageMetadata.candidatesTokenCount,
      totalTokens: usageMetadata.totalTokenCount
    } : undefined;

    return {
      content: textResponse,
      model: this.model,
      provider: 'gemini',
      usage
    };
  }
}

// Factory export for active provider
export const aiProvider: AIProvider = new GeminiProvider();
