/**
 * Counting semaphore.
 *
 * Zoho Recruit enforces a *concurrency* limit rather than a per-minute rate
 * limit (5 simultaneous calls on Free, 20 on Enterprise). Queueing locally is
 * cheaper than absorbing CONCURRENCY_LIMIT_EXCEEDED and retrying.
 */
export class Semaphore {
  #available

  #queue = []

  constructor(limit) {
    this.#available = Math.max(1, limit)
  }

  acquire() {
    if (this.#available > 0) {
      this.#available -= 1
      return Promise.resolve()
    }

    return new Promise((resolve) => this.#queue.push(resolve))
  }

  release() {
    const next = this.#queue.shift()
    if (next) next()
    else this.#available += 1
  }

  async run(task) {
    await this.acquire()
    try {
      return await task()
    } finally {
      this.release()
    }
  }
}

export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

export default Semaphore
