#!/bin/sh
set -e

CRON_JOB="0 3 * * * certbot renew --quiet && nginx -s reload"

echo "Setting up cron job..."

if ! grep -F "$CRON_JOB" /etc/crontabs/root 2>/dev/null; then
  echo "$CRON_JOB" >> /etc/crontabs/root
  echo "Cron job added."
else
  echo "Cron job already exists."
fi

echo "Starting cron..."
crond

echo "Starting nginx..."
nginx -g "daemon off;"