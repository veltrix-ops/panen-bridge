/** API group chat: list, buat grup, kelola anggota, dan kirim/baca pesan. */
import { Hono } from 'hono'
import type { Context } from 'hono'
import { zValidator } from '@hono/zod-validator'
import { and, desc, eq, inArray, ne } from 'drizzle-orm'
import { z } from 'zod'
import { requireAuth } from '../middleware/auth.js'
import type { AppEnv } from '../types.js'
import { db } from '../db/client.js'
import {
  buyerProfiles,
  buyerRequests,
  groupChatMembers,
  groupChatMessages,
  groupChats,
  supplierOffers,
  supplierProfiles,
  users,
} from '../db/schema.js'
import { CHAT_ELIGIBLE_OFFER_STATUSES } from '../../shared/status.js'

export const groupChatRoutes = new Hono<AppEnv>()
groupChatRoutes.use('*', requireAuth)

type ChatMemberRole = 'buyer' | 'supplier' | 'service_provider'

/** role yang boleh jadi anggota chat (admin gak termasuk) */
function chatMemberRole(role: string): ChatMemberRole | null {
  return role === 'buyer' || role === 'supplier' || role === 'service_provider' ? role : null
}

/** cek keanggotaan, dipakai sebagai guard akses */
async function isMember(chatId: string, userId: string) {
  const rows = await db
    .select({ chatId: groupChatMembers.chatId })
    .from(groupChatMembers)
    .where(and(eq(groupChatMembers.chatId, chatId), eq(groupChatMembers.userId, userId)))
    .limit(1)
  return Boolean(rows[0])
}

async function getMembers(chatId: string) {
  return db
    .select({ id: users.id, name: users.name, role: users.role })
    .from(groupChatMembers)
    .innerJoin(users, eq(groupChatMembers.userId, users.id))
    .where(eq(groupChatMembers.chatId, chatId))
}

/** chat yang request-nya punya buyer ini; chat bebas (tanpa request) gak akan ketemu */
async function getBuyerOwnedChat(chatId: string, userId: string) {
  const rows = await db
    .select({
      id: groupChats.id,
      buyerRequestId: groupChats.buyerRequestId,
      poolId: groupChats.panenPoolId,
    })
    .from(groupChats)
    .leftJoin(buyerRequests, eq(groupChats.buyerRequestId, buyerRequests.id))
    .innerJoin(buyerProfiles, eq(buyerRequests.buyerProfileId, buyerProfiles.id))
    .where(and(eq(groupChats.id, chatId), eq(buyerProfiles.userId, userId)))
    .limit(1)
  return rows[0]
}

/** supplier aktif yang punya offer di pool ini dan belum masuk grup */
async function eligibleSuppliers(poolId: string, chatId: string) {
  const [offers, memberships] = await Promise.all([
    db
      .selectDistinct({ id: users.id, name: users.name, role: users.role })
      .from(supplierOffers)
      .innerJoin(supplierProfiles, eq(supplierOffers.supplierProfileId, supplierProfiles.id))
      .innerJoin(users, eq(supplierProfiles.userId, users.id))
      .where(
        and(
          eq(supplierOffers.panenPoolId, poolId),
          inArray(supplierOffers.status, [...CHAT_ELIGIBLE_OFFER_STATUSES]),
          eq(users.role, 'supplier'),
          eq(users.accountStatus, 'active'),
        ),
      ),
    db
      .select({ userId: groupChatMembers.userId })
      .from(groupChatMembers)
      .where(eq(groupChatMembers.chatId, chatId)),
  ])
  const existing = new Set(memberships.map((member) => member.userId))
  return offers.filter((supplier) => !existing.has(supplier.id))
}

/** judul lawan bicara = nama anggota selain diri sendiri */
function counterpartLabel(members: { id: string; name: string }[], currentUserId: string): string {
  const others = members.filter((member) => member.id !== currentUserId)
  return others.map((member) => member.name).join(', ') || 'Anggota chat'
}

/** bedakan 403 (chat ada, bukan anggota) dan 404 (chat gak ada) */
async function forbiddenOrNotFound(c: Context<AppEnv>, chatId: string) {
  const exists = await db.select({ id: groupChats.id }).from(groupChats).where(eq(groupChats.id, chatId)).limit(1)
  return c.json(
    exists[0]
      ? { error: { code: 'FORBIDDEN', message: 'Anda bukan anggota chat ini.' } }
      : { error: { code: 'NOT_FOUND', message: 'Chat tidak ditemukan.' } },
    exists[0] ? 403 : 404,
  )
}

