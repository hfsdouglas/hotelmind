import axios from 'axios'
import { ADMIN_API_URL } from '@/config/env'

// No session-expired interceptor: the hotel session belongs to web_api.
export const admin_api = axios.create({
  baseURL: ADMIN_API_URL,
  withCredentials: true,
})
