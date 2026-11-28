const hits = new Map();

export function rateLimitMiddleware(windowMs = 60000, max = 30) {
  return async (ctx, next) => {
    const id = ctx.from?.id;
    if (!id) return next();
    const now = Date.now();
    let userHits = hits.get(id) || [];
    userHits = userHits.filter(t => now - t < windowMs);
    if (userHits.length >= max) {
      return ctx.reply(ctx.t ? ctx.t('rate_limit') : 'Too many requests. Please wait.');
    }
    userHits.push(now);
    hits.set(id, userHits);
    await next();
  };
}
