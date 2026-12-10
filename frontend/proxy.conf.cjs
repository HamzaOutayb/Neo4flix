module.exports = {
  '/api/**': {
    target: process.env.NEO4FLIX_GATEWAY_URL || 'http://127.0.0.1:8080',
    changeOrigin: true,
  },
};
