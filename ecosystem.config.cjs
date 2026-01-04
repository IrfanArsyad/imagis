module.exports = {
  apps: [
    {
      name: 'imagis',
      script: './src/main.ts',
      interpreter: 'bun',
      instances: 1,
      exec_mode: 'fork',
      autorestart: true,
      watch: false,
      max_memory_restart: '500M',
      env: {
        NODE_ENV: 'production',
        PORT: 7171,
      },
      env_production: {
        NODE_ENV: 'production',
        PORT: 7171,
      },
      // Logging
      error_file: './logs/error.log',
      out_file: './logs/out.log',
      log_date_format: 'YYYY-MM-DD HH:mm:ss',
      merge_logs: true,
    },
  ],
};
