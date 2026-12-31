const key = 'loggedBlogappUser'

const getUser = () => {
  try {
    return JSON.parse(window.localStorage.getItem(key))
  } catch {
    window.localStorage.removeItem(key)
    return null
  }
}

const saveUser = user => {
  window.localStorage.setItem(key, JSON.stringify(user))
}

const removeUser = () => {
  window.localStorage.removeItem(key)
}

export default { getUser, saveUser, removeUser }