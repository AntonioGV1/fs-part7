import { create } from 'zustand'
import blogService from '../services/blogs'

const useBlogStore = create((set, get) => ({
  blogs: [],
  actions: {
    initialize: async () => {
      const blogs = await blogService.getAll()
      set({ blogs })
    },
    createBlog: async (blogObject, user) => {
      const createdBlog = await blogService.create(blogObject)
      const owner =
        typeof createdBlog.user === 'string'
          ? { id: createdBlog.user, username: user.username, name: user.name }
          : createdBlog.user

      set({ blogs: get().blogs.concat({ ...createdBlog, user: owner }) })
      return createdBlog
    },
    likeBlog: async blog => {
      const returnedBlog = await blogService.update(blog.id, {
        user: blog.user?.id ?? blog.user,
        likes: blog.likes + 1,
        author: blog.author,
        title: blog.title,
        url: blog.url,
      })
      set({
        blogs: get().blogs.map(b =>
          b.id === blog.id ? { ...returnedBlog, user: blog.user } : b,
        ),
      })
    },
    addComment: async (id, comment) => {
      const returnedBlog = await blogService.addComment(id, comment)
      set({ blogs: get().blogs.map(b => (b.id === id ? returnedBlog : b)) })
    },
    removeBlog: async id => {
      await blogService.remove(id)
      set({ blogs: get().blogs.filter(b => b.id !== id) })
    },
  },
}))

export const useBlogs = () => useBlogStore(state => state.blogs)

export const useBlogActions = () => useBlogStore(state => state.actions)
