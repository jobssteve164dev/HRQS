import { createSlice, PayloadAction } from '@reduxjs/toolkit';

interface SocialAccount {
  id: string;
  platform: 'twitter' | 'weibo' | 'xiaohongshu' | 'facebook' | 'wechat' | 'tieba';
  username: string;
  displayName: string;
  avatar?: string;
  isConnected: boolean;
  isActive: boolean;
  lastSyncAt?: string;
  followers?: number;
  following?: number;
  posts?: number;
  accessToken?: string;
  refreshToken?: string;
  expiresAt?: string;
}

interface SocialState {
  accounts: SocialAccount[];
  isLoading: boolean;
  error: string | null;
  selectedPlatforms: string[];
}

const initialState: SocialState = {
  accounts: [],
  isLoading: false,
  error: null,
  selectedPlatforms: [],
};

const socialSlice = createSlice({
  name: 'social',
  initialState,
  reducers: {
    setAccounts: (state, action: PayloadAction<SocialAccount[]>) => {
      state.accounts = action.payload;
    },
    addAccount: (state, action: PayloadAction<SocialAccount>) => {
      state.accounts.push(action.payload);
    },
    updateAccount: (state, action: PayloadAction<SocialAccount>) => {
      const index = state.accounts.findIndex(a => a.id === action.payload.id);
      if (index !== -1) {
        state.accounts[index] = action.payload;
      }
    },
    removeAccount: (state, action: PayloadAction<string>) => {
      state.accounts = state.accounts.filter(a => a.id !== action.payload);
    },
    toggleAccountActive: (state, action: PayloadAction<string>) => {
      const account = state.accounts.find(a => a.id === action.payload);
      if (account) {
        account.isActive = !account.isActive;
      }
    },
    setSelectedPlatforms: (state, action: PayloadAction<string[]>) => {
      state.selectedPlatforms = action.payload;
    },
    togglePlatformSelection: (state, action: PayloadAction<string>) => {
      const platform = action.payload;
      const index = state.selectedPlatforms.indexOf(platform);
      if (index > -1) {
        state.selectedPlatforms.splice(index, 1);
      } else {
        state.selectedPlatforms.push(platform);
      }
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
  setAccounts,
  addAccount,
  updateAccount,
  removeAccount,
  toggleAccountActive,
  setSelectedPlatforms,
  togglePlatformSelection,
  setLoading,
  setError,
  clearError,
} = socialSlice.actions;

export default socialSlice.reducer;
