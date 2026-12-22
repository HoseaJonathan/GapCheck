async function getUserOrders(api, userId) {
  const user = await api.getUser(userId);
  try {
    return { user, orders: await api.getOrders(userId), error: null };
  } catch (err) {
    return { user, orders: [], error: err.message };
  }
}

module.exports = getUserOrders;