/* daftar chat milik user, yang terakhir di-update di atas */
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
      requestTitle: buyerRequests.title,
      poolId: groupChats.panenPoolId,
      createdAt: groupChats.createdAt,
    })
    .from(groupChats)
    .leftJoin(buyerRequests, eq(groupChats.buyerRequestId, buyerRequests.id))
    .where(inArray(groupChats.id, chatIds))
    .orderBy(desc(groupChats.updatedAt))

  const data = []
  for (const chat of chats) {
    const members = await getMembers(chat.id)
    const lastMessages = await db
      .select({ body: groupChatMessages.body, createdAt: groupChatMessages.createdAt })
      .from(groupChatMessages)
      .where(eq(groupChatMessages.chatId, chat.id))
      .orderBy(desc(groupChatMessages.createdAt))
      .limit(1)
    /** Waktu pesan dari anggota lain; browser menghitung yang belum dilihat. */
    const incoming = await db
      .select({ createdAt: groupChatMessages.createdAt })
      .from(groupChatMessages)
      .where(and(eq(groupChatMessages.chatId, chat.id), ne(groupChatMessages.senderUserId, user.id)))
      .orderBy(desc(groupChatMessages.createdAt))
      .limit(100)
    data.push({
      ...chat,
      incomingAt: incoming.map((row) => row.createdAt),
      counterpart: counterpartLabel(members, user.id),
      members,
      lastMessage: lastMessages[0]?.body ?? null,
      lastMessageAt: lastMessages[0]?.createdAt ?? chat.createdAt,
    })
  }
  return c.json({ data })
})

/* buat grup bebas berdua, gak terikat request */
groupChatRoutes.post(
  '/',
  zValidator(
    'json',
    z.object({
      userId: z.string().uuid(),
      title: z.string().trim().min(1).max(160).optional(),
    }),
  ),
  async (c) => {
    const user = c.get('user')!
    if (user.role === 'admin') {
      return c.json({ error: { code: 'FORBIDDEN', message: 'Admin tidak dapat membuat percakapan.' } }, 403)
    }

    const { userId, title } = c.req.valid('json')
    if (userId === user.id) {
      return c.json({ error: { code: 'VALIDATION_ERROR', message: 'Pilih pengguna lain untuk grup.' } }, 400)
    }

    const targetRows = await db
      .select({ id: users.id, name: users.name, role: users.role, accountStatus: users.accountStatus })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1)
    const target = targetRows[0]
    if (!target || target.accountStatus !== 'active') {
      return c.json({ error: { code: 'NOT_FOUND', message: 'Pengguna tidak ditemukan atau tidak aktif.' } }, 404)
    }
    if (target.role === 'admin') {
      return c.json({ error: { code: 'VALIDATION_ERROR', message: 'Admin tidak dapat ditambahkan ke grup.' } }, 400)
    }
    const creatorRole = chatMemberRole(user.role)
    const targetRole = chatMemberRole(target.role)
    if (!creatorRole || !targetRole) {
      return c.json({ error: { code: 'VALIDATION_ERROR', message: 'Role pengguna tidak dapat menjadi anggota grup.' } }, 400)
    }

    const groupTitle = title ?? `${user.name} & ${target.name}`.slice(0, 160)
    const created = await db.transaction(async (tx) => {
      const rows = await tx
        .insert(groupChats)
        .values({
          buyerRequestId: null,
          panenPoolId: null,
          title: groupTitle,
          createdByUserId: user.id,
        })
        .$returningId()
      const chatId = rows[0].id
      await tx
        .insert(groupChatMembers)
        .values({ chatId, userId: user.id, memberRole: creatorRole })
      await tx
        .insert(groupChatMembers)
        .values({ chatId, userId: target.id, memberRole: targetRole })
      return chatId
    })

    return c.json({ data: { id: created, title: groupTitle } }, 201)
  },
)

/* daftar supplier yang bisa diundang */
groupChatRoutes.get('/:id/candidates', async (c) => {
  const user = c.get('user')!
  if (user.role !== 'buyer') {
    return c.json({ error: { code: 'FORBIDDEN', message: 'Hanya Buyer pemilik request yang dapat mengelola anggota.' } }, 403)
  }
  const chat = await getBuyerOwnedChat(c.req.param('id'), user.id)
  if (!chat || !chat.poolId) {
    return c.json({ error: { code: 'NOT_FOUND', message: 'Group chat tidak ditemukan.' } }, 404)
  }
  return c.json({ data: await eligibleSuppliers(chat.poolId, chat.id) })
})

