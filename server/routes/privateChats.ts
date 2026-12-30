/** Route chat pribadi (DM) antar dua user. */
import { Hono } from 'hono'
import type { Context } from 'hono'
import { zValidator } from '@hono/zod-validator'
import { and, asc, desc, eq, inArray, ne, or } from 'drizzle-orm'
import { z } from 'zod'
import { requireAuth } from '../middleware/auth.js'
import type { AppEnv } from '../types.js'
import { db } from '../db/client.js'
import {
  buyerRequests,
  groupChatMembers,
  groupChats,
  privateChatMessages,
  privateChats,
  users,
} from '../db/schema.js'

export const privateChatRoutes = new Hono<AppEnv>()
privateChatRoutes.use('*', requireAuth)

// user boleh ada di slot satu atau dua.
const participantFilter = (userId: string) =>
  or(eq(privateChats.userOneId, userId), eq(privateChats.userTwoId, userId))!

// Ambil chat hanya kalau user memang pesertanya.
async function getPrivateChatForUser(chatId: string, userId: string) {
  const rows = await db
    .select({
      id: privateChats.id,
      groupChatId: privateChats.groupChatId,
      userOneId: privateChats.userOneId,
      userTwoId: privateChats.userTwoId,
      requestId: groupChats.buyerRequestId,
      requestTitle: buyerRequests.title,
      poolId: groupChats.panenPoolId,
      createdAt: privateChats.createdAt,
    })
    .from(privateChats)
    .leftJoin(groupChats, eq(privateChats.groupChatId, groupChats.id))
    .leftJoin(buyerRequests, eq(groupChats.buyerRequestId, buyerRequests.id))
    .where(and(eq(privateChats.id, chatId), participantFilter(userId)))
    .limit(1)
  return rows[0]
}

// Bedain 404 (gak ada) dan 403 (bukan punya lo).
async function notFoundOrForbidden(c: Context<AppEnv>, chatId: string) {
  const rows = await db
    .select({ id: privateChats.id })
    .from(privateChats)
    .where(eq(privateChats.id, chatId))
    .limit(1)
  const exists = Boolean(rows[0])
  return c.json(
    exists
      ? { error: { code: 'FORBIDDEN', message: 'Anda bukan anggota percakapan pribadi ini.' } }
      : { error: { code: 'NOT_FOUND', message: 'Percakapan pribadi tidak ditemukan.' } },
    exists ? 403 : 404,
  )
}

// inbox: tiap chat dilengkapi lawan bicara, pesan terakhir, dan timestamp pesan masuk.
privateChatRoutes.get('/', async (c) => {
  const user = c.get('user')!
  const chats = await db
    .select({
      id: privateChats.id,
      groupChatId: privateChats.groupChatId,
      userOneId: privateChats.userOneId,
      userTwoId: privateChats.userTwoId,
      requestId: groupChats.buyerRequestId,
      requestTitle: buyerRequests.title,
      poolId: groupChats.panenPoolId,
      createdAt: privateChats.createdAt,
    })
    .from(privateChats)
    .leftJoin(groupChats, eq(privateChats.groupChatId, groupChats.id))
    .leftJoin(buyerRequests, eq(groupChats.buyerRequestId, buyerRequests.id))
    .where(participantFilter(user.id))
    .orderBy(desc(privateChats.updatedAt))

  const data = []
  // N+1 query per chat; aman selama jumlah chat masih kecil.
  for (const chat of chats) {
    const otherUserId = chat.userOneId === user.id ? chat.userTwoId : chat.userOneId
    const [otherUsers, lastMessages, incoming] = await Promise.all([
      db.select({ id: users.id, name: users.name, role: users.role }).from(users).where(eq(users.id, otherUserId)).limit(1),
      db
        .select({ body: privateChatMessages.body, createdAt: privateChatMessages.createdAt })
        .from(privateChatMessages)
        .where(eq(privateChatMessages.chatId, chat.id))
        .orderBy(desc(privateChatMessages.createdAt))
        .limit(1),
      db
        .select({ createdAt: privateChatMessages.createdAt })
        .from(privateChatMessages)
        .where(and(eq(privateChatMessages.chatId, chat.id), ne(privateChatMessages.senderUserId, user.id)))
        .orderBy(desc(privateChatMessages.createdAt))
        .limit(100),
    ])
    const counterpart = otherUsers[0]
    data.push({
      id: chat.id,
      groupChatId: chat.groupChatId,
      requestId: chat.requestId,
      requestTitle: chat.requestTitle,
      poolId: chat.poolId,
      counterpart: counterpart?.name ?? 'Anggota chat',
      members: counterpart ? [{ ...counterpart }] : [],
      incomingAt: incoming.map((row) => row.createdAt),
      lastMessage: lastMessages[0]?.body ?? null,
      lastMessageAt: lastMessages[0]?.createdAt ?? chat.createdAt,
    })
  }
  return c.json({ data })
})

