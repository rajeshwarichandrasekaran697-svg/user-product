
import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';

export const loginUser = createAsyncThunk(
    'auth/loginUser',
    async ({ email, password, role }, { rejectWithValue }) => {
        try {
            const response = await axios.post(
                'http://localhost:3002/api/users/login',
                { email, password, role },
                { withCredentials: true }
            );

            return response.data;
        } catch (error) {
            return rejectWithValue(
                error.response?.data?.message || 'Login failed'
            );
        }
    }
);

const authSlice = createSlice({
    name: 'auth',

    initialState: {
        user: null,
        token: '',
        isLoggedIn: false,
        loading: false,
        error: null
    },

    reducers: {
        setUser: (state, action) => {
            state.user = action.payload;
            state.isLoggedIn = !!action.payload;
        },

        setToken: (state, action) => {
            state.token = action.payload;
            state.isLoggedIn = !!action.payload;
        },

        logout: (state) => {
            state.user = null;
            state.token = '';
            state.isLoggedIn = false;
            state.error = null;
        }
    },

    extraReducers: (builder) => {
        builder
            .addCase(loginUser.pending, (state) => {
                state.loading = true;
                state.error = null;
            })

            .addCase(loginUser.fulfilled, (state, action) => {
                state.loading = false;
                state.user = action.payload.user;
                state.token = action.payload.token;
                state.isLoggedIn = true;
                state.error = null;
            })

            .addCase(loginUser.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload;
                state.isLoggedIn = false;
            });
    }
});

export const { setUser, setToken, logout } = authSlice.actions;

export default authSlice.reducer;
