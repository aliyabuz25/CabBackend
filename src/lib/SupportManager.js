const Storage = require('./Storage');

class SupportManager {
    constructor(io) {
        this.io = io;
        this.storage = new Storage('chats.json');
        this.activeChats = new Map(); // userId -> { messages: [], lastMessageAt, userName }
        this.init();
    }

    async init() {
        const savedChats = await this.storage.read();
        if (Array.isArray(savedChats)) {
            savedChats.forEach(chat => {
                if (chat.userId) {
                    this.activeChats.set(chat.userId, {
                        messages: chat.messages || [],
                        userName: chat.userName,
                        lastMessageAt: chat.lastMessageAt
                    });
                }
            });
        }
    }

    async addMessage(userId, messageData) {
        if (!this.activeChats.has(userId)) {
            this.activeChats.set(userId, {
                messages: [],
                userName: messageData.userName || 'Kullanıcı',
                lastMessageAt: new Date().toISOString()
            });
        }

        const chat = this.activeChats.get(userId);
        const msg = {
            ...messageData,
            timestamp: new Date().toISOString()
        };

        chat.messages.push(msg);
        chat.lastMessageAt = msg.timestamp;

        // Save to file
        const allChats = await this.getPersistentFormat();
        await this.storage.write(allChats);

        // Notify the admin panel
        this.io.emit('support-event', { type: 'new-message', userId, message: msg });

        if (msg.isAdmin) {
            this.io.to(userId).emit('receive-support-message', msg);
        }

        return msg;
    }

    async getPersistentFormat() {
        const chats = [];
        for (let [userId, data] of this.activeChats) {
            chats.push({ userId, ...data });
        }
        return chats;
    }

    getChats() {
        return Object.fromEntries(this.activeChats);
    }

    getChatHistory(userId) {
        return this.activeChats.get(userId)?.messages || [];
    }
}

module.exports = SupportManager;