// mulai DM (atau pakai yang sudah ada). Admin gak ikut.
privateChatRoutes.post(
  '/',
  zValidator(
    'json',
    z.object({ groupChatId: z.string().uuid().optional(), userId: z.string().uuid() }),
  ),
  async (c) => {
    const user = c.get('user')!
    if (user.role === 'admin') {
      return c.json({ error: { code: 'FORBIDDEN', message: 'Admin tidak dapat memulai percakapan.' } }, 403)
    }
    const { groupChatId, userId: otherUserId } = c.req.valid('json')
    if (otherUserId === user.id) {
      return c.json({ error: { code: 'VALIDATION_ERROR', message: 'Pilih anggota lain untuk chat pribadi.' } }, 400)
    }

    const otherUsers = await db
      .select({ id: users.id, role: users.role, accountStatus: users.accountStatus })
      .from(users)
      .where(eq(users.id, otherUserId))
      .limit(1)
    const otherUser = otherUsers[0]
    if (!otherUser || otherUser.accountStatus !== 'active') {
      return c.json({ error: { code: 'NOT_FOUND', message: 'Pengguna tidak ditemukan atau tidak aktif.' } }, 404)
    }
    if (otherUser.role === 'admin') {
      return c.json({ error: { code: 'VALIDATION_ERROR', message: 'Admin tidak dapat menjadi lawan bicara.' } }, 400)
    }

    // kalau dimulai dari grup, dua-duanya wajib anggota grup itu.
    if (groupChatId) {
      const group = await db
        .select({ id: groupChats.id })
        .from(groupChats)
        .where(eq(groupChats.id, groupChatId))
        .limit(1)
      if (!group[0]) {
        return c.json({ error: { code: 'NOT_FOUND', message: 'Group chat tidak ditemukan.' } }, 404)
      }
      const members = await db
        .select({ userId: groupChatMembers.userId })
        .from(groupChatMembers)
        .where(
          and(
            eq(groupChatMembers.chatId, groupChatId),
            inArray(groupChatMembers.userId, [user.id, otherUserId]),
          ),
        )
      if (members.length !== 2) {
        return c.json({ error: { code: 'FORBIDDEN', message: 'Chat pribadi hanya dapat dimulai dengan anggota grup yang sama.' } }, 403)
      }
    }

    // urutan ID dibakukan biar satu pasangan cuma punya satu chat.
    const [userOneId, userTwoId] = [user.id, otherUserId].sort()
    const outcome = await db.transaction(async (tx) => {
      await tx
        // lock baris kedua user supaya request barengan gak bikin chat dobel.
        .select({ id: users.id })
        .from(users)
        .where(inArray(users.id, [userOneId, userTwoId]))
        .orderBy(asc(users.id))
        .for('update')
      const existing = await tx
        .select({ id: privateChats.id })
        .from(privateChats)
        .where(
          and(
            eq(privateChats.userOneId, userOneId),
            eq(privateChats.userTwoId, userTwoId),
          ),
        )
        .orderBy(desc(privateChats.updatedAt))
        .limit(1)
      if (existing[0]) return { id: existing[0].id, status: 200 as const }

      const created = await tx
        .insert(privateChats)
        .values({ groupChatId: groupChatId ?? null, userOneId, userTwoId, createdByUserId: user.id })
        .$returningId()
      return { id: created[0].id, status: 201 as const }
    })
    return c.json({ data: { id: outcome.id } }, outcome.status)
  },
)

// detail chat + daftar peserta.
privateChatRoutes.get('/:id', async (c) => {
  const user = c.get('user')!
  const chat = await getPrivateChatForUser(c.req.param('id'), user.id)
  if (!chat) return notFoundOrForbidden(c, c.req.param('id'))

  const participants = await db
    .select({ id: users.id, name: users.name, role: users.role })
    .from(users)
    .where(inArray(users.id, [chat.userOneId, chat.userTwoId]))
  const counterpart = participants.find((member) => member.id !== user.id)
  return c.json({
    data: {
      id: chat.id,
      groupChatId: chat.groupChatId,
      requestId: chat.requestId,
      requestTitle: chat.requestTitle,
      poolId: chat.poolId,
      createdAt: chat.createdAt,
      counterpart: counterpart?.name ?? 'Anggota chat',
      members: participants,
    },
  })
})

// riwayat pesan, urut dari yang paling lama.
privateChatRoutes.get('/:id/messages', async (c) => {
  const user = c.get('user')!
  const chatId = c.req.param('id')
  if (!(await getPrivateChatForUser(chatId, user.id))) return notFoundOrForbidden(c, chatId)
  const messages = await db
    .select({
      id: privateChatMessages.id,
      senderId: privateChatMessages.senderUserId,
      senderName: users.name,
      body: privateChatMessages.body,
      createdAt: privateChatMessages.createdAt,
    })
    .from(privateChatMessages)
    .innerJoin(users, eq(privateChatMessages.senderUserId, users.id))
    .where(eq(privateChatMessages.chatId, chatId))
    .orderBy(privateChatMessages.createdAt)
  return c.json({ data: messages })
})

privateChatRoutes.post(
  // kirim pesan, sekalian bump updatedAt biar chat naik ke atas inbox.
  '/:id/messages',
  zValidator('json', z.object({ body: z.string().trim().min(1).max(2000) })),
  async (c) => {
    const user = c.get('user')!
    const chatId = c.req.param('id')
    if (!(await getPrivateChatForUser(chatId, user.id))) return notFoundOrForbidden(c, chatId)
    const { body } = c.req.valid('json')
    await db.insert(privateChatMessages).values({ chatId, senderUserId: user.id, body })
    await db.update(privateChats).set({ updatedAt: new Date() }).where(eq(privateChats.id, chatId))
    return c.json({ data: { ok: true } }, 201)
  },
)
