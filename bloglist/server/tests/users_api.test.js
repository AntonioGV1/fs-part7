const { test, after, beforeEach, describe } = require('node:test')
const assert = require('node:assert')
const mongoose = require('mongoose')
const supertest = require('supertest')
const bcrypt = require('bcryptjs')
const app = require('../app')
const User = require('../models/user')

const api = supertest(app)

const usersInDb = async () => {
  const users = await User.find({})
  return users.map(u => u.toJSON())
}

describe('when there is initially one user in db', () => {
    beforeEach(async () => {
      await User.deleteMany({})
      await User.syncIndexes()
      const passwordHash = await bcrypt.hash('secreto', 10)
      await new User({ username: 'root', passwordHash }).save()
    })

  test('creation succeeds with a fresh username', async () => {
    const usersAtStart = await usersInDb()

    const newUser = { username: 'josesito', name: 'Jose', password: 'clave123' }

    await api
      .post('/api/users')
      .send(newUser)
      .expect(201)
      .expect('Content-Type', /application\/json/)

    const usersAtEnd = await usersInDb()
    assert.strictEqual(usersAtEnd.length, usersAtStart.length + 1)
    assert(usersAtEnd.map(u => u.username).includes('josesito'))
  })

  test('creation fails with 400 if username is already taken', async () => {
    const usersAtStart = await usersInDb()

    const result = await api
      .post('/api/users')
      .send({ username: 'root', name: 'Otro', password: 'clave123' })
      .expect(400)
      .expect('Content-Type', /application\/json/)

    assert(result.body.error.includes('expected `username` to be unique'))

    const usersAtEnd = await usersInDb()
    assert.strictEqual(usersAtEnd.length, usersAtStart.length)
  })

  test('creation fails with 400 if username is too short', async () => {
    const usersAtStart = await usersInDb()

    const result = await api
      .post('/api/users')
      .send({ username: 'ab', password: 'clave123' })
      .expect(400)

    assert(result.body.error.includes('at least 3 characters'))

    const usersAtEnd = await usersInDb()
    assert.strictEqual(usersAtEnd.length, usersAtStart.length)
  })

  test('creation fails with 400 if password is too short', async () => {
    const usersAtStart = await usersInDb()

    const result = await api
      .post('/api/users')
      .send({ username: 'nuevo', password: 'ab' })
      .expect(400)

    assert(result.body.error.includes('at least 3 characters'))

    const usersAtEnd = await usersInDb()
    assert.strictEqual(usersAtEnd.length, usersAtStart.length)
  })

  test('creation fails with 400 if username or password is missing', async () => {
    const usersAtStart = await usersInDb()

    await api.post('/api/users').send({ password: 'clave123' }).expect(400)
    await api.post('/api/users').send({ username: 'sinclave' }).expect(400)

    const usersAtEnd = await usersInDb()
    assert.strictEqual(usersAtEnd.length, usersAtStart.length)
  })

  test('users are returned as json without passwordHash', async () => {
    const response = await api
      .get('/api/users')
      .expect(200)
      .expect('Content-Type', /application\/json/)

    assert.strictEqual(response.body.length, 1)
    assert.strictEqual(response.body[0].passwordHash, undefined)
  })
})

after(async () => {
  await mongoose.connection.close()
})