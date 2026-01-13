const fs = require('fs').promises;
const path = require('path');

class Storage {
    constructor(filename) {
        this.filePath = path.resolve(__dirname, '../../', filename);
    }

    async read() {
        try {
            const raw = await fs.readFile(this.filePath, 'utf8');
            return JSON.parse(raw);
        } catch (error) {
            if (error.code === 'ENOENT') return [];
            throw error;
        }
    }

    async write(data) {
        await fs.writeFile(this.filePath, JSON.stringify(data, null, 2));
    }

    async push(item) {
        const data = await this.read();
        data.push(item);
        await this.write(data);
    }

    async update(predicate, updateFn) {
        const data = await this.read();
        const index = data.findIndex(predicate);
        if (index !== -1) {
            updateFn(data[index]);
            await this.write(data);
            return data[index];
        }
        return null;
    }
}

module.exports = Storage;
