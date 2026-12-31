import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import {
  Card,
  CardContent,
  Divider,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  Typography,
} from '@mui/material'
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
    <Card sx={{ marginTop: 2 }}>
      <CardContent>
        <Typography variant="h4" component="h2" gutterBottom>
          {user.name}
        </Typography>

        <Typography variant="h6" component="h3">
          added blogs
        </Typography>

        <List>
          {user.blogs.map(blog => (
            <ListItem key={blog.id} disablePadding>
              <ListItemButton component={Link} to={`/blogs/${blog.id}`}>
                <ListItemText primary={blog.title} />
              </ListItemButton>
              <Divider />
            </ListItem>
          ))}
        </List>
      </CardContent>
    </Card>
  )
}

export default UserView