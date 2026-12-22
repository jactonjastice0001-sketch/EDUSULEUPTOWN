// Premium is a monthly subscription. Members who paid before this had no end date and keep access.
const PERIOD_DAYS = 30;

function isPremiumActive(user) {
  return Boolean(user?.isPremium) && (!user.premiumUntil || new Date(user.premiumUntil) > new Date());
}

function nextPremiumUntil(user) {
  const from = Math.max(Date.now(), new Date(user.premiumUntil || 0).getTime());
  return new Date(from + PERIOD_DAYS * 24 * 60 * 60 * 1000).toISOString();
}

module.exports = { isPremiumActive, nextPremiumUntil };
