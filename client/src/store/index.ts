import { configureStore } from '@reduxjs/toolkit';
import appSlice from './slices/appSlice';
import userSlice from './slices/userSlice';
import contentSlice from './slices/contentSlice';
import socialSlice from './slices/socialSlice';
import aiSlice from './slices/aiSlice';

export const store = configureStore({
  reducer: {
    app: appSlice,
    user: userSlice,
    content: contentSlice,
    social: socialSlice,
    ai: aiSlice,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: ['persist/PERSIST'],
      },
    }),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