/* buyer pemilik request menambah supplier ke grup */
groupChatRoutes.post(
  '/:id/members',
  zValidator('json', z.object({ userId: z.string().uuid() })),
  async (c) => {
    const user = c.get('user')!
    if (user.role !== 'buyer') {
      return c.json({ error: { code: 'FORBIDDEN', message: 'Hanya Buyer pemilik request yang dapat mengelola anggota.' } }, 403)
    }
    const chat = await getBuyerOwnedChat(c.req.param('id'), user.id)
    if (!chat || !chat.poolId) {
      return c.json({ error: { code: 'NOT_FOUND', message: 'Group chat tidak ditemukan.' } }, 404)
    }
    const poolId = chat.poolId
    const { userId } = c.req.valid('json')
    /** lock row chat biar undangan dobel gak lolos barengan */
    const result = await db.transaction(async (tx) => {
      await tx
        .select({ id: groupChats.id })
        .from(groupChats)
        .where(eq(groupChats.id, chat.id))
        .for('update')
      const membership = await tx
        .select({ userId: groupChatMembers.userId })
        .from(groupChatMembers)
        .where(and(eq(groupChatMembers.chatId, chat.id), eq(groupChatMembers.userId, userId)))
        .limit(1)
      if (membership[0]) return 'already-member'
      const isEligible = (await eligibleSuppliers(poolId, chat.id)).some(
        (supplier) => supplier.id === userId,
      )
      if (!isEligible) return 'ineligible'
      await tx.insert(groupChatMembers).values({
        chatId: chat.id,
        userId,
        memberRole: 'supplier',
      })
      return 'added'
    })
    if (result !== 'added') {
      return c.json(
        result === 'already-member'
          ? { error: { code: 'ALREADY_MEMBER', message: 'Pemasok sudah menjadi anggota grup.' } }
          : { error: { code: 'INELIGIBLE_MEMBER', message: 'Pemasok harus memiliki penawaran aktif pada permintaan ini.' } },
        409,
      )
    }
    return c.json({ data: { ok: true } }, 201)
  },
)

/* detail satu chat + anggotanya */
groupChatRoutes.get('/:id', async (c) => {
  const chatId = c.req.param('id')
  const user = c.get('user')!
  if (!(await isMember(chatId, user.id))) {
    return forbiddenOrNotFound(c, chatId)
  }
  const chatRows = await db
    .select({
      id: groupChats.id,
      title: groupChats.title,
      requestId: groupChats.buyerRequestId,
      requestTitle: buyerRequests.title,
      poolId: groupChats.panenPoolId,
      createdAt: groupChats.createdAt,
    })
    .from(groupChats)
    .leftJoin(buyerRequests, eq(groupChats.buyerRequestId, buyerRequests.id))
    .where(eq(groupChats.id, chatId))
    .limit(1)
  const chat = chatRows[0]
  if (!chat) {
    return c.json({ error: { code: 'NOT_FOUND', message: 'Chat tidak ditemukan.' } }, 404)
  }
  const members = await getMembers(chatId)
  return c.json({
    data: {
      ...chat,
      members,
      counterpart: counterpartLabel(members, user.id),
    },
  })
})

/* semua pesan, dari yang paling lama */
groupChatRoutes.get('/:id/messages', async (c) => {
  const chatId = c.req.param('id')
  const user = c.get('user')!
  if (!(await isMember(chatId, user.id))) {
    return forbiddenOrNotFound(c, chatId)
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

/* kirim pesan, maksimal 2000 karakter */
groupChatRoutes.post('/:id/messages', async (c) => {
  const chatId = c.req.param('id')
  const user = c.get('user')!
  if (!(await isMember(chatId, user.id))) {
    return c.json({ error: { code: 'FORBIDDEN', message: 'Anda bukan anggota chat ini.' } }, 403)
  }
  const body = (await c.req.json().catch(() => null)) as { body?: string } | null
  const message = body?.body?.trim()
  if (!message || message.length > 2000) {
    return c.json({ error: { code: 'VALIDATION_ERROR', message: 'Pesan harus berisi 1-2000 karakter.' } }, 400)
  }
  await db.insert(groupChatMessages).values({ chatId, senderUserId: user.id, body: message })
  return c.json({ data: { ok: true } }, 201)
})
