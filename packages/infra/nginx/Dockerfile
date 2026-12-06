FROM nginx:alpine

RUN apk add --no-cache certbot certbot-nginx bash curl

# Criar pasta para challenge do certbot
RUN mkdir -p /var/www/certbot

# Copiar config do nginx
COPY ./conf.d /etc/nginx/conf.d
COPY entrypoint.sh /entrypoint.sh

RUN chmod +x /entrypoint.sh

CMD ["/entrypoint.sh"]