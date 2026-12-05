FROM nginx:alpine

# Install certbot and additional tools
RUN apk add --no-cache \
    certbot \
    certbot-nginx \
    openssl \
    libcap

# Create log directory
RUN mkdir -p /var/log/nginx /var/cache/nginx /etc/letsencrypt /var/run \
    && setcap 'cap_net_bind_service=+ep' /usr/sbin/nginx \
    && chown -R nginx:nginx /var/log/nginx /var/cache/nginx /etc/letsencrypt /var/run

# Copy main NGINX configuration
COPY nginx.conf /etc/nginx/nginx.conf

# Copy domain-specific configurations
COPY conf.d/ /etc/nginx/conf.d/

# Private keys are created at container startup when no certificate volume is mounted.
# Never generate or copy private key material into an image layer.
COPY docker-entrypoint.d/05-generate-placeholder-certs.sh /docker-entrypoint.d/05-generate-placeholder-certs.sh
RUN chmod 755 /docker-entrypoint.d/05-generate-placeholder-certs.sh

# Run with the unprivileged account; the binary has only the bind capability it needs.
USER nginx

# Expose ports
EXPOSE 80 443

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=20s --retries=3 \
    CMD wget --quiet --tries=1 --spider http://localhost/health || exit 1

# Run NGINX in foreground
CMD ["nginx", "-g", "daemon off;"]
