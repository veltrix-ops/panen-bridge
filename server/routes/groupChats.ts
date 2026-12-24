import { Hono } from 'hono'
import { and, desc, eq, inArray } from 'drizzle-orm'
import { requireAuth } from '../middleware/auth'
import type { AppEnv } from '../types'
import { db } from '../db/client'
import {
  groupChatMembers,
  groupChatMessages,
  groupChats,
  users,
} from '../db/schema'

export const groupChatRoutes = new Hono<AppEnv>()
groupChatRoutes.use('*', requireAuth)

async function isMember(chatId: string, userId: string) {
  const rows = await db
    .select({ chatId: groupChatMembers.chatId })
    .from(groupChatMembers)
    .where(and(eq(groupChatMembers.chatId, chatId), eq(groupChatMembers.userId, userId)))
    .limit(1)
  return Boolean(rows[0])
}

groupChatRoutes.get('/', async (c) => {
  const user = c.get('user')!
  const memberships = await db
    .select({ chatId: groupChatMembers.chatId })
    .from(groupChatMembers)
    .where(eq(groupChatMembers.userId, user.id))
  const chatIds = memberships.map((row) => row.chatId)
  if (chatIds.length === 0) return c.json({ data: [] })

  const chats = await db
    .select({
      id: groupChats.id,
      title: groupChats.title,
      requestId: groupChats.buyerRequestId,
      poolId: groupChats.panenPoolId,
      createdAt: groupChats.createdAt,
    })
    .from(groupChats)
    .where(inArray(groupChats.id, chatIds))
    .orderBy(desc(groupChats.updatedAt))

  const data = []
  for (const chat of chats) {
    const members = await db
      .select({ id: users.id, name: users.name, role: users.role })
      .from(groupChatMembers)
      .innerJoin(users, eq(groupChatMembers.userId, users.id))
      .where(eq(groupChatMembers.chatId, chat.id))
    const lastMessages = await db
      .select({ body: groupChatMessages.body, createdAt: groupChatMessages.createdAt })
      .from(groupChatMessages)
      .where(eq(groupChatMessages.chatId, chat.id))
      .orderBy(desc(groupChatMessages.createdAt))
      .limit(1)
    data.push({
      ...chat,
      counterpart: members.find((member) => member.id !== user.id)?.name ?? 'Anggota chat',
      lastMessage: lastMessages[0]?.body ?? null,
      lastMessageAt: lastMessages[0]?.createdAt ?? chat.createdAt,
    })
  }
  return c.json({ data })
})

groupChatRoutes.get('/:id', async (c) => {
  const chatId = c.req.param('id')
  const user = c.get('user')!
  if (!(await isMember(chatId, user.id))) {
    const exists = await db.select({ id: groupChats.id }).from(groupChats).where(eq(groupChats.id, chatId)).limit(1)
    return c.json(
      exists[0]
        ? { error: { code: 'FORBIDDEN', message: 'Anda bukan anggota chat ini.' } }
        : { error: { code: 'NOT_FOUND', message: 'Chat tidak ditemukan.' } },
      exists[0] ? 403 : 404,
    )
  }
  const chatRows = await db
    .select({
      id: groupChats.id,
      title: groupChats.title,
      requestId: groupChats.buyerRequestId,
      poolId: groupChats.panenPoolId,
      createdAt: groupChats.createdAt,
    })
    .from(groupChats)
    .where(eq(groupChats.id, chatId))
    .limit(1)
  return c.json({ data: chatRows[0] })
})

groupChatRoutes.get('/:id/messages', async (c) => {
  const chatId = c.req.param('id')
  const user = c.get('user')!
  if (!(await isMember(chatId, user.id))) {
    const exists = await db.select({ id: groupChats.id }).from(groupChats).where(eq(groupChats.id, chatId)).limit(1)
    return c.json(
      exists[0]
        ? { error: { code: 'FORBIDDEN', message: 'Anda bukan anggota chat ini.' } }
        : { error: { code: 'NOT_FOUND', message: 'Chat tidak ditemukan.' } },
      exists[0] ? 403 : 404,
    )
  }
  const messages = await db
    .select({
      id: groupChatMessages.id,
      senderId: groupChatMessages.senderUserId,
      senderName: users.name,
      body: groupChatMessages.body,
      createdAt: groupChatMessages.createdAt,
    })
    .from(groupChatMessages)
    .innerJoin(users, eq(groupChatMessages.senderUserId, users.id))
    .where(eq(groupChatMessages.chatId, chatId))
    .orderBy(groupChatMessages.createdAt)
  return c.json({ data: messages })
})

groupChatRoutes.post('/:id/messages', async (c) => {
  const chatId = c.req.param('id')
  const user = c.get('user')!
  if (!(await isMember(chatId, user.id))) {
    return c.json({ error: { code: 'FORBIDDEN', message: 'Anda bukan anggota chat ini.' } }, 403)
  }
  const body = await c.req.json().catch(() => null) as { body?: string } | null
  const message = body?.body?.trim()
  if (!message || message.length > 2000) {
    return c.json({ error: { code: 'VALIDATION_ERROR', message: 'Pesan harus berisi 1-2000 karakter.' } }, 400)
  }
  await db.insert(groupChatMessages).values({ chatId, senderUserId: user.id, body: message })
  return c.json({ data: { ok: true } }, 201)
})
