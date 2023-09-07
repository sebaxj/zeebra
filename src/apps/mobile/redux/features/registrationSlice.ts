import { PayloadAction, createSlice } from '@reduxjs/toolkit';

// Define a type for the slice state
export interface RegistrationState {
  phoneNumber?: string;
  phoneCountryCode?: string;
}

// Define the initial state using that type
const initialState: RegistrationState = {
  phoneNumber: undefined,
  phoneCountryCode: undefined,
};

export const registrationSlice = createSlice({
  name: 'registration',
  initialState,
  reducers: {
    setPhoneNumber: (
      state,
      action: PayloadAction<{ phoneNumber: string; phoneCountryCode: string }>,
    ) => {
      // eslint-disable-next-line no-param-reassign
      state.phoneNumber = action.payload.phoneNumber;
      // eslint-disable-next-line no-param-reassign
      state.phoneCountryCode = action.payload.phoneCountryCode;
    },
  },
});

// export actions for each case reducer function
export const { setPhoneNumber } = registrationSlice.actions;

// export reducer
export default registrationSlice.reducer;
