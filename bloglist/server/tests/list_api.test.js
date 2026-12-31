const { test, after, beforeEach, describe } = require('node:test')
const assert = require('node:assert')
const mongoose = require('mongoose')
const supertest = require('supertest')
const bcrypt = require('bcryptjs')
const app = require('../app')
const Blog = require('../models/blog')
const User = require('../models/user')

const api = supertest(app)

const initialBlogs = [
  {
    title: 'React patterns',
    author: 'Michael Chan',
    url: 'https://reactpatterns.com/',
    likes: 7,
  },
  {
    title: 'Aprendiendo Express',
    author: 'Josesito',
    url: 'http://example.com/express',
    likes: 3,
  },
]

const blogsInDb = async () => {
  const blogs = await Blog.find({})
  return blogs.map(b => b.toJSON())
}

const loginAs = async (username, password) => {
  const response = await api.post('/api/login').send({ username, password })
  return response.body.token
}

let token

beforeEach(async () => {
  await Blog.deleteMany({})
  await User.deleteMany({})

  const passwordHash = await bcrypt.hash('secreto', 10)
  const user = await new User({
    username: 'root',
    name: 'Root',
    passwordHash,
  }).save()

  const savedBlogs = await Blog.insertMany(
    initialBlogs.map(b => ({ ...b, user: user._id })),
  )
  user.blogs = savedBlogs.map(b => b._id)
  await user.save()

  token = await loginAs('root', 'secreto')
})

describe('viewing blogs', () => {
  test('blogs are returned as json', async () => {
    await api
      .get('/api/blogs')
      .expect(200)
      .expect('Content-Type', /application\/json/)
  })

  test('all blogs are returned', async () => {
    const response = await api.get('/api/blogs')
    assert.strictEqual(response.body.length, initialBlogs.length)
  })

  test('unique identifier property is named id', async () => {
    const response = await api.get('/api/blogs')
    const blog = response.body[0]

    assert.ok(blog.id)
    assert.strictEqual(blog._id, undefined)
  })

  test('blogs include the creator information', async () => {
    const response = await api.get('/api/blogs')
    assert.strictEqual(response.body[0].user.username, 'root')
  })
})

describe('adding a blog', () => {
  test('a valid blog can be added with a token', async () => {
    const newBlog = {
      title: 'Canonical string reduction',
      author: 'Edsger W. Dijkstra',
      url: 'http://example.com/canonical',
      likes: 12,
    }

    await api
      .post('/api/blogs')
      .set('Authorization', `Bearer ${token}`)
      .send(newBlog)
      .expect(201)
      .expect('Content-Type', /application\/json/)

    const blogsAtEnd = await blogsInDb()
    assert.strictEqual(blogsAtEnd.length, initialBlogs.length + 1)

    const titles = blogsAtEnd.map(b => b.title)
    assert(titles.includes('Canonical string reduction'))
  })

  test('fails with 401 if no token is provided', async () => {
    const newBlog = {
      title: 'Sin token',
      author: 'Alguien',
      url: 'http://example.com/sin-token',
    }

    await api.post('/api/blogs').send(newBlog).expect(401)

    const blogsAtEnd = await blogsInDb()
    assert.strictEqual(blogsAtEnd.length, initialBlogs.length)
  })

  test('likes defaults to 0 when missing', async () => {
    const newBlog = {
      title: 'Sin likes',
      author: 'Alguien',
      url: 'http://example.com/sin-likes',
    }

    const response = await api
      .post('/api/blogs')
      .set('Authorization', `Bearer ${token}`)
      .send(newBlog)
      .expect(201)

    assert.strictEqual(response.body.likes, 0)
  })

  test('fails with 400 if title is missing', async () => {
    const newBlog = { author: 'Alguien', url: 'http://example.com', likes: 1 }

    await api
      .post('/api/blogs')
      .set('Authorization', `Bearer ${token}`)
      .send(newBlog)
      .expect(400)

    const blogsAtEnd = await blogsInDb()
    assert.strictEqual(blogsAtEnd.length, initialBlogs.length)
  })

  test('fails with 400 if url is missing', async () => {
    const newBlog = { title: 'Sin url', author: 'Alguien', likes: 1 }

    await api
      .post('/api/blogs')
      .set('Authorization', `Bearer ${token}`)
      .send(newBlog)
      .expect(400)

    const blogsAtEnd = await blogsInDb()
    assert.strictEqual(blogsAtEnd.length, initialBlogs.length)
  })
})

describe('deletion of a blog', () => {
  test('succeeds with 204 when the creator deletes it', async () => {
    const blogsAtStart = await blogsInDb()
    const blogToDelete = blogsAtStart[0]

    await api
      .delete(`/api/blogs/${blogToDelete.id}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(204)

    const blogsAtEnd = await blogsInDb()
    assert.strictEqual(blogsAtEnd.length, initialBlogs.length - 1)
    assert(!blogsAtEnd.map(b => b.title).includes(blogToDelete.title))
  })

  test('fails with 401 if no token is provided', async () => {
    const blogsAtStart = await blogsInDb()

    await api.delete(`/api/blogs/${blogsAtStart[0].id}`).expect(401)

    const blogsAtEnd = await blogsInDb()
    assert.strictEqual(blogsAtEnd.length, initialBlogs.length)
  })

  test('fails with 403 if another user tries to delete it', async () => {
    const passwordHash = await bcrypt.hash('otraclave', 10)
    await new User({ username: 'otro', passwordHash }).save()
    const otherToken = await loginAs('otro', 'otraclave')

    const blogsAtStart = await blogsInDb()

    await api
      .delete(`/api/blogs/${blogsAtStart[0].id}`)
      .set('Authorization', `Bearer ${otherToken}`)
      .expect(403)

    const blogsAtEnd = await blogsInDb()
    assert.strictEqual(blogsAtEnd.length, initialBlogs.length)
  })
})

describe('updating a blog', () => {
  test('succeeds in updating the likes', async () => {
    const blogsAtStart = await blogsInDb()
    const blogToUpdate = blogsAtStart[0]
    const newLikes = blogToUpdate.likes + 1

    const response = await api
      .put(`/api/blogs/${blogToUpdate.id}`)
      .send({
        title: blogToUpdate.title,
        author: blogToUpdate.author,
        url: blogToUpdate.url,
        likes: newLikes,
      })
      .expect(200)
      .expect('Content-Type', /application\/json/)

    assert.strictEqual(response.body.likes, newLikes)

    const blogsAtEnd = await blogsInDb()
    const updated = blogsAtEnd.find(b => b.id === blogToUpdate.id)
    assert.strictEqual(updated.likes, newLikes)
  })
})

after(async () => {
  await mongoose.connection.close()
})
