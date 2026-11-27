import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import toast from 'react-hot-toast';
import api, { authHeader } from '../../api/axios.js';

// export const fetchUser = createAsyncThunk('user/fetchUser', async (token) => {
//   const { data } = await api.get('/api/user/data', authHeader(token));
//   return data.success ? data.user : null;
// });

export const fetchUser = createAsyncThunk('user/fetchUser', async (token) => {
  try {
    const { data } = await api.get('/api/user/data', authHeader(token));
    if (!data.success) toast.error(data.message);
    return data.success ? data.user : null;
  } catch (error) {
    const msg = error.response?.data?.message || error.message;
    console.error('fetchUser failed:', error.response?.status, msg);
    toast.error(`Could not load your account: ${msg}`);
    return null;
  }
});

export const updateUser = createAsyncThunk(
  'user/update',
  async ({ userData, token }) => {
    const { data } = await api.post('/api/user/update', userData, authHeader(token));
    if (data.success) {
      toast.success(data.message);
      return data.user;
    }
    toast.error(data.message);
    return null;
  }
);

const userSlice = createSlice({
  name: 'user',
  initialState: { value: null },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchUser.fulfilled, (state, action) => {
        state.value = action.payload;
      })
      .addCase(updateUser.fulfilled, (state, action) => {
        if (action.payload) state.value = action.payload;
      });
  },
});

export default userSlice.reducer;
