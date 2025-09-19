import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';

interface AppState {
  isLoading: boolean;
  isInitialized: boolean;
  version: string;
  error: string | null;
  sidebarCollapsed: boolean;
  theme: 'light' | 'dark';
}

const initialState: AppState = {
  isLoading: false,
  isInitialized: false,
  version: '1.0.0',
  error: null,
  sidebarCollapsed: false,
  theme: 'light',
};

// 异步初始化应用
export const initializeApp = createAsyncThunk(
  'app/initialize',
  async (_, { rejectWithValue }) => {
    try {
      // 获取应用版本
      let version = '1.0.0';
      if (window.electronAPI) {
        version = await window.electronAPI.getAppVersion();
      }
      
      // 模拟初始化过程
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      return { version };
    } catch (error) {
      return rejectWithValue('应用初始化失败');
    }
  }
);

const appSlice = createSlice({
  name: 'app',
  initialState,
  reducers: {
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.isLoading = action.payload;
    },
    setError: (state, action: PayloadAction<string | null>) => {
      state.error = action.payload;
    },
    toggleSidebar: (state) => {
      state.sidebarCollapsed = !state.sidebarCollapsed;
    },
    setSidebarCollapsed: (state, action: PayloadAction<boolean>) => {
      state.sidebarCollapsed = action.payload;
    },
    setTheme: (state, action: PayloadAction<'light' | 'dark'>) => {
      state.theme = action.payload;
    },
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(initializeApp.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(initializeApp.fulfilled, (state, action) => {
        state.isLoading = false;
        state.isInitialized = true;
        state.version = action.payload.version;
      })
      .addCase(initializeApp.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });
  },
});

export const {
  setLoading,
  setError,
  toggleSidebar,
  setSidebarCollapsed,
  setTheme,
  clearError,
} = appSlice.actions;

export default appSlice.reducer;
