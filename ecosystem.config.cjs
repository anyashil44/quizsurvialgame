module.exports = {
  apps: [
    {
      name: 'nexus-trail',
      script: '/home/user/webapp/server.js',
      instances: 1,
      exec_mode: 'fork',
      watch: false,
      env: {
        NODE_ENV: 'production',
        PORT: 3000
      }
    }
  ]
}
