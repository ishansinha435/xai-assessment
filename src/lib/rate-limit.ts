type RateLimitStore = Map<string, { count: number; resetAt: number }>

const store: RateLimitStore = new Map()

export interface RateLimitConfig {
  interval: number
  limit: number
}

export interface RateLimitResult {
  success: boolean
  limit: number
  remaining: number
  reset: number
}

export function rateLimit(
  identifier: string,
  config: RateLimitConfig
): RateLimitResult {
  const now = Date.now()
  const record = store.get(identifier)

  if (!record || now > record.resetAt) {
    const resetAt = now + config.interval
    store.set(identifier, { count: 1, resetAt })
    
    return {
      success: true,
      limit: config.limit,
      remaining: config.limit - 1,
      reset: resetAt,
    }
  }

  record.count++

  if (record.count > config.limit) {
    return {
      success: false,
      limit: config.limit,
      remaining: 0,
      reset: record.resetAt,
    }
  }

  return {
    success: true,
    limit: config.limit,
    remaining: config.limit - record.count,
    reset: record.resetAt,
  }
}

export function cleanupExpiredEntries() {
  const now = Date.now()
  for (const [key, value] of store.entries()) {
    if (now > value.resetAt) {
      store.delete(key)
    }
  }
}

if (typeof window === 'undefined') {
  setInterval(cleanupExpiredEntries, 10 * 60 * 1000)
}
