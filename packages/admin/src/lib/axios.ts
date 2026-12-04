import axios from 'axios'

export const api = axios.create({
  baseURL: 'http://localhost:3001',
  withCredentials: true,
})

api.interceptors.response.use(
  res => res,
  err => {
    if (err.response?.status === 401) {
      window.dispatchEvent(new Event('admin:session-expired'))
    }
    return Promise.reject(err)
  }
)
