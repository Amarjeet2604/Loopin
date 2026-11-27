import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import api, { authHeader } from '../../api/axios.js';

export const fetchMessages = createAsyncThunk(
  'messages/fetchMessages',
  async ({ token, userId }) => {
    const { data } = await api.post(
      '/api/message/get',
      { to_user_id: userId },
      authHeader(token)
    );
    return data.success ? data.messages : [];
  }
);

const messagesSlice = createSlice({
  name: 'messages',
  initialState: { messages: [] },
  reducers: {
    addMessage: (state, action) => {
      state.messages.push(action.payload);
    },
    resetMessages: (state) => {
      state.messages = [];
    },
  },
  extraReducers: (builder) => {
    builder.addCase(fetchMessages.fulfilled, (state, action) => {
      state.messages = action.payload;
    });
  },
});

export const { addMessage, resetMessages } = messagesSlice.actions;
export default messagesSlice.reducer;
