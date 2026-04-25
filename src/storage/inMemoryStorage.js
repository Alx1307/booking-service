class ProcessStateStore {
    constructor() {
        this.store = new Map();
    }

    get(processId) {
        return this.store.get(processId);
    }

    set(processId, state) {
        this.store.set(processId, state);
    }

    has(processId) {
        return this.store.has(processId);
    }

    delete(processId) {
        return this.store.delete(processId);
    }

    clear() {
        this.store.clear();
    }

    getAll() {
        return Object.fromEntries(this.store);
    }
}

class IdempotencyStore {
    constructor() {
        this.store = new Map();
    }

    get(key) {
        return this.store.get(key);
    }

    set(key, value) {
        this.store.set(key, value);
    }

    has(key) {
        return this.store.has(key);
    }

    clear() {
        this.store.clear();
    }
}

export const processStore = new ProcessStateStore();
export const idempotencyStore = new IdempotencyStore();