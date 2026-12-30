-- Migrasi chat pribadi 1-on-1, selalu nempel ke grup asalnya.
CREATE TABLE IF NOT EXISTS private_chats (
  id CHAR(36) NOT NULL,
  group_chat_id CHAR(36) NOT NULL,
  user_one_id CHAR(36) NOT NULL,
  user_two_id CHAR(36) NOT NULL,
  created_by_user_id CHAR(36) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  -- Satu pasangan user cuma punya satu chat per grup, urutan user_one/user_two harus konsisten dari aplikasi.
  UNIQUE KEY uq_private_chats_group_pair (group_chat_id, user_one_id, user_two_id),
  KEY idx_private_chats_user_one (user_one_id),
  KEY idx_private_chats_user_two (user_two_id),
  -- Guard biar orang nggak bisa chat sama dirinya sendiri.
  CONSTRAINT chk_private_chats_distinct_users CHECK (user_one_id <> user_two_id),
  CONSTRAINT fk_private_chats_group FOREIGN KEY (group_chat_id) REFERENCES group_chats (id) ON DELETE CASCADE,
  CONSTRAINT fk_private_chats_user_one FOREIGN KEY (user_one_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_private_chats_user_two FOREIGN KEY (user_two_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_private_chats_creator FOREIGN KEY (created_by_user_id) REFERENCES users (id)
) ENGINE = InnoDB;

-- Isi pesannya, ikut kehapus kalau chat induknya dihapus.
CREATE TABLE IF NOT EXISTS private_chat_messages (
  id CHAR(36) NOT NULL,
  chat_id CHAR(36) NOT NULL,
  sender_user_id CHAR(36) NOT NULL,
  body TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  -- Index buat load pesan per chat, urut waktu.
  KEY idx_private_chat_messages_chat (chat_id, created_at),
  CONSTRAINT fk_private_chat_messages_chat FOREIGN KEY (chat_id) REFERENCES private_chats (id) ON DELETE CASCADE,
  CONSTRAINT fk_private_chat_messages_sender FOREIGN KEY (sender_user_id) REFERENCES users (id)
) ENGINE = InnoDB;
