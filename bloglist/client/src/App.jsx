import { useState, useEffect } from 'react'
import {
  Routes,
  Route,
  Navigate,
  useNavigate,
  useLocation,
  useMatch,
} from 'react-router-dom'

import { Container } from '@mui/material'
import BlogList from './components/BlogList'
import BlogView from './components/BlogView'
import BlogForm from './components/BlogForm'
import LoginForm from './components/LoginForm'
import Navigation from './components/Navigation'
import Notification from './components/Notification'
import ErrorBoundary from './components/ErrorBoundary'
import { useNotify } from './stores/notificationStore'
import { useBlogs, useBlogActions } from './stores/blogStore'
import blogService from './services/blogs'
import loginService from './services/login'

const App = () => {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [user, setUser] = useState(null)

  const blogs = useBlogs()
  const { initialize, createBlog, likeBlog, removeBlog } = useBlogActions()

  const navigate = useNavigate()
  const notify = useNotify()
  const location = useLocation()

  useEffect(() => {
    initialize()
  }, [initialize])

  useEffect(() => {
    try {
      const loggedUserJSON = window.localStorage.getItem('loggedBlogappUser')
      if (loggedUserJSON) {
        const user = JSON.parse(loggedUserJSON)
        setUser(user)
        blogService.setToken(user.token)
      }
    } catch {
      window.localStorage.removeItem('loggedBlogappUser')
    }
  }, [])

  const handleLogin = async event => {
    event.preventDefault()

    try {
      const loggedUser = await loginService.login({ username, password })
      window.localStorage.setItem(
        'loggedBlogappUser',
        JSON.stringify(loggedUser),
      )
      blogService.setToken(loggedUser.token)
      setUser(loggedUser)
      setUsername('')
      setPassword('')
      navigate('/')
    } catch {
      notify('wrong username or password', 'error')
    }
  }

  const handleLogout = () => {
    window.localStorage.removeItem('loggedBlogappUser')
    blogService.setToken(null)
    setUser(null)
    navigate('/')
  }

  const handleCreate = async blogObject => {
    try {
      const createdBlog = await createBlog(blogObject, user)
      notify(`a new blog ${createdBlog.title} by ${createdBlog.author} added`)
      navigate('/')
      return true
    } catch (error) {
      const message = error.response?.data?.error || 'could not create the blog'
      notify(message, 'error')
      return false
    }
  }

  const handleLike = async blog => {
    try {
      await likeBlog(blog)
    } catch {
      notify('could not like the blog', 'error')
    }
  }

  const handleRemove = async blog => {
    if (!window.confirm(`Remove blog ${blog.title} by ${blog.author}`)) {
      return
    }

    try {
      await removeBlog(blog.id)
      notify(`blog ${blog.title} removed`)
      navigate('/')
    } catch (error) {
      const message = error.response?.data?.error || 'could not remove the blog'
      notify(message, 'error')
    }
  }

  const match = useMatch('/blogs/:id')
  const blog = match ? blogs.find(b => b.id === match.params.id) : null

  return (
    <Container>
      <Navigation user={user} handleLogout={handleLogout} />

      <Notification />

      <ErrorBoundary key={location.pathname}>
        <Routes>
          <Route path="/" element={<BlogList blogs={blogs} />} />

          <Route
            path="/login"
            element={
              user ? (
                <Navigate replace to="/" />
              ) : (
                <LoginForm
                  username={username}
                  password={password}
                  handleUsernameChange={({ target }) =>
                    setUsername(target.value)
                  }
                  handlePasswordChange={({ target }) =>
                    setPassword(target.value)
                  }
                  handleSubmit={handleLogin}
                />
              )
            }
          />

          <Route
            path="/blogs/:id"
            element={
              <BlogView
                blog={blog}
                user={user}
                likeBlog={handleLike}
                removeBlog={handleRemove}
              />
            }
          />

          <Route
            path="/create"
            element={
              user ? (
                <BlogForm createBlog={handleCreate} />
              ) : (
                <Navigate replace to="/login" />
              )
            }
          />
          <Route path="*" element={<h2>404 - Page not found</h2>} />
        </Routes>
      </ErrorBoundary>
    </Container>
  )
}

export default App