-- Chat bebas: group dan private chat gak wajib nempel ke permintaan pembeli / grup lagi, jadi FK-nya boleh NULL.
ALTER TABLE group_chats MODIFY buyer_request_id CHAR(36) NULL;
ALTER TABLE private_chats MODIFY group_chat_id CHAR(36) NULL;
