import { useState } from 'react'
import { Box, Button, TextField } from '@mui/material'
import { useBlogActions } from '../stores/blogStore'
import { useNotify } from '../stores/notificationStore'

const CommentForm = ({ blogId }) => {
  const [comment, setComment] = useState('')
  const { addComment } = useBlogActions()
  const notify = useNotify()

  const handleSubmit = async event => {
    event.preventDefault()

    if (!comment.trim()) {
      return
    }

    try {
      await addComment(blogId, comment)
      setComment('')
    } catch {
      notify('could not add the comment', 'error')
    }
  }

  return (
    <Box
      component="form"
      onSubmit={handleSubmit}
      sx={{ display: 'flex', gap: 1 }}
    >
      <TextField
        label="comment"
        size="small"
        value={comment}
        onChange={({ target }) => setComment(target.value)}
      />
      <Button type="submit" variant="contained">
        add comment
      </Button>
    </Box>
  )
}

export default CommentForm