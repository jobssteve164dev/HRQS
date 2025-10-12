import { createSlice, PayloadAction } from '@reduxjs/toolkit';

interface AIPersonality {
  id: string;
  name: string;
  description: string;
  traits: {
    tone: string;
    style: string;
    vocabulary: string;
    formality: string;
    creativity: string;
    interests?: string[];
    expertise?: string[];
  };
  preferences?: {
    topics: string[];
    hashtagUsage: 'frequent' | 'moderate' | 'rare';
    emojiUsage: 'frequent' | 'moderate' | 'rare';
    contentLength: 'short' | 'medium' | 'long';
  };
  llmConfig?: {
    provider: 'deepseek' | 'openai' | 'ollama' | 'openrouter';
    model: string;
    temperature: number;
    maxTokens: number;
  };
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

interface LLMProvider {
  id: string;
  name: string;
  type: 'deepseek' | 'openai' | 'ollama' | 'openrouter';
  apiKey?: string;
  baseUrl?: string;
  model: string;
  isActive: boolean;
  isAvailable: boolean;
  lastUsed?: string;
}

interface AIState {
  personalities: AIPersonality[];
  currentPersonality: AIPersonality | null;
  llmProviders: LLMProvider[];
  currentProvider: LLMProvider | null;
  isLoading: boolean;
  error: string | null;
  generationSettings: {
    maxTokens: number;
    temperature: number;
    topP: number;
    frequencyPenalty: number;
    presencePenalty: number;
  };
}

const initialState: AIState = {
  personalities: [],
  currentPersonality: null,
  llmProviders: [],
  currentProvider: null,
  isLoading: false,
  error: null,
  generationSettings: {
    maxTokens: 1000,
    temperature: 0.7,
    topP: 1.0,
    frequencyPenalty: 0.0,
    presencePenalty: 0.0,
  },
};

const aiSlice = createSlice({
  name: 'ai',
  initialState,
  reducers: {
    setPersonalities: (state, action: PayloadAction<AIPersonality[]>) => {
      state.personalities = action.payload;
    },
    addPersonality: (state, action: PayloadAction<AIPersonality>) => {
      state.personalities.push(action.payload);
    },
    updatePersonality: (state, action: PayloadAction<AIPersonality>) => {
      const index = state.personalities.findIndex(p => p.id === action.payload.id);
      if (index !== -1) {
        state.personalities[index] = action.payload;
      }
    },
    deletePersonality: (state, action: PayloadAction<string>) => {
      state.personalities = state.personalities.filter(p => p.id !== action.payload);
    },
    setCurrentPersonality: (state, action: PayloadAction<AIPersonality | null>) => {
      state.currentPersonality = action.payload;
    },
    setLLMProviders: (state, action: PayloadAction<LLMProvider[]>) => {
      state.llmProviders = action.payload;
    },
    addLLMProvider: (state, action: PayloadAction<LLMProvider>) => {
      state.llmProviders.push(action.payload);
    },
    updateLLMProvider: (state, action: PayloadAction<LLMProvider>) => {
      const index = state.llmProviders.findIndex(p => p.id === action.payload.id);
      if (index !== -1) {
        state.llmProviders[index] = action.payload;
      }
    },
    deleteLLMProvider: (state, action: PayloadAction<string>) => {
      state.llmProviders = state.llmProviders.filter(p => p.id !== action.payload);
    },
    setCurrentProvider: (state, action: PayloadAction<LLMProvider | null>) => {
      state.currentProvider = action.payload;
    },
    updateGenerationSettings: (state, action: PayloadAction<Partial<AIState['generationSettings']>>) => {
      state.generationSettings = {
        ...state.generationSettings,
        ...action.payload,
      };
    },
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.isLoading = action.payload;
    },
    setError: (state, action: PayloadAction<string | null>) => {
      state.error = action.payload;
    },
    clearError: (state) => {
      state.error = null;
    },
  },
});

export const {
  setPersonalities,
  addPersonality,
  updatePersonality,
  deletePersonality,
  setCurrentPersonality,
  setLLMProviders,
  addLLMProvider,
  updateLLMProvider,
  deleteLLMProvider,
  setCurrentProvider,
  updateGenerationSettings,
  setLoading,
  setError,
  clearError,
} = aiSlice.actions;

export default aiSlice.reducer;
