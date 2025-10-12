import { createSlice, PayloadAction } from '@reduxjs/toolkit';

interface Content {
  id: string;
  title: string;
  content: string;
  type: 'text' | 'image' | 'video' | 'mixed';
  status: 'draft' | 'scheduled' | 'published' | 'failed';
  platforms: string[];
  scheduledTime?: string;
  createdAt: string;
  updatedAt: string;
  publishedAt?: string;
  metrics?: {
    views: number;
    likes: number;
    shares: number;
    comments: number;
  };
}

interface ContentState {
  contents: Content[];
  currentContent: Content | null;
  isLoading: boolean;
  error: string | null;
  filters: {
    status: string;
    platform: string;
    dateRange: [string, string] | null;
  };
}

const initialState: ContentState = {
  contents: [],
  currentContent: null,
  isLoading: false,
  error: null,
  filters: {
    status: 'all',
    platform: 'all',
    dateRange: null,
  },
};

const contentSlice = createSlice({
  name: 'content',
  initialState,
  reducers: {
    setContents: (state, action: PayloadAction<Content[]>) => {
      state.contents = action.payload;
    },
    addContent: (state, action: PayloadAction<Content>) => {
      state.contents.unshift(action.payload);
    },
    updateContent: (state, action: PayloadAction<Content>) => {
      const index = state.contents.findIndex(c => c.id === action.payload.id);
      if (index !== -1) {
        state.contents[index] = action.payload;
      }
    },
    deleteContent: (state, action: PayloadAction<string>) => {
      state.contents = state.contents.filter(c => c.id !== action.payload);
    },
    setCurrentContent: (state, action: PayloadAction<Content | null>) => {
      state.currentContent = action.payload;
    },
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.isLoading = action.payload;
    },
    setError: (state, action: PayloadAction<string | null>) => {
      state.error = action.payload;
    },
    setFilters: (state, action: PayloadAction<Partial<ContentState['filters']>>) => {
      state.filters = {
        ...state.filters,
        ...action.payload,
      };
    },
    clearFilters: (state) => {
      state.filters = {
        status: 'all',
        platform: 'all',
        dateRange: null,
      };
    },
  },
});

export const {
  setContents,
  addContent,
  updateContent,
  deleteContent,
  setCurrentContent,
  setLoading,
  setError,
  setFilters,
  clearFilters,
} = contentSlice.actions;

export default contentSlice.reducer;
