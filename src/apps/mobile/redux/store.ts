import { configureStore } from '@reduxjs/toolkit';
import { setupListeners } from '@reduxjs/toolkit/dist/query';
import { zeebraApi } from './features/apiSlice';
import authenticationReducer from './features/authenticationSlice';
import registrationReducer from './features/registrationSlice';
import locationReducer from './features/locationSlice';

const store = configureStore({
  reducer: {
    [zeebraApi.reducerPath]: zeebraApi.reducer,
    authentication: authenticationReducer,
    registration: registrationReducer,
    location: locationReducer,
  },
  middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(zeebraApi.middleware),
});

// optional, but required for refetchOnFocus/refetchOnReconnect behaviors
// see `setupListeners` docs - takes an optional callback as the 2nd arg for customization
setupListeners(store.dispatch);

export default store;

// Infer the `RootState` and `AppDispatch` types from the store itself
export type RootState = ReturnType<typeof store.getState>;
// Inferred type: {posts: PostsState, comments: CommentsState, users: UsersState}
export type AppDispatch = typeof store.dispatch;
