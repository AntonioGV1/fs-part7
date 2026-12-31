import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { List, ListItem, Typography } from '@mui/material'
import userService from '../services/users'

const UserView = () => {
  const [users, setUsers] = useState(null)
  const { id } = useParams()

  useEffect(() => {
    userService.getAll().then(data => setUsers(data))
  }, [])

  if (users === null) {
    return null
  }

  const user = users.find(u => u.id === id)

  if (!user) {
    return <h2>404 - User not found</h2>
  }

  return (
    <div>
      <Typography variant="h4" component="h2" sx={{ marginTop: 2 }}>
        {user.name}
      </Typography>

      <Typography variant="h6" component="h3" sx={{ marginTop: 2 }}>
        added blogs
      </Typography>

      <List>
        {user.blogs.map(blog => (
          <ListItem key={blog.id}>
            <Link to={`/blogs/${blog.id}`}>{blog.title}</Link>
          </ListItem>
        ))}
      </List>
    </div>
  )
}

export default UserView