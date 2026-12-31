import { Component } from 'react'
import { Alert } from '@mui/material'

class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  componentDidCatch(error, info) {
    console.error('ErrorBoundary caught an error', error, info)
  }

  render() {
    if (this.state.hasError) {
      return (
        <Alert severity="error" sx={{ marginTop: 2 }}>
          Something went wrong. Please try again.
        </Alert>
      )
    }

    return this.props.children
  }
}

export default ErrorBoundary
