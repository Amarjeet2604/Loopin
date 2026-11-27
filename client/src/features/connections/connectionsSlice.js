import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import api, { authHeader } from '../../api/axios.js';

export const fetchConnections = createAsyncThunk(
  'connections/fetchConnections',
  async (token) => {
    const { data } = await api.get('/api/user/connections', authHeader(token));
    return data.success ? data : null;
  }
);

const connectionsSlice = createSlice({
  name: 'connections',
  initialState: {
    connections: [],
    pendingConnections: [],
    followers: [],
    following: [],
  },
  reducers: {},
  extraReducers: (builder) => {
    builder.addCase(fetchConnections.fulfilled, (state, action) => {
      if (action.payload) {
        state.connections = action.payload.connections;
        state.pendingConnections = action.payload.pendingConnections;
        state.followers = action.payload.followers;
        state.following = action.payload.following;
      }
    });
  },
});

export default connectionsSlice.reducer;
