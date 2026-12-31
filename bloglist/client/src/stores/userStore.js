import { create } from 'zustand'
import blogService from '../services/blogs'
import loginService from '../services/login'

const useUserStore = create(set => ({
  user: null,
  actions: {
    initialize: () => {
      try {
        const loggedUserJSON = window.localStorage.getItem('loggedBlogappUser')
        if (loggedUserJSON) {
          const user = JSON.parse(loggedUserJSON)
          blogService.setToken(user.token)
          set({ user })
        }
      } catch {
        window.localStorage.removeItem('loggedBlogappUser')
      }
    },
    login: async credentials => {
      const user = await loginService.login(credentials)
      window.localStorage.setItem('loggedBlogappUser', JSON.stringify(user))
      blogService.setToken(user.token)
      set({ user })
    },
    logout: () => {
      window.localStorage.removeItem('loggedBlogappUser')
      blogService.setToken(null)
      set({ user: null })
    },
  },
}))

export const useUser = () => useUserStore(state => state.user)

export const useUserActions = () => useUserStore(state => state.actions)
