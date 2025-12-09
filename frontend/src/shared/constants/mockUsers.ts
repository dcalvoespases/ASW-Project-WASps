/**
 * Mock users para testing sin backend real
 * Estructura con username y un "API key" (simulado como token)
 */
export interface MockUser {
  id: number
  username: string
  email: string
  name: string
  token: string // Token simulado para testing
}

export const MOCK_USERS: MockUser[] = [
  {
    id: 1,
    username: 'user1',
    email: 'dacaes02@gmail.com',
    name: 'Usuario 1',
    token: 'mock-token-user1-abc123def456',
  },
  {
    id: 2,
    username: 'user2',
    email: 'dcalvoespases@gmail.com',
    name: 'Usuario 2',
    token: 'mock-token-user2-xyz789uvw456',
  },
]

/**
 * Obtener usuario por username
 */
export const getMockUserByUsername = (username: string): MockUser | undefined => {
  return MOCK_USERS.find(user => user.username === username)
}

/**
 * Obtener usuario por token
 */
export const getMockUserByToken = (token: string): MockUser | undefined => {
  return MOCK_USERS.find(user => user.token === token)
}
