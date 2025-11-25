
"use server";

import axios from 'axios';

const apiClient = axios.create({
  baseURL: process.env.NEXT_PUBLIC_DATABASE_API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

export default apiClient;
